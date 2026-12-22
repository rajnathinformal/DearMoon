const crypto = require('node:crypto');

const TTL_SECONDS = 86400; // 24 hours (1 day)
const MAX_HASH_LENGTH = 3_000_000;
const ID_RE = /^[A-Za-z0-9_-]{6,32}$/;
const HASH_RE = /^#v4\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

/** Locate REST or TCP Redis credentials from environment variables. */
function getRedisConfig() {
  const knownPairs = [
    ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN'],
    ['KV_REST_API_URL', 'KV_REST_API_TOKEN'],
  ];
  for (const [urlKey, tokenKey] of knownPairs) {
    if (process.env[urlKey] && process.env[tokenKey]) {
      return { type: 'rest', url: process.env[urlKey].replace(/\/+$/, ''), token: process.env[tokenKey] };
    }
  }
  for (const key of Object.keys(process.env)) {
    if (key.endsWith('_REST_API_URL') || key.endsWith('_UPSTASH_REDIS_REST_URL')) {
      const tokenKey = key.slice(0, -4) + '_TOKEN';
      if (process.env[key] && process.env[tokenKey]) {
        return { type: 'rest', url: process.env[key].replace(/\/+$/, ''), token: process.env[tokenKey] };
      }
    }
  }
  const knownUrls = ['REDIS_URL', 'KV_URL', 'UPSTASH_REDIS_URL'];
  for (const urlKey of knownUrls) {
    if (process.env[urlKey] && /^rediss?:\/\//i.test(process.env[urlKey])) {
      return { type: 'tcp', url: process.env[urlKey] };
    }
  }
  for (const key of Object.keys(process.env)) {
    if ((key.endsWith('_REDIS_URL') || key.endsWith('_KV_URL')) && /^rediss?:\/\//i.test(process.env[key] || '')) {
      return { type: 'tcp', url: process.env[key] };
    }
  }
  return null;
}

let tcpClientUrl = '';
let tcpClientPromise = null;

async function getTcpClient(url) {
  if (tcpClientPromise && tcpClientUrl === url) {
    const existing = await tcpClientPromise;
    if (existing.isOpen) return existing;
    tcpClientPromise = null;
  }
  const { createClient } = require('redis');
  const client = createClient({ url, socket: { connectTimeout: 5000 } });
  const reset = () => { tcpClientPromise = null; };
  client.on('error', reset);
  client.on('end', reset);
  tcpClientUrl = url;
  tcpClientPromise = client.connect().then(() => client, err => {
    tcpClientPromise = null;
    throw err;
  });
  return tcpClientPromise;
}

/** Execute a Redis GET or conditional SET EX NX via REST or TCP client. */
async function redisGet(config, key) {
  if (config.type === 'tcp') {
    const client = await getTcpClient(config.url);
    return client.get(key);
  }
  return redisRestCommand(config, ['GET', key]);
}

async function redisSetNxEx(config, key, value, ttl) {
  if (config.type === 'tcp') {
    const client = await getTcpClient(config.url);
    return client.set(key, value, { EX: ttl, NX: true });
  }
  return redisRestCommand(config, ['SET', key, value, 'EX', ttl, 'NX']);
}

/** Execute a single Redis command via the Upstash REST API. */
async function redisRestCommand(config, args) {
  const res = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.error) {
    throw new Error(data?.error || `Redis HTTP ${res.status}`);
  }
  return data.result;
}

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body);
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_HASH_LENGTH + 4096) throw new Error('Payload too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

/** Store and resolve short DearMoon links in Redis with a 24h (1-day) TTL. */
module.exports = async function handler(req, res) {
  const config = getRedisConfig();
  if (!config) {
    return sendJson(res, 503, { error: 'Short-link storage is not configured' });
  }

  if (req.method === 'GET') {
    const id = req.query?.id || new URL(req.url, 'http://localhost').searchParams.get('id');
    if (typeof id !== 'string' || !ID_RE.test(id)) {
      return sendJson(res, 400, { error: 'Invalid link id' });
    }
    try {
      const hash = await redisGet(config, `dearmoon:${id}`);
      if (typeof hash !== 'string' || !HASH_RE.test(hash)) {
        return sendJson(res, 404, { error: 'Link not found or expired' });
      }
      return sendJson(res, 200, { hash });
    } catch {
      return sendJson(res, 502, { error: 'Could not read shared link' });
    }
  }

  if (req.method === 'POST') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body' });
    }
    const hash = body?.hash;
    if (typeof hash !== 'string' || hash.length > MAX_HASH_LENGTH || !HASH_RE.test(hash)) {
      return sendJson(res, 400, { error: 'Invalid share payload' });
    }
    try {
      for (let attempt = 0; attempt < 4; attempt++) {
        const id = crypto.randomBytes(6).toString('base64url');
        const ok = await redisSetNxEx(config, `dearmoon:${id}`, hash, TTL_SECONDS);
        if (ok === 'OK') return sendJson(res, 201, { id });
      }
      return sendJson(res, 500, { error: 'Could not allocate short link id' });
    } catch {
      return sendJson(res, 502, { error: 'Could not save shared link' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return sendJson(res, 405, { error: 'Method not allowed' });
};
