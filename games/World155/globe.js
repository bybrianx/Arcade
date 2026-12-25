const rosterSize=155
const $=id=>document.getElementById(id),countries=land.filter(f=>f.region).sort((a,b)=>b.area-a.area).slice(0,rosterSize),canvas=$('map'),ctx=canvas.getContext('2d',{willReadFrequently:true}) 
let gpu,bg,arrowPoint
try{gpu=makeRenderer($('earth'))}catch(e){console.warn(e)}
if(!gpu){
 const fallback=document.createElement('canvas')
 fallback.id='earth';$('earth').replaceWith(fallback);bg=fallback.getContext('2d')
}
const projection=d3.geoOrthographic().clipAngle(90),path=d3.geoPath(projection,ctx)
const views={World:[15,17,1],Africa:[18,2,1.38],Europe:[17,53,2.15],Asia:[91,37,1.16],'North America':[-99,34,1.22],'South America':[-60,-17,1.45],Oceania:[162,-17,1.38]}
let phase='home',lon=6,lat=0,z=1,X,Y,R,W,H,markers=[],hits=[],pixels,frame,dirty=true
const image=new Image()
image.onload=()=>{
 if(gpu&&image.width<=8192){
 const gl=$('earth').getContext('webgl2')
 if(gl.getParameter(gl.MAX_TEXTURE_SIZE)>=image.width){
 gpu.upload(0,image);pixels=true;dirty=true;draw();return
 }
 }
 const tmp=document.createElement('canvas');tmp.width=4096;tmp.height=2048
 const t=tmp.getContext('2d');t.drawImage(image,0,0,4096,2048);if(gpu)gpu.upload(0,tmp);pixels=gpu?true:t.getImageData(0,0,4096,2048).data;dirty=true;draw()
}
image.src=texture
const centers={TV:[179.19,-8.52],VA:[12.453,41.903],MC:[7.42,43.734],KI:[172.98,1.4],FJ:[178,-17.8],PS:[35.25,32],MH:[171.38,7.1],FM:[158.2,6.9],MV:[73.51,4.17],NR:[166.93,-.52],PW:[134.48,7.5],TO:[-175.2,-21.15],WS:[-172,-13.8],SG:[103.82,1.35]}
for(const f of countries){
 if(f.id==="TV")f.point=centers.TV
 f.radius=Math.sqrt(f.area/Math.PI)/6371
}
function layout(){
 W=innerWidth;H=innerHeight
 const portrait=W<=735&&H>=W,home=phase==='home',end=phase==='end',side=H<=530&&!home&&!end
 X=W/2;Y=H/2;let w=W,h=H
 if(home||end){
 const box=$(home?'setup':'results').getBoundingClientRect()
 if(portrait){h=box.top;Y=h/2}else{w=box.left;X=w/2}
 }else if(side){X=(W+245)/2;w=W-290}
 else{h=H-(find?235:185);Y=(find?125:84)+h/2}
 R=Math.max(55,Math.min(w,h)*.455)
 const k=Math.min(2,devicePixelRatio)
 canvas.width=W*k;canvas.height=H*k;ctx.setTransform(k,0,0,k,0,0)
 dirty=true;draw()
}
let wheelTimer,rolling=false,atlas,atlasKey
function moving(){return pointers.size>0||rolling}
function cacheBorders(){
 const key=[phase==='end',pool.map(f=>f.id).join(''),[...correct,...assisted].map(f=>f.id).join(''),selected?.id,flash?.id,round.map(f=>f.id).join(''),[...missed].map(f=>f.id).join('')].join('|')
 if(key===atlasKey)return
 const surface=document.createElement('canvas')
 const width=gpu?4096:2048;surface.width=width;surface.height=width/2
 const pen=surface.getContext('2d'),flat=d3.geoPath(d3.geoEquirectangular().translate([width/2,width/4]).scale(width/(2*Math.PI)),pen)
 for(const f of land){
  pen.beginPath();flat(f)
  pen.fillStyle=f===flash?'#ff4848ad':f===selected?'#208cffad':found(f)?'#17dc9cad':phase==='end'&&missed.has(f)?'#fa5555ad':phase==='end'&&round.includes(f)?'#9eafc4ad':pool.includes(f)?'#618bba05':'#040e20ad'
  pen.fill()

 }
 if(gpu)gpu.upload(1,surface);else atlas=pen.getImageData(0,0,2048,1024).data;atlasKey=key
}
function satellite(){
 const fast=phase!=='home'
 if(fast)cacheBorders()
 if(gpu){if(pixels)gpu.paint(fast);return}
 const step=1/Math.min(1.5,devicePixelRatio)
 const w=Math.ceil(W/step),h=Math.ceil(H/step),r=R*z/step
 if(bg.canvas.width!==w||bg.canvas.height!==h){bg.canvas.width=w;bg.canvas.height=h}
 if(!pixels)return
 const out=bg.createImageData(w,h),data=out.data,a=lat*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 for(let j=Math.max(0,Math.floor(Y/step-r));j<Math.min(h,Y/step+r);j++){
 const y=(Y/step-j-.5)/r
 for(let i=Math.max(0,Math.floor(X/step-r));i<Math.min(w,X/step+r);i++){
 const x=(i+.5-X/step)/r,q=1-x*x-y*y
 if(q<0)continue
 const v=Math.sqrt(q),u=(2048+lon*4096/360+Math.atan2(x,v*c-y*s)*2048/Math.PI+4096)&4095
 const row=Math.min(2047,Math.max(0,Math.floor(1024-Math.asin(y*c+v*s)*2048/Math.PI)))
 const index=4*(row*4096+u),o=4*(j*w+i),light=.74+.31*v,edge=45*(1-v)**4
 const sea=Math.max(0,1-Math.max(pixels[index],pixels[index+1],pixels[index+2])/55)
 data[o]=pixels[index]*light+sea*6;data[o+1]=pixels[index+1]*light+sea*48+edge;data[o+2]=pixels[index+2]*light+sea*77+edge*2;data[o+3]=255
 if(fast){
 const k=((row>>1)*2048+(u>>1))*4,alpha=atlas[k+3]/255
 for(let n=0;n<3;n++)data[o+n]+=(atlas[k+n]-data[o+n])*alpha
 }
 }}
 bg.putImageData(out,0,0)
}
function draw(){if(!frame)frame=requestAnimationFrame(render)}
function render(){
 frame=null;if(!W||!H)return
 drift(lon,lat);satellite();dirty=false
 projection.translate([X,Y]).rotate([-lon,-lat]).scale(R*z).clipExtent([[0,0],[W,H]])
 ctx.clearRect(0,0,W,H)
 if(phase==="home"&&pixels){borders();ctx.beginPath();ctx.arc(X,Y,R*z,0,7);ctx.strokeStyle="#70caff";ctx.shadowColor="#238aff";ctx.shadowBlur=24;ctx.stroke();ctx.shadowBlur=0;return}
 ctx.beginPath();ctx.arc(X,Y,R*z,0,7);ctx.strokeStyle='#74c9ff';ctx.shadowBlur=24;ctx.shadowColor='#198bff';ctx.lineWidth=2;ctx.stroke();ctx.shadowBlur=0
 borders();markers=[];hits=[]
 const home=phase==='home',end=phase==='end'
 for(const f of land){
 const active=!home&&pool.includes(f),color=home?'':f===flash?'#ff4848':f===selected?'#208cff':found(f)?'#17dc9c':end&&missed.has(f)?'#fa5555':end&&round.includes(f)?'#9eafc4':active?'#618bba':'#040e20'
 if(!active||d3.geoDistance(f.point,[lon,lat])>1.54)continue
 const [x,y]=projection(f.point)
 if(x<0||x>W||y<0||y>H)continue
 if(phase!=='review'&&f.radius*R*z<9&&(z>=2.1||f===selected||end)||f.id==='TV'&&z>=2.1){
 markers.push({x,y,f,color:color==='#618bba'?'#679ed0':color})
 }
 if((found(f)||end&&round.includes(f))&&z>=2.4&&f.radius*R*z>f.name.length*2.6)hits.push({x,y,f})
 }
 for(const {x,y,f,color} of markers){ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1;ctx.stroke()}
 ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#041124';ctx.fillStyle='white'
 for(const {x,y,f} of hits){ctx.strokeText(f.name,x,y);ctx.fillText(f.name,x,y)}
 guide()
}
function guide(){
 if(!find||!current||!['play','feedback','review'].includes(phase)||found(current))return
 const [x,y]=projection(current.point),front=d3.geoDistance([lon,lat],current.point)<Math.PI/2
 if(phase==='review'){if(front&&!flight)circleAnswer(x,y);return}
 if(levels.get(current)===3){
  const p=new Path2D();path.context(p)(current)
  ctx.save();ctx.lineJoin='round';ctx.strokeStyle='#ffe269';ctx.lineWidth=3.5;ctx.fillStyle='#ffdc5055';ctx.fill(p);ctx.stroke(p);ctx.restore()
 }
 if(!errors.has(current)||phase==='review')return
 if(!arrowPoint||d3.geoDistance([lon,lat],arrowPoint)>Math.PI/2)return
 const [ax,ay]=projection(arrowPoint)
 const [tx,ty]=front?[x,y]:projection(d3.geoInterpolate(arrowPoint,current.point)(.012))
 const angle=Math.atan2(ty-ay,tx-ax)
 ctx.save();ctx.translate(ax,ay);ctx.rotate(angle)
 ctx.fillStyle='#ff625a';ctx.strokeStyle='#091528';ctx.lineWidth=3
 ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.stroke()
 ctx.translate(30,0)
 ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-22,-11);ctx.lineTo(-17,0);ctx.lineTo(-22,11);ctx.closePath()
 ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#172235';ctx.stroke();ctx.fillStyle='#ffe46f';ctx.fill();ctx.restore()
}
function move(l,b,k){
 // Rotate around a fixed center. Allow extra latitude at high zoom for polar regions.
 lon=((l+180)%360+360)%360-180
 z=Math.max(.8,Math.min(130,k))
 const maxTilt=Math.min(68,35+Math.max(0,z-1)*48)
 lat=Math.max(-maxTilt,Math.min(maxTilt,b))
 dirty=true;draw()
}
function zoom(f){if(!flight)move(lon,lat,z*f)}
function resetView(){
 const [l,b,k]=views[$('region').value]
 move(l,b,k)
}
function focusCountry(f){move(...f.point,Math.min(96,Math.max(2.5,.34/f.radius)))}
function pick(x,y){
 if(phase==='home'||Math.hypot(x-X,y-Y)>R*z+6)return
 if(phase==='review'){
 if(flight)return
 const [cx,cy]=projection(current.point)
 if(d3.geoContains(current,projection.invert([x,y]))||(current.radius*R*z<12&&Math.hypot(x-cx,y-cy)<12))confirmGuided()
 else if(d3.geoDistance(current.point,[lon,lat])>.3)flyToAnswer()
 return
 }
 let m=markers.map(a=>[Math.hypot(x-a.x,y-a.y),a.f]).sort((a,b)=>a[0]-b[0])[0]
 let f=m&&m[0]<13?m[1]:pool.find(a=>d3.geoContains(a,projection.invert([x,y])))
 if(!f)return
 if(phase==='end'){selected=f;$('review').textContent=f.name;draw()}
 else if(phase==='play'&&!found(f))guess(f,m&&m[0]<13?f.point:projection.invert([x,y]))
}
const pointers=new Map()
let drag=false,lastTap=0,tapTimer
canvas.onpointerdown=e=>{
 if(flight)return
 if(e.button!==0)return
 canvas.setPointerCapture(e.pointerId)
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,start:e})
 drag=pointers.size>1;if(drag)clearTimeout(tapTimer)
}
canvas.onpointermove=e=>{
 const p=pointers.get(e.pointerId);if(!p)return
 if(!drag&&Math.hypot(e.clientX-p.start.clientX,e.clientY-p.start.clientY)<6)return
 drag=true
 const other=[...pointers.values()].find(a=>a!==p)
 if(other){const d=(x,y)=>Math.hypot(other.x-x,other.y-y);zoom(d(e.clientX,e.clientY)/Math.max(1,d(p.x,p.y)))}
 else{
  const degrees=180/(Math.PI*R*z)
  const dx=(e.clientX-p.x)*degrees/Math.max(.5,Math.cos(lat*Math.PI/180))
  const dy=(e.clientY-p.y)*degrees
  move(lon-dx,lat+dy,z)
 }
 p.x=e.clientX;p.y=e.clientY
}
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=true;dirty=true;draw()}
canvas.onpointerup=e=>{
 if(flight)return
 pointers.delete(e.pointerId);dirty=true;draw()
 if(drag)return
 let x=e.clientX,y=e.clientY
 if(phase==="review"||e.pointerType==="mouse")return pick(x,y)
 if(Date.now()-lastTap<245){clearTimeout(tapTimer);lastTap=0;let pos=projection.invert([x,y]);if(Math.hypot(x-X,y-Y)<R*z)move(...pos,z*1.8)}
 else{lastTap=Date.now();tapTimer=setTimeout(()=>pick(x,y),245)}
}
canvas.onwheel=e=>{e.preventDefault();rolling=true;clearTimeout(wheelTimer);wheelTimer=setTimeout(()=>{rolling=false;dirty=true;draw()},130);zoom(Math.exp(-e.deltaY*.0015))}
window.onresize=layout
window.visualViewport?.addEventListener("resize",()=>{
 const kb=Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop)
 $("play").style.bottom=kb+10+"px"
 if(kb>80&&selected&&phase==="play")move(...selected.point,z)
})
let lastTurn=0
function spin(time){
 if(phase==='home'&&!pointers.size&&!document.hidden&&time-lastTurn>=(gpu?15:55)){
  move(lon+Math.min(80,time-lastTurn)*.0033,lat,z);lastTurn=time
 }
 requestAnimationFrame(spin)
}
requestAnimationFrame(spin)
async function full(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{document.body.classList.toggle('clear')}
}
