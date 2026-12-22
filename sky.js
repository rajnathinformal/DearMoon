const canvas=document.querySelector('#sky'),ctx=canvas.getContext('2d')
let w,h,d,seed=771
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const stars=Array.from({length:490},()=>[random(),random(),random()**4,random()*6])
function resize(){
 w=innerWidth;h=innerHeight;d=devicePixelRatio
 canvas.width=w*d;canvas.height=h*d;ctx.scale(d,d)
}
resize();addEventListener('resize',resize);addEventListener('resize',paintSilk)
const glow=document.createElement('canvas')
glow.width=glow.height=64
const g=glow.getContext('2d'),gradient=g.createRadialGradient(32,32,0,32,32,32)
;['#ffffff','#ffffff','#ffffff','#ffffff55','#ffffff15','#ffffff00'].forEach((c,i)=>gradient.addColorStop([0,.09,.15,.26,.55,1][i],c))
g.fillStyle=gradient;g.fillRect(0,0,64,64)
function light(c,x,y,r,a){
 c.globalAlpha=Math.min(1,a);c.drawImage(glow,x-r,y-r,r*2,r*2)
}
function sparkle(x,y,r){
 light(ctx,x,y,r*1.7,.84)
 ctx.fillStyle='#ffffff';ctx.beginPath()
 for(let i=0;i<8;i++){
  let angle=i*Math.PI/4,s=i%2?r*.13:r
  ctx.lineTo(x+.76*s*Math.cos(angle),y+s*Math.sin(angle))
 }
 ctx.fill()
}
// Sample curved strokes with independent dust, lash and iris detail.
const eyes=[]
function point(x,y,b){return {x,y,b,z:random(),phase:random()*6,dx:random()*2-1}}
for(let side of [-1,1]){
 function dot(x,y,b=1,j=1){
  eyes.push(point(300+side*(x+(random()-.5)*j),y+(random()-.5)*j,b*(.36+random()*.8)))
 }
 for(let i=0;i<=100;i++){
  const t=i/100,x=53+196*t,s=Math.sin(Math.PI*t),top=115-17*t-36*s**.86,base=115-17*t+22*s**.8
  dot(x,top,1.2,2);dot(x,base,.85,2)
  if(i%2===0)dot(x,top-12*s-3,.54,3)
  for(let j=0;j<4*s;j++)dot(x,top-random()*7,.93,3)
  if(i%3===0){
   for(let k=0;k<9*t+1;k++)dot(x+k*(t*2.5-.5),top-k*1.95-k*k*.05,.92-k*.068,1.3)
   for(let k=0;k<4*t;k++)dot(x+k*1.5,base+k*1.8,.56,1)
  }
  if(random()<.75)dot(x,base+random()*14,.38,4)
  const brow=50-26*Math.sin(t*2.94)+10*t**6
  for(let j=0;j<7*(1-t)+2;j++)dot(42+t*235,brow+(random()-.5)*(19-14*t),.76,4)
 }
 for(let i=0;i<680;i++){
  const a=random()*6.28,r=i<148?31+random()*2:14+random()*17
  const x=148+r*Math.cos(a),y=95+r*Math.sin(a)
  if(y>68&&y<128)dot(x,y,i<148?1:.35+.55*Math.sin(a*17)**2,1.8)
 }
 for(let i=0;i<27;i++)dot(148-9*side,85,1.3,9)
 for(let i=0;i<260;i++)dot(20+random()*270,random()*159,.3,4)
}
export function pattern(data){
 const list=[]
 const motion=data.length!==4560,width=motion?80:120
 for(let i=0;i<(motion?1920:4560);i++){
  const b=data[i]
  if(!b&&data.length<=4560)continue
  const x=i%width,y=Math.floor(i/width)
  const p=point((x+.5)*600/width,(y+.5)*(motion?7.8:5),b/3)
  p.index=i
  list.push(p)
 }
 return list
}
function type(c,size){
 c.font='bold '+size+'px monospace'
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffffff'
}
function glyph(c,x,y,b){
 c.globalAlpha=Math.min(1,b*1.25)
 c.fillText('.:+*#@'[Math.round(b*5)],x,y)
}
export function preview(data,el,ascii,width,height){
 const context=el.getContext('2d')
 context.clearRect(0,0,el.width,el.height)
 drawField(context,data,el.width,el.height,{width,height,fps:1},ascii,3,true)
}
let lights=eyes,mode='home',time=0,clip,ascii
let layout,kind
export function scene(name,data,text=false,showPortrait=false,grid){
 layout=grid||{width:128,height:40,sourceWidth:128,sourceHeight:40,fps:10}
 kind=grid?text:true
 portrait=null
 if(showPortrait){
  if(!data){
   if(!demo){
    demo=new Uint8Array(50*5120)
    for(let i=0;i<50;i++)demo.set(demoFrame(i/10),i*5120)
   }
   data=demo
  }
  portrait=data;mode=name;time=0;return
 }
 ascii=text
 clip=data&&data.length!==4560?data:null
 mode=name;lights=data?pattern(data):eyes;time=0
}
export function seek(t){time=t}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let last=-50
function draw(now){
 requestAnimationFrame(draw)
 if(now-last<(mode==='show'?28:45))return
 last=now
 const t=reduced.matches?0:now/1000
 ctx.clearRect(0,0,w,h)
 ctx.globalAlpha=1
 if(mode==='home'||mode==='gift')return
 if(portrait){
  const scale=Math.min(w/layout.sourceWidth,h*.92/layout.sourceHeight)
  const width=scale*layout.sourceWidth,height=scale*layout.sourceHeight
  ctx.save()
  ctx.translate((w-width)/2,(h-height)/2)
  drawField(ctx,portrait,width,height,layout,kind,time,reduced.matches)
  ctx.restore()
  return
 }
 ctx.globalCompositeOperation='lighter'
 for(let [x,y,r,a] of stars){
  ctx.globalAlpha=(.36+.22*Math.sin(t+a))*(.4+r*.55)
  ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x*w,y*h,.45+r*1.05,0,7);ctx.fill()
 }
 if(mode==='home'||mode==='gift')return
 const home=mode==='home'
 if(!home&&mode!=='show')return

 const span=home?Math.min(w*.48,h*.71,780):Math.min(w*.85,h*1.36,1160)
 const scale=home?Math.min(w*.78,h*.69,670)/600:Math.min(w/600,h/188)
 const card=document.querySelector('#home')
 const cy=home?card.getBoundingClientRect().top+parseFloat(getComputedStyle(card).paddingTop)*.56:h/2
 const size=Math.max(.61,scale)*(clip?1.5:1)
 const count=clip?clip.length/1920:1
 const pos=Math.max(0,time-15.5)*8%count
 const frame=Math.floor(pos),mix=pos-frame
 if(ascii)type(ctx,size*6.4)
 const blink=lights===eyes&&!reduced.matches&&(!home?time>15:true)
  ? Math.pow(Math.max(0,1-Math.abs((home?t:time)%5-2.5)*4),2):0
 for(const p of lights){
  if(clip)p.b=(clip[frame*1920+p.index]*(1-mix)+clip[((frame+1)%count)*1920+p.index]*mix)/3
  if(p.b<.05)continue
  let x=w/2+(p.x-300)*scale,y=cy+(p.y-94)*scale
  if(blink&&p.y>55)y+=blink*(116-p.y)*scale
  let a=p.b*(.85+.22*Math.sin(2*t+p.phase))
  if(blink&&p.y>55)a*=1-.76*blink
  if(!home){
   const u=Math.max(0,Math.min(1,(time-p.z*4)/(9+p.phase*.46)))
   const k=u*u*(3-2*u)
   if(!reduced.matches){
    x+=(1-k)*((w/2-x)+p.dx*w*.46+Math.sin(u*6+p.phase)*w*.15*u)
    y+=(1-k)*(h*.82-y)-Math.sin(Math.PI*k)*h*(.04+p.z*.21)
   }
   a*=Math.min(1,u*6)
   if(a<.02)continue
  }
  if(ascii)glyph(ctx,x,y,Math.min(1,a))
  else light(ctx,x,y,size*(3.1+p.b*3.4),a*(lights===eyes?.83:1.15))
 }
 if(home){
  for(const [x,y,r] of [[-286,8,8],[254,-65,5],[-203,60,4],[77,73,5],[-40,-46,4],[303,34,10],[-157,1,6],[139,2,6]])
   sparkle(w/2+x*scale,cy+y*scale,size*r*(1+.17*Math.sin(t*2+x)))
 }
}
requestAnimationFrame(draw)


