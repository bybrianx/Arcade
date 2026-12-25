// Project the same coastlines at a fixed screen-space stroke width on every frame.
const outlines=[]
for(const f of land){
 const rings=f.geometry.type==='Polygon'?f.geometry.coordinates:f.geometry.coordinates.flat()
 for(const ring of rings){
  const xyz=new Float32Array(ring.length*3)
  let i=0
  for(const [a,b] of ring){
   const l=a*Math.PI/180,t=b*Math.PI/180
   xyz[i++]=Math.cos(t)*Math.cos(l)
   xyz[i++]=Math.cos(t)*Math.sin(l)
   xyz[i++]=Math.sin(t)
  }
  outlines.push(xyz)
 }
}
function borders(){
 const a=lon*Math.PI/180,b=lat*Math.PI/180,s=Math.sin(a),c=Math.cos(a),t=Math.sin(b),u=Math.cos(b),r=R*z
 ctx.save();ctx.beginPath()
 for(const line of outlines){
  let pen=false,px,py
  for(let i=0;i<line.length;i+=3){
   const x=line[i],y=line[i+1],v=line[i+2],q=x*c+y*s
   if(q*u+v*t<0){pen=false;continue}
   const h=X+r*(y*c-x*s),k=Y-r*(v*u-q*t)
   if(!pen){ctx.moveTo(h,k);pen=true}
   else if(i+3<line.length&&Math.abs(px-h)+Math.abs(py-k)<.65)continue
   else ctx.lineTo(h,k)
   px=h;py=k
  }
 }
 ctx.lineWidth=1;ctx.lineJoin='round';ctx.strokeStyle='rgba(245,249,229,.68)';ctx.stroke();ctx.restore()
}
let flight=0
function flyToAnswer(){
 const f=current, route=d3.geoInterpolate([lon,lat],f.point)
 const initial=z, final=Math.max(1.05,1+(Math.abs(f.point[1])-35)/48,Math.min(5.2,0.115/f.radius))
 const travel=route.distance, duration=1050+travel*370
 const wide=Math.min(initial,final,Math.max(1,1.1/Math.max(.04,travel)))
 const start=performance.now()
 const ease=x=>x*x*(3-2*x)
 function step(now){
  if(phase!=='review'||current!==f){flight=0;return}
  const p=Math.min(1,(now-start)/duration)
  const pos=route(ease(p))
  const k=p<.42?initial*(wide/initial)**ease(p/.42):wide*(final/wide)**ease((p-.42)/.58)
  move(...pos,k)
  flight=p<1?requestAnimationFrame(step):0
  if(!flight)$('feedback').textContent='Tap '+f.name+' inside the circle'
 }
 flight=requestAnimationFrame(step)
}
function circleAnswer(x,y){
 const radius=Math.max(23,Math.min(R*.34, R*z*current.radius*1.45+7))
 ctx.save();ctx.beginPath();ctx.arc(x,y,radius,0,2*Math.PI)
 ctx.shadowColor='#031814';ctx.shadowBlur=5;ctx.lineWidth=6;ctx.strokeStyle='#0a3226aa';ctx.stroke()
 ctx.shadowBlur=0;ctx.lineWidth=3;ctx.strokeStyle='#fff68a';ctx.stroke();ctx.restore()
}
