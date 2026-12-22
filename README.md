# DearMoon

Turn a short video or photo into a monochrome ASCII or starlight animation paired with music and a personal note, shared through a temporary link.

**Live app:** [dearmoon.vercel.app](https://dearmoon.vercel.app/)

## Features

- **Two visual modes:** Render clips or photos as monochrome **ASCII** text or animated **Starlight** points while keeping the full frame uncropped (with rotation support for sideways clips).
- **Soundtrack & note:** Pair playback with up to 30 seconds of music and reveal a personal note during the final five seconds. Tap anywhere on mobile/desktop playback to start audio if autoplay is blocked.
- **Short expiring links:** When backed by Redis on Vercel (`/api/share`), generated links use a compact `?s=<id>` URL and automatically expire from both Redis and playback after **24 hours** (`EX 86400`).
- **Offline/local fallback:** Without Redis configured, links fall back to self-contained `#v4.` URL fragments carrying the compressed WebP sprite sheet, metadata, song ID, and 24-hour expiration timestamp.

## Running Locally

Requires **Node.js 20+**.

```bash
npm start
```

Then open [http://127.0.0.1:4186/](http://127.0.0.1:4186/) (or launch `Open DearMoon.cmd` on Windows). `npm start` serves the app directly using built-in Node modules, so package installation is not required unless testing the `redis` client locally.

## Music Catalog

Drop `.mp3`, `.m4a`, `.aac`, `.wav`, or `.ogg` files into `music/` and refresh. `.mp3` is recommended for reliable cross-device playback.

- Filenames in `music/` act as track identifiers inside generated links. Renaming or deleting a track breaks music playback for older links referencing that track.
- All tracks in `music/` are tracked in Git so deployments include the catalog automatically.

## Building & Deploying to Vercel

Run the static build script to generate `dist/`:

```bash
npm run build
```

- By default, `npm run build` (`node server.mjs build`) bundles the entire `music/` folder into `dist/`.
- To bundle only specific tracks you have rights to distribute, pass their exact filenames (clear any prior `dist/` folder first):

  ```bash
  npm run build -- "My Song.mp3"
  ```

### Vercel + Redis Setup

[vercel.json](vercel.json) configures Vercel to run `npm run build`, serve static assets from `dist/`, and host serverless functions under `api/`.

1. Import the GitHub repository in Vercel and keep the default settings from `vercel.json`.
2. Connect a Redis database integration (such as Upstash Redis) or set Redis environment variables supported by [api/share.js](api/share.js):
   - **REST API:** `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL` + `KV_REST_API_TOKEN`, including custom database prefixes)
   - **TCP Redis:** `REDIS_URL` or `KV_URL` (including custom database prefixes)
3. Redeploy so the serverless function receives the database environment variables.

For step-by-step storage and expiration details, see [DEPLOY.md](DEPLOY.md) and [EXPIRY.md](EXPIRY.md).

## Privacy & Link Expiry

- **On-device processing:** Full-resolution original videos and photos never leave your device. The browser samples frames locally into stylized monochrome animations:
  - **Photos:** up to 192 px (ASCII) or 144 px (Starlight) on the long edge
  - **Videos (up to 30 seconds):** up to 128 px (ASCII) or 108 px (Starlight) at 6, 8, or 10 fps encoded into a compact WebP sprite sheet (`#v4.`)
- **24-hour lifetime:** Short links stored via `/api/share` are written with a 24-hour Redis TTL (`EX 86400`), so database entries are deleted automatically after one day. Self-contained `#v4.` fallback links also embed an expiration timestamp enforced on load.
- **No tracking:** Self-hosted fonts (`Cormorant Garamond` and `DM Sans` in `assets/`) and built-in sample media (`assets/sample.mp4`) are served locally with zero analytics, tracking scripts, or third-party font requests.
- Anyone with the complete URL before it expires can view the stylized animation and note. Share links privately and only use media you have permission to share. Requires a modern browser with `CompressionStream` / `DecompressionStream` support.
