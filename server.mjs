import http from 'node:http'
import * as fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
const files=['index.html','style.css','app.js','sky.js',...fs.readdirSync('assets').map(x=>'assets/'+x)]
function catalog(){
 return fs.readdirSync('music').filter(x=>/\.(mp3|m4a|ogg|wav|aac)$/i.test(x)).map(x=>({
   id:createHash('sha256').update(x).digest('hex').slice(0,16),
   name:path.parse(x).name.replace(/[_-]/g,' '),url:'music/'+encodeURIComponent(x)
 }))
}
if(process.argv[2]==='build'){
 const selected=process.argv.slice(3)
 const all=catalog()
 const tracks=selected.length?all.filter(t=>selected.includes(decodeURIComponent(t.url.slice(6)))):all
 if(selected.length&&tracks.length!==selected.length)throw Error('Check music filenames')
 const keep=new Set(tracks.map(t=>decodeURIComponent(t.url.slice(6))))
 if(fs.existsSync('dist/music')&&fs.readdirSync('dist/music').some(x=>!keep.has(x))){
   throw Error('Previous dist/music contains unselected tracks. Move the old dist folder before rebuilding.')
 }
 fs.mkdirSync('dist',{recursive:true})
 for(const file of [...files,...tracks.map(t=>decodeURIComponent(t.url))]){
   fs.mkdirSync(path.dirname('dist/'+file),{recursive:true})
   fs.copyFileSync(file,'dist/'+file)
 }
 fs.writeFileSync('dist/tracks.json',JSON.stringify(tracks))
}else http.createServer((req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost').pathname.slice(1)
  res.setHeader('Cache-Control','no-store')
  if(url==='tracks.json')return res.end(JSON.stringify(catalog()))
  const file=decodeURIComponent(url)||'index.html'
  if(!files.includes(file)&&!catalog().some(t=>t.url===url))return res.writeHead(404).end()
  const size=fs.statSync(file).size
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
  const start=range?+range[1]:0,end=Math.min(size-1,range?.[2]?+range[2]:size-1)
  if(start>end)return res.writeHead(416).end()
  const mime={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',woff2:'font/woff2',mp3:'audio/mpeg',m4a:'audio/mp4',ogg:'audio/ogg',wav:'audio/wav',aac:'audio/aac',svg:'image/svg+xml'}
  if(range)res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
  res.writeHead(range?206:200,{'Content-Type':mime[file.split('.').pop().toLowerCase()]||'text/plain','Accept-Ranges':'bytes','Content-Length':end-start+1})
  fs.createReadStream(file,{start,end}).pipe(res)
 }catch{res.writeHead(400).end()}
}).listen(4186,'127.0.0.1',()=>console.log('DearMoon http://127.0.0.1:4186'))