// The demo is an original shaded eye model. Its iris moves behind the eyelids.
function demoFrame(t){
 const result=new Uint8Array(5120)
 const close=Math.max(0,1-Math.abs(t-2.35)*4)
 const opening=Math.min(1,Math.max(0,(t-.55)*1.8),(5-t)*1.9)*(1-close)
 const look=5*Math.tanh((t-1.75)*14)-4*Math.tanh((t-3.35)*11)
 for(let i=0;i<5120;i++){
  const u=i%128-63.5,y=(i>>7)*1.04,x=Math.abs(u)-32,side=Math.sign(u)
  const f=Math.sqrt(Math.max(0,1-(x/24)**2))
  const top=25-x*.125+f*(4-14*opening),bottom=25-x*.125+f*(4+2*opening)
  let b=.92-.45*Math.exp(-((y-18)**2/135+x*x/1200))-.35*Math.exp(-((x+22)**2/42+(y-13)**2/640))-.13*(x/24)**2
  b+=.11*Math.cos((x+33)/6)
  const brow=5+.012*(x-3)**2-x*.09
  b*=1-.96*Math.exp(-((y-brow)**2/(4+6*f)))*Math.min(1,Math.max(0,(30-Math.abs(x))/6))
  if(f>0){
   b-=.32*Math.exp(-((y-top+4)**2/4))*f
   b-=.26*Math.exp(-((y-bottom-1)**2/5))*f
   if(y>=top&&y<=bottom){
    const dx=x-side*look,dy=y-22+2*opening,r=Math.hypot(dx,dy)
    b=.34+.6*f
    if(r<10.6)b=r<5||r>9.5?.015:.12+.07*Math.sin(Math.atan2(dy,dx)*23)+.07*dy/10
    b*=Math.min(1,(y-top)/5)
    if(Math.hypot(dx+side*3,dy+2)<1.4||Math.hypot(dx-side*4,dy+1)<.85)b=1
   }
   b*=1-.99*Math.exp(-((y-top)**2/(2.1+2*f)))
   if(x>5&&y<top&&y>top-5&&Math.sin(3.5*x+y*2)>.58)b*=.38
  }
  result[i]=Math.max(0,Math.min(255,255*b))
 }
 return result
}
let portrait=null,demo=null

