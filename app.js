import {scene,seek,preview} from './sky.js?v=2'
const $=id=>document.getElementById(id)
const icons={
 stars:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 19 13Q11 12 10 3Z M19 2V8M16 5H22',
 play:'M6 4L20 12 6 20Z',stop:'M7 5V19M16 5V19',
 lock:'M5 10H19V21H5Z M8 10V7A4 4 0 0 1 16 7V10 M12 15V17',
 off:'M3 9H7L12 5V19L7 15H3Z M16 10L21 15M21 10L16 15',
 on:'M3 9H7L12 5V19L7 15H3Z M16 9Q19 12 16 15M19 6Q25 12 19 18',
 photo:'M3 4H21V20H3Z M3 17L10 10L15 15L18 12L21 15M16 8H17'
}
function icon(el,id){el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[id]+'"/></svg>'}
document.querySelectorAll('i').forEach(el=>icon(el,el.dataset.icon))
const audio=$('audio'),modal=$('modal'),select={value:'none'}
let tracks=[]
let titleTimer
function toast(msg){
 $('toast').textContent=msg;clearTimeout(titleTimer)
 titleTimer=setTimeout(()=>$('toast').textContent='',4200)
}
function soundState(){
 const on=!audio.paused&&!audio.muted
 icon($('sound'),on?'on':'off'); updateTracks()
 $('sound').setAttribute('aria-pressed',on)
 $('sound').setAttribute('aria-label',on?'Mute music':'Play music')
}
soundState()
audio.onplay=audio.onpause=audio.onvolumechange=soundState
function stop(){audio.pause();audio.volume=1;audio.muted=false;audio.loop=false}
function play(id,loop=false){
 stop()
 if(id==='none')return
 const track=tracks.find(t=>t.id===id)
 if(!track)return toast('This song is unavailable. Playing in silence.')
 audio.dataset.track=id;audio.src=track.url;audio.loop=loop
 audio.playbackRate=1
 audio.play().catch(e=>{
  if(e.name==='AbortError')return
  if(modal.open)$('error').textContent='This track could not play. Choose another song.'
  else if(e.name!=='NotAllowedError')toast('Music unavailable on this device.')
 })
}
$('sound').onclick=()=>{
 if(!$('show').hidden){
  if(audio.paused){
   audio.muted=false
   if(audio.dataset.track===current?.song&&audio.src)audio.play().catch(()=>play(current.song))
   else if(current?.song)play(current.song)
  }else audio.muted=!audio.muted
 }
 else if(audio.paused)play(select.value);else stop()
}
audio.ontimeupdate=()=>{
 if(modal.open&&audio.currentTime>=30)stop()
}
function probeDuration(track){
 if(!track||Number.isFinite(track.duration))return Promise.resolve(track?.duration)
 return track._probe??=new Promise(resolve=>{
  const probe=document.createElement('audio')
  probe.preload='metadata'
  const done=d=>{probe.removeAttribute('src');probe.load();resolve(d)}
  probe.onloadedmetadata=()=>{track.duration=probe.duration;done(probe.duration)}
  probe.onerror=()=>done(undefined)
  probe.src=track.url
 })
}
function audioLimit(id=select.value){
 const d=tracks.find(t=>t.id===id)?.duration
 return Number.isFinite(d)&&d>5?Math.min(30,d):30
}
function clipFps(duration=Number($('length').value)||0){
 return duration>18?6:duration>9?8:10
}
function syncTrimLimits(){
 if(!video)return
 const maxLen=Math.min(audioLimit(),video.duration)
 $('length').min=Math.min(1,maxLen)
 $('length').max=maxLen
 if(!Number.isFinite(+$('length').value)||+$('length').value>maxLen||+$('length').value<=0)$('length').value=maxLen
 trim()
}
function option(t){
 const row=document.createElement('div');row.className='track'
 const choice=document.createElement('button');choice.textContent=t.name;choice.dataset.choice=t.id
 choice.onclick=()=>{select.value=t.id;probeDuration(t);stop();updateTracks()}
 const toggle=document.createElement('button');toggle.dataset.play=t.id;toggle.setAttribute('aria-label','Play '+t.name)
 toggle.onclick=()=>{if(!audio.paused&&audio.dataset.track===t.id)stop();else{select.value=t.id;probeDuration(t);play(t.id)};updateTracks()}
 row.append(choice,toggle);$('tracklist').append(row);updateTracks()
}
function updateTracks(){
 document.querySelectorAll('[data-choice]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.choice===select.value))
 document.querySelectorAll('[data-play]').forEach(el=>{const active=!audio.paused&&audio.dataset.track===el.dataset.play;icon(el,active?'stop':'play');el.setAttribute('aria-label',(active?'Pause ':'Play ')+tracks.find(t=>t.id===el.dataset.play)?.name)})
}
tracks.forEach(option)
const loaded=fetch('tracks.json').then(r=>r.json()).then(list=>{for(const t of list){tracks.push(t);if(select.value==='none')select.value=t.id;option(t)};probeDuration(tracks[0])}).catch(()=>{})
const titles={photo:['01 / 03','Your clip'],details:['02 / 03','Choose music'],'note-step':['03 / 03','Add a note'],ready:['Link generated','Your link is ready'],invalid:['DearMoon','A missing star']}
function panel(id){
 ++showRun;cancelAnimationFrame(frame);stop()
 $('gift').hidden=true
 if(id==='photo'&&video)syncTrimLimits()
 for(const key in titles)$(key).hidden=id!==key
 ;[$('step').textContent,$('heading').textContent]=titles[id]
 $('error').textContent=''
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
modal.oncancel=stop
$('close').onclick=()=>{stop();modal.close()}
$('create').onclick=$('back').onclick=()=>panel('photo')
$('edit').onclick=()=>panel('note-step')
 $('to-note').onclick=()=>panel('note-step')
 $('back-music').onclick=()=>panel('details')
 $('speed').oninput=e=>{$('speed-value').textContent=Number(e.target.value).toFixed(2).replace(/0+$/,'').replace(/\.$/,'')+'×';if(video)video.playbackRate=Number(e.target.value)}
let video,clip,sampleFps=0,playing=false,ascii=true,tones
function pauseClip(){
 playing=false;video?.pause();$('watch').textContent='▷ Play clip'
}
function trim(){
 pauseClip()
 const duration=+$('length').value
 $('offset').max=Math.max(0,video.duration-duration)
 const start=+$('offset').value
 $('range').textContent=start.toFixed(1)+' – '+(start+duration).toFixed(1)+' s'
 video.currentTime=start
}
$('offset').oninput=$('length').oninput=trim
$('watch').onclick=async()=>{
 if(playing)return pauseClip()
 trim()
 const source=video
 try{
  await source.play()
  playing=true;$('watch').textContent='Ⅱ Pause'
  function loop(){
   if(!playing||video!==source)return
   if(source.ended||source.currentTime>=+$('offset').value+Number($('length').value))return trim()
   render();requestAnimationFrame(loop)
  }
  loop()
 }catch{pauseClip()}
}
modal.addEventListener('close',pauseClip)
function waitFor(source,event){
 return new Promise((resolve,reject)=>{
  const ctl=new AbortController(),opts={signal:ctl.signal}
  const finish=fn=>{ctl.abort();clearTimeout(timer);fn()}
  const timer=setTimeout(()=>finish(reject),9000)
  source.addEventListener(event,()=>finish(resolve),opts)
  source.addEventListener('error',()=>finish(reject),opts)
 })
}
$('use').onclick=async()=>{
 pauseClip()
 const rev=revision
 const editor=$('editor')
 editor.inert=true
 try{
  clip=null
  if(video){
   const len=Number($('length').value),fps=clipFps(len)
   sampleFps=fps
   const count=Math.max(2,Math.round(len*fps))
   const {width,height}=grid(),stride=width*height
   const frames=new Uint8Array(count*stride),samples=[]
   for(let i=0;i<count;i++){
    if(rev!==revision||!modal.open)return
    $('use').textContent='Gathering light · '+(i+1)+' / '+count
    const ready=waitFor(video,'seeked')
    video.currentTime=Math.min(Math.max(0,video.duration-.02),+$('offset').value+i*len/count)
    await ready
    samples.push(render(false,true))
   }
   const sorted=new Float32Array(count*stride)
   samples.forEach((s,i)=>sorted.set(s,i*stride))
   sorted.sort()
   tones=levels(sorted)
   samples.forEach((s,i)=>frames.set(quantize(s,width,height,tones),stride*i))
   clip=frames
   trim()
  }
  if(!(clip||pixels)?.some(v=>v>=(ascii?48:2))){
   $('error').textContent='Increase contrast or try a clearer crop.'
   return
  }
  if(modal.open)panel('details')
 }catch{$('error').textContent='Could not read this clip. Try an MP4 video.'}
 finally{editor.inert=false;$('use').textContent='Choose music →'}
}
const crop=$('crop'),c=crop.getContext('2d'),tiny=document.createElement('canvas')
tiny.width=120;tiny.height=38
const tc=tiny.getContext('2d',{willReadFrequently:true})
let img,pixels,revision=0,turns=0
function orient(){
 const swap=turns%2
 crop.width=swap?img.height:img.width
 crop.height=swap?img.width:img.height
 $('dimensions').textContent=crop.width+' × '+crop.height
 const scale=Math.min(1,800/Math.max(crop.width,crop.height))
 $('dots').width=Math.max(1,Math.round(crop.width*scale))
 $('dots').height=Math.max(1,Math.round(crop.height*scale))
 render(true)
}
$('rotate').onclick=()=>{turns=(turns+1)%4;orient()}
function grid(){
 const maxEdge=video?(ascii?128:108):(ascii?192:144)
 const scale=Math.min(1,maxEdge/Math.max(img.width,img.height))
 return {width:Math.max(1,Math.round(crop.width*scale)),height:Math.max(1,Math.round(crop.height*scale))}
}
function render(reset=false,sampling=false){
 if(reset)tones=null
 if(!img)return
 const {width,height}=grid()
 c.save()
 c.translate(crop.width/2,crop.height/2)
 c.rotate(turns*Math.PI/2)
 c.drawImage(video||img,-img.width/2,-img.height/2,img.width,img.height)
 c.restore()
 if(tiny.width!==width||tiny.height!==height){tiny.width=width;tiny.height=height}
 tc.imageSmoothingQuality='high';tc.drawImage(crop,0,0,width,height)
 const rgba=tc.getImageData(0,0,width,height).data
 const gray=Float32Array.from({length:width*height},(_,i)=>.299*rgba[i*4]+.587*rgba[i*4+1]+.114*rgba[i*4+2])
 if(sampling)return gray
 tones??=levels(gray.slice().sort())
 pixels=quantize(gray,width,height,tones)
 preview(pixels,$('dots'),ascii,width,height)
 $('error').textContent=''
 return gray
}
function levels(sorted){
 const at=q=>sorted[Math.floor(q*sorted.length)]
 if(ascii)return [at(.045),Math.max(25,at(.955)-at(.045))]
 return [at(.68),Math.max(25,at(.79)-at(.053))]
}
function quantize(gray,width,height,[mid,range]){
 const r=video?2:3
 return Uint8Array.from(gray,(v,i)=>{
  const col=i%width,row=i/width|0
  const edge=Math.min(1,col/(r*3),(width-1-col)/(r*3),row/r,(height-1-row)/r)
  const local=((gray[i-r]??v)+(gray[i+r]??v)+(gray[i-width*r]??v)+(gray[i+width*r]??v))/4
  if(ascii){
   const luma=(v-mid+.22*(v-local))/range
   return Math.round(255*Math.max(0,Math.min(1,.5+(luma-.5)*$('contrast').value)))
  }
  const ink=(mid-v+.65*(local-v))/range
  return Math.min(3,Math.max(0,Math.round(ink*3*edge*$('contrast').value)))
 })
}
async function read(file){
 if(!file)return
 const rev=++revision
 pauseClip()
 let source
 try{
  let bitmap
  if(file.type.startsWith('video/')||/\.(mov|mp4|webm|m4v)$/i.test(file.name)){
   source=document.createElement('video')
   source.muted=true;source.playsInline=true;source.preload='auto'
   const ready=waitFor(source,'loadeddata')
   source.src=URL.createObjectURL(file)
   await ready
   if(!Number.isFinite(source.duration)||source.duration<.25||!source.videoWidth)throw Error()
   bitmap={width:source.videoWidth,height:source.videoHeight}
  }else bitmap=await createImageBitmap(file)
  if(rev!==revision){bitmap.close?.();return}
  if(video){video.onseeked=null;URL.revokeObjectURL(video.src)}
  img?.close?.();img=bitmap;video=source
  $('trim').hidden=!video
  if(video){
   video.onseeked=()=>{if(!$('editor').inert)render()}
   const maxLen=Math.min(audioLimit(),video.duration)
   $('length').min=Math.min(1,maxLen)
   $('length').max=maxLen
   $('length').value=maxLen
   $('offset').value=0;trim()
  }
  $('contrast').value=1
  $('speed').value='0.5'
  $('speed-value').textContent='0.5×'
  if(video)video.playbackRate=.5
  turns=0
  $('editor').hidden=false;$('pick').hidden=true;$('error').textContent=''
  orient()
 }catch{$('error').textContent='This format could not play. Try H.264 MP4 or WebM.'}
 finally{if(source&&source!==video)URL.revokeObjectURL(source.src)}
}
$('pick').onclick=$('replace').onclick=()=>$('file').click()
$('file').onchange=e=>{read(e.target.files[0]);e.target.value=''}
$('photo').ondragover=e=>e.preventDefault()
$('photo').ondrop=e=>{e.preventDefault();read(e.dataTransfer.files[0])}
$('contrast').oninput=render
function draft(){
 const g=grid(),stride=g.width*g.height,fps=clip?(sampleFps||clipFps()):(ascii?10:8)
 let out=clip||pixels
 if(clip){
  const maxFrames=Math.max(2,Math.round(audioLimit()*fps))
  if(out.length/stride>maxFrames)out=out.subarray(0,maxFrames*stride)
 }
 const frames=out.length/stride
 const cols=frames*g.height>4096?Math.max(1,Math.ceil(Math.sqrt(frames*g.height/g.width))):1
 return {expires:Date.now()+172800000,ascii,speed:Number($("speed").value),portrait:true,grid:{...g,sourceWidth:crop.width,sourceHeight:crop.height,fps,...(cols>1?{cols,frames}:{})},song:select.value,name:'',note:$('note').value.trim(),from:'',pixels:out}
}
// Existing v1–v3 links retain the framing saved by their creator.
async function decode(hash){
 if(hash.startsWith('#v3.')||hash.startsWith('#v4.'))return decodePortrait(hash)
 const motion=hash.startsWith('#v2.')
 if((!motion&&!hash.startsWith('#v1.'))||hash.length>32000)throw Error()
 const bytes=Uint8Array.from(atob(hash.slice(4).replaceAll('-','+').replaceAll('_','/')),v=>v.charCodeAt(0))
 const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
 const buffer=new Uint8Array(22000)
 let length=0
 while(true){
  const {value,done}=await reader.read()
  if(done)break
  if(length+value.length>buffer.length){await reader.cancel();throw Error()}
  buffer.set(value,length);length+=value.length
 }
 const raw=buffer.subarray(0,length)
 if(motion&&(raw[0]<2||raw[0]>40))throw Error()
 const offset=motion?1:0,size=motion?raw[0]*480:1140
 const packed=raw.subarray(offset,offset+size)
 if(motion)for(let i=480;i<size;i++)packed[i]^=packed[i-480]
 const {name,from,note,song,ascii}=JSON.parse(new TextDecoder().decode(raw.slice(size+offset)))
 if(![name,from,note,song].every(s=>typeof s==='string'&&s.length<=150))throw Error()
 return {name,from,note,song,ascii:ascii===true,pixels:Uint8Array.from({length:size*4},(_,i)=>packed[i>>2]>>((i%4)*2)&3)}
}
const local=['localhost','127.0.0.1'].includes(location.hostname)
$('generate').onclick=async()=>{
 const btn=$('generate')
 btn.disabled=true;btn.textContent='Creating link…'
 try{
  await loaded
  await probeDuration(tracks.find(t=>t.id===select.value))
  const {pixels,...meta}=draft()
  const hash=encodePortrait(pixels,meta)
  let url=new URL('./',location.href).href+hash
  let notice=''
  if(!local){
   try{
    const res=await fetch('/api/share',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({hash})})
    if(res.ok){
     const data=await res.json()
     if(data?.id)url=new URL('./?s='+encodeURIComponent(data.id),location.href).href
    }else if(res.status===503){
     notice='Short-link storage is not connected on Vercel yet, so the full link is shown.'
    }
   }catch{}
  }
  $('link').value=url;$('share').hidden=local||!navigator.share
  $('local').textContent=[
   local?'Local preview only. This link works on this computer while the server runs.':'',
   notice,
   url.length>1950?'This link has '+url.length.toLocaleString()+' characters. Some apps cut long links short. Check that the full link arrives.':''
  ].filter(Boolean).join(' ')
  panel('ready')
 }catch{$('error').textContent='Please use a recent browser to generate your link.'}
 finally{btn.disabled=false;btn.textContent='Generate link'}
}
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('link').value);$('copy').textContent='Copied ✓';setTimeout(()=>$('copy').textContent='Copy link',2400)}
 catch{$('link').select();$('error').textContent='Select Copy to copy the link.'}
}
$('open').onclick=()=>window.open($('link').value,'_blank','noopener')
$('share').onclick=()=>navigator.share({url:$('link').value}).catch(e=>{if(e.name!=='AbortError')$('error').textContent='Use Copy link instead.'})

