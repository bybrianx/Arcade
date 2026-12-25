const $=id=>document.getElementById(id)
const goal=$('goal'),action=$('action'),results=$('results'),main=document.querySelector('main')
const modes=[...document.querySelectorAll('nav button')]
const seconds=ms=>(ms/1000).toFixed(3)
let classic='10.000',random=false,target,start,phase
function fit(){goal.style.width=Math.max(2,goal.value.length+.3)+'ch'}
function setup(isRandom,keep=false){
 results.hidden=true
 main.hidden=false
 document.body.classList.remove('finished')
 results.querySelectorAll('i').forEach(p=>p.remove())
 document.body.classList.remove('running')
 phase='ready'
 random=isRandom
 modes.forEach((b,i)=>b.setAttribute('aria-pressed',Boolean(i)===random))
 goal.readOnly=random
 goal.value=keep?seconds(target):random?seconds(2000+100*Math.floor(Math.random()*281)):classic
 fit()
 $('help').textContent=random?'Random target from 2 to 30 seconds':'Tap the time to edit'
 action.textContent='START'
 $('status').textContent='Press the button or Space to start'
}
modes.forEach((b,i)=>b.onclick=()=>setup(Boolean(i)))
goal.onfocus=()=>{if(!random)goal.select()}
goal.oninput=()=>{classic=goal.value;fit()}
goal.onkeydown=e=>{if(e.key==='Enter')action.focus()}
function begin(now){
 const value=goal.value.trim().replace(',','.')
 target=Math.round(Number(value)*1000)
 if(!/^(?:\d+\.?\d{0,3}|\.\d{1,3})$/.test(value)||!(target>0&&target<=999999)){
  $('help').textContent='Enter 0.001 to 999.999 seconds'
  goal.focus();return
 }


 start=now
 phase='running'
 action.focus({preventScroll:true})
 goal.readOnly=true
 goal.value=seconds(target);fit()
 document.body.classList.add('running')
 $('help').textContent='Timer running'
 action.textContent='STOP'
 $('status').textContent='Tap anywhere or press Space to stop'
}
function stop(now){
 phase='result'
 const elapsed=Math.round(now-start),delta=elapsed-target,d=Math.abs(delta)
 $('target').textContent=seconds(target)+' s'
 $('actual').textContent=seconds(elapsed)+' s'
 $('difference').textContent=d?seconds(d)+' s '+(delta<0?'early':'late'):'Perfect! 0.000 s'
 document.body.style.setProperty('--result',!d?'#ffd454':d<=100?'#41efa5':d<=500?'#60baff':d<=1000?'#ffac55':'#ff6879')
 main.hidden=true
 document.body.className='finished'
 results.hidden=false
 $('actual').style.fontSize='min(92px,'+Math.min(17,145/$('actual').textContent.length)+'vw)'
 if(!d)celebrate()
}
document.addEventListener('pointerdown',e=>{
 const now=performance.now()
 if(!e.isPrimary||e.button!==0)return
 if(phase==='running'){e.preventDefault();stop(now)}
 else if(phase==='ready'&&e.target===action){e.preventDefault();begin(now)}
 else if(phase==='result'&&[ $('retry'),$('menu') ].includes(e.target)){
  e.preventDefault();reset(e.target===$('retry'))
 }
})
function reset(keep){
 setup(random,keep)
 action.focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{
 if(e.code!=='Space')return
 e.preventDefault()
 if(e.repeat)return
 if(phase==='result')reset(e.target!==$('menu'))
 else if(phase==='running')stop(performance.now())
 else begin(performance.now())
})
action.onclick=e=>{
 if(e.detail===0&&!e.pointerType)phase==='running'?stop(performance.now()):begin(performance.now())
}
for(const button of [$('retry'),$('menu')]){
 button.onclick=e=>{if(e.detail===0&&!e.pointerType)reset(button===$('retry'))}
}
function celebrate(){
 for(let i=0;i<90;i++){
  const piece=document.createElement('i')
  piece.style.left=Math.random()*99+'vw'
  piece.style.background=['#26aaff','#fff','#ffce47','#35ebdc'][i%4]
  results.append(piece)
  piece.animate([{transform:'translateY(0)'},{transform:'translateY(105vh) rotate(680deg)'}],1200+Math.random()*1100).onfinish=()=>piece.remove()
 }
}
setup(false)
