// Two seamless, seeded star layers drift behind Earth as its orientation changes.
const skyLayers=[512,896].map((size,i)=>{
 const tile=document.createElement('canvas')
 tile.width=tile.height=size*2
 const pen=tile.getContext('2d')
 pen.scale(2,2)
 let seed=7381+i
 function rand(){seed=(seed*16807)%2147483647;return seed/2147483647}
 for(let n=0;n<(i?118:215);n++){
  const x=5+rand()*(size-10),y=5+rand()*(size-10)
  const r=i?.5+rand()*.65:.27+rand()*.43
  pen.fillStyle=['#c8e1ff','#ffffff','#ffedce','#90bafa'][n%4]
  pen.globalAlpha=(i?.35:.2)+rand()*.48
  pen.shadowBlur=r>.95?6:0;pen.shadowColor='#78aeff'
  pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fill()
 }
 const layer=document.createElement('div')
 layer.className='stars'
 layer.style.backgroundImage='url('+tile.toDataURL()+')'
 layer.style.backgroundSize=size+'px'
 document.getElementById('stage').prepend(layer)
 return {layer,size}
})
function drift(l,b){
 for(const {layer,size} of skyLayers){
  layer.style.transform='translate3d('+(-l*size/360)+'px,'+(b*size/360)+'px,0)'
 }
}