let current,origin,frame,showRun=0
function promptSound(source){
 cancelAnimationFrame(frame);stop()
 audio.preload='auto'
 if(audio.src&&audio.readyState===0)audio.load()
 $('show').hidden=$('home').hidden=true
 $('sound').hidden=true
 $('gift').hidden=false
 $('gift-back').hidden=source==='gift'
 $('allow-sound').disabled=false
 scene(source==='gift'?'gift':'home')
}
function launch(data,source,withSound){
 $('home').hidden=$('gift').hidden=$('finish').hidden=true
 $('show').hidden=false;$('letter').style.opacity=0
 $('exit').hidden=source==='gift'
 $('exit').textContent='← Back'
 $('replay').hidden=$('next').hidden=source==='gift'
 $('recipient').textContent=''
 $('message').textContent=data.note||"In every lifetime, I'd still choose you."
 $('signed').textContent=''
 $('sound').hidden=!withSound
 $('next').textContent=source==='preview'?'Edit':'Upload'
 $('show').classList.remove('ending')
 scene('show',data.pixels,data.ascii,data.portrait,data.grid?{...data.grid,speed:data.speed||1}:undefined)
 wake()
 let then=performance.now(),showLength=30
 function tick(now){
  const t=Math.max(0,(now-then)/1000)
  seek(t);$('time').value=t
  if(Number.isFinite(audio.duration)&&data.song!=='none'&&audio.duration>5&&!audio.paused)showLength=Math.min(30,audio.duration)
  const duration=showLength
  $('time').max=duration
  if(t>=duration-1.2&&t<duration)audio.volume=Math.min(1,(duration-t)/1.2)
  if(t>=duration-5&&!$('show').classList.contains('ending')){
   $('show').classList.add('ending')
   $('letter').style.opacity=1
   $('finish').hidden=source==='gift'
   document.body.classList.remove('idle')
  }
  if(data.expires&&Date.now()>=data.expires){leave();panel('invalid');$('invalid').textContent='This link expired after 48 hours.';return}
  if(t<duration-.04)frame=requestAnimationFrame(tick)
  else {stop();$('sound').hidden=true}
 }
 tick(then)
}
function start(data,source){
 if(data.expires&&Date.now()>=data.expires){panel('invalid');$('invalid').textContent='This link expired after 48 hours.';return}
 const run=++showRun
 current=data;origin=source
 cancelAnimationFrame(frame)
 modal.close()
 $('home').hidden=$('show').hidden=$('finish').hidden=true
 const track=data.song&&data.song!=='none'?tracks.find(t=>t.id===data.song):null
 if(data.song&&data.song!=='none'&&!track)toast('This song is unavailable. Playing in silence.')
 if(!track){stop();return launch(data,source,false)}
 stop()
 audio.preload='auto';audio.loop=false;audio.playbackRate=1
 if(audio.dataset.track!==track.id||!audio.src||audio.error){
  audio.dataset.track=track.id;audio.src=track.url
 }else if(audio.readyState>0){
  audio.currentTime=0
 }
 audio.play().then(()=>{
  if(run!==showRun)return
  if(audio.paused||audio.muted)return promptSound(source)
  launch(data,source,true)
 }).catch(e=>{
  if(run!==showRun||e.name==='AbortError')return
  if(e.name==='NotAllowedError')return promptSound(source)
  toast('Music unavailable on this device.')
  launch(data,source,false)
 })
}
$('allow-sound').onclick=()=>{if(!current)return;$('allow-sound').disabled=true;start(current,origin)}
$('gift-back').onclick=leave
function enterFull(){
 if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{})
}
function exitFull(){if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
$('expand').hidden=!document.fullscreenEnabled
$('expand').onclick=()=>document.fullscreenElement?exitFull():enterFull()
document.onfullscreenchange=()=>{
 const label=document.fullscreenElement?'Exit full screen':'Full screen'
 $('expand').title=label;$('expand').setAttribute('aria-label',label)
}
let idleTimer
function wake(){
 if($('show').hidden)return
 clearTimeout(idleTimer)
 document.body.classList.remove('idle')
 idleTimer=setTimeout(()=>{if($('finish').hidden)document.body.classList.add('idle')},2400)
}
for(const event of ['pointermove','pointerdown','keydown'])document.addEventListener(event,wake)
function leave(){
 ++showRun
 clearTimeout(idleTimer);document.body.classList.remove('idle')
 exitFull()
 cancelAnimationFrame(frame);stop()
 current=null
 $('show').hidden=$('gift').hidden=true;$('sound').hidden=origin==='gift'
 $('home').hidden=origin==='gift'
 scene(origin==='gift'?'gift':'home')
 if(origin==='preview')panel('note-step')
}
$('exit').onclick=leave
$('next').onclick=()=>{
 if(origin==='gift')location.href='./'
 else {leave();if(origin==='demo')panel('photo')}
}
$('replay').onclick=()=>start(current,origin)
$('example').onclick=async()=>{
 $('example').disabled=true
 try{
  const r=showRun,t=tracks.find(x=>x.id===select.value)
  if(t){audio.muted=true;audio.src=t.url;audio.play().then(()=>{if(r===showRun)audio.pause()}).catch(()=>{})}
  await loaded
  await probeDuration(tracks.find(t=>t.id===select.value))
  const file=new File([await (await fetch('assets/sample.mp4')).blob()],'sample.mp4',{type:'video/mp4'})
  panel('photo');await read(file);await $('use').onclick()
  if(!$('details').hidden)start({...draft(),name:'',note:'',from:''},'demo')
 }finally{$('example').disabled=false}
}
$('preview').onclick=()=>start(draft(),'preview')
addEventListener('hashchange',()=>location.reload())
const shortId=new URLSearchParams(location.search).get('s')
if(shortId||location.hash){
 $('home').hidden=$('sound').hidden=true;scene('gift')
 try{
  let rawHash=location.hash
  if(shortId){
   if(!/^[A-Za-z0-9_-]{6,32}$/.test(shortId))throw Error()
   const res=await fetch('/api/share?id='+encodeURIComponent(shortId))
   if(res.status===404||res.status===410)throw Error('expired')
   if(!res.ok)throw Error()
   const payload=await res.json()
   if(typeof payload?.hash!=='string')throw Error()
   rawHash=payload.hash
  }
  const data=await decode(rawHash)
  await loaded
  start(data,'gift')
 }catch(error){
  document.documentElement.classList.remove('has-hash')
  if(error.message==='expired')$('invalid').textContent='This link has expired or could not be found.'
  scene('home');$('home').hidden=$('sound').hidden=false;panel('invalid')
 }
}


// Encode only normalized monochrome light levels, never source audio or file metadata.
function portraitSheet(pixels,meta){
 const {width,height,cols=1}=meta.grid
 const stride=width*height,frames=pixels.length/stride,rows=Math.ceil(frames/cols)
 const sheet=document.createElement('canvas')
 sheet.width=cols*width;sheet.height=rows*height
 const context=sheet.getContext('2d'),image=context.createImageData(sheet.width,sheet.height)
 const d=image.data
 for(let i=3;i<d.length;i+=4)d[i]=255
 for(let f=0;f<frames;f++){
  const ox=(f%cols)*width,oy=(f/cols|0)*height
  for(let y=0;y<height;y++){
   const src=f*stride+y*width,dst=(oy+y)*sheet.width+ox
   for(let x=0;x<width;x++){
    const level=meta.ascii?pixels[src+x]:85*pixels[src+x]
    const p=(dst+x)*4
    d[p]=d[p+1]=d[p+2]=level
   }
  }
 }
 context.putImageData(image,0,0)
 return sheet
}
const urlSafe=s=>s.replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
function unpack(s){return atob(s.replaceAll('-','+').replaceAll('_','/'))}
function encodePortrait(pixels,meta){
 const sheet=portraitSheet(pixels,meta)
 const headerBytes=new TextEncoder().encode(JSON.stringify(meta))
 let bin='';for(let i=0;i<headerBytes.length;i++)bin+=String.fromCharCode(headerBytes[i])
 const header=urlSafe(btoa(bin))
 const frames=pixels.length/(meta.grid.width*meta.grid.height)
 const qualities=frames>1?[.44,.34,.24]:[.52]
 let encoded=''
 for(const q of qualities){
  let data=sheet.toDataURL('image/webp',q)
  if(!data.startsWith('data:image/webp'))data=sheet.toDataURL('image/jpeg',Math.min(.62,q+.12))
  encoded=urlSafe(data.split(',')[1])
  if(encoded.length<=900000)break
 }
 return '#v4.'+header+'.'+encoded
}
async function decodePortrait(hash){
 if(hash.length>4000000)throw Error()
 const [version,head,body,...rest]=hash.split('.')
 if(rest.length||head.length>3000||!body)throw Error()
 const {name,from,note,song,ascii,grid,expires,speed}=JSON.parse(new TextDecoder().decode(Uint8Array.from(unpack(head),s=>s.charCodeAt(0))))
 if(![name,from,note,song].every(v=>typeof v==='string'&&v.length<=150))throw Error()
 if(expires!==undefined&&(!Number.isFinite(expires)||Date.now()>=expires))throw Error('expired')
 const bytes=Uint8Array.from(unpack(body),s=>s.charCodeAt(0))
 const bitmap=await createImageBitmap(new Blob([bytes]))
 if(version==='#v4'){
  try{
   const {width,height,sourceWidth,sourceHeight,fps,cols=1,frames:metaFrames}=grid
   const rows=bitmap.height/height,frames=metaFrames??rows
   if(![width,height,sourceWidth,sourceHeight,frames,cols,rows].every(n=>Number.isInteger(n)&&n>0)||
    cols*width!==bitmap.width||frames>cols*rows||width>192||height>192||frames>400||![6,8,10].includes(fps)||
    sourceWidth>32768||sourceHeight>32768)throw Error()
   const sheet=document.createElement('canvas')
   sheet.width=bitmap.width;sheet.height=bitmap.height
   const c=sheet.getContext('2d')
   c.drawImage(bitmap,0,0)
   const rgba=c.getImageData(0,0,bitmap.width,bitmap.height).data
   const stride=width*height,pixels=new Uint8Array(frames*stride),bw=bitmap.width
   for(let f=0;f<frames;f++){
    const ox=(f%cols)*width,oy=(f/cols|0)*height
    for(let y=0;y<height;y++){
     const src=(oy+y)*bw+ox,dst=f*stride+y*width
     for(let x=0;x<width;x++){
      const v=rgba[(src+x)*4]
      pixels[dst+x]=ascii?v:v/85
     }
    }
   }
   return {name,from,note,song,expires,speed,ascii:ascii===true,portrait:true,grid,pixels}
  }finally{bitmap.close()}
 }
 const frames=bitmap.height*128/(bitmap.width*40)
 if(![64,80,96,128].includes(bitmap.width)||!Number.isInteger(frames)||frames<1||frames>50){bitmap.close();throw Error()}
 const sheet=document.createElement('canvas')
 sheet.width=128;sheet.height=frames*40
 const c=sheet.getContext('2d')
 c.drawImage(bitmap,0,0,128,frames*40);bitmap.close()
 const rgba=c.getImageData(0,0,128,frames*40).data
 const pixels=Uint8Array.from({length:5120*frames},(_,i)=>rgba[i*4])
 return {name,from,note,song,ascii:true,portrait:true,pixels}
}