const scatter=Array.from({length:192*192},()=>[random()-.5,random()-.5,random()])
const ramp=' .:-=+xX%#@'
const atlas=document.createElement('canvas')
const field=document.createElement('canvas')
const stage=field.getContext('2d')
atlas.width=32*ramp.length;atlas.height=32
const pen=atlas.getContext('2d')
pen.fillStyle='white';pen.font='bold 34px monospace'
pen.textBaseline='middle';pen.textAlign='center'
for(let i=1;i<ramp.length;i++)pen.fillText(ramp[i],32*i+16,17)
function drawField(target,data,w,h,layout,text,clock,settled){
 const {width,height,sourceWidth=0,sourceHeight=0}=layout
 // Draw every character on an integral cell before fitting the entire frame.
 // Fractional cell widths otherwise produce bands on small portrait screens.
 const step=Math.min(20,Math.max(8,Math.ceil(Math.max(w*d,sourceWidth)/width),Math.ceil(Math.max(h*d,sourceHeight)/height)))
 if(field.width!==width*step||field.height!==height*step){
  field.width=width*step;field.height=height*step
 }
 stage.fillStyle='#000';stage.fillRect(0,0,field.width,field.height)
 paintCells(stage,data,field.width,field.height,layout,text,clock,settled)
 target.save()
 target.imageSmoothingQuality='high'
 target.drawImage(field,0,0,w,h)
 target.restore()
}
function paintCells(c,data,w,h,{width,height,fps,speed=1},text,clock,settled){
 const stride=width*height,count=data.length/stride
 const pos=Math.max(0,clock-2.4)*fps*speed%count
 const offset=Math.floor(pos)*stride,next=(offset+stride)%data.length,mix=pos%1
 const sx=w/width,sy=h/height
 const intro=settled?1:Math.min(1,clock/2.4)
 const visible=Math.min(1,intro*7)
 const ceiling=text?255:3
 c.save()
 c.globalCompositeOperation='source-over'
 for(let i=0;i<stride;i++){
  let intensity=(data[offset+i]*(1-mix)+data[next+i]*mix)/ceiling
  let xx=(i%width+.5)/width,yy=((i/width|0)+.5)/height
  if(intro<1){
   const [rx,ry,z]=scatter[i]
   const p=Math.min(1,intro*(1+.15*z))
   const k=(1-p)**2*(1+2*p)
   xx+=(rx+.5-xx)*k+Math.sin(z*6+intro*4)*.13*k*(1-k)
   yy+=(ry+.5-yy)*k+Math.cos(z*6+intro*4)*.22*k*(1-k)
   intensity+=k*(.28+.67*z-intensity)
  }
  if(intensity<.065)continue
  if(text){
   c.globalAlpha=visible*Math.min(1,intensity*1.45)
   c.drawImage(atlas,32*Math.round(10*intensity),0,32,32,xx*w-sx/2,yy*h-sy/2,sx,sy)
  }else light(c,xx*w,yy*h,Math.min(sx,sy)*1.45,visible*intensity)
 }
 c.restore()
}
// Fine etched curves behind the frosted panel.
function paintSilk(){
 const bg=document.querySelector('#silk')
 bg.width=w*d;bg.height=h*d
 const c=bg.getContext('2d')
 c.scale(d,d)
 const haze=c.createRadialGradient(w*.48,h*.4,0,w*.48,h*.4,w*.66)
 haze.addColorStop(0,'#242424');haze.addColorStop(1,'#000')
 c.fillStyle=haze;c.fillRect(0,0,w,h)
 for(let j=0;j<2;j++){
  c.save()
  if(j){c.translate(w,h);c.rotate(Math.PI)}
  for(let i=0;i<126;i++){
   const t=i/125
   c.beginPath()
   c.moveTo(-w*.1,h*(.13+.46*t))
   c.bezierCurveTo(w*(.15+.17*t),h*(.16+.78*t),w*(.02+.24*t),h*(1.14-.68*t),w*1.1,h*(.78+.43*t))
   c.lineWidth=.6
   c.strokeStyle='rgba(255,255,255,'+(.025+.27*Math.pow(1-t,5)+.062*Math.sin(t*7)**2)+')'
   c.stroke()
  }
  c.restore()
 }
}
paintSilk()
