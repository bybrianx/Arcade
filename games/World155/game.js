const assisted=new Set()
const found=f=>correct.has(f)||assisted.has(f)
const levels=new Map()
let find=false,pool=[],round=[],queue=[],correct=new Set(),missed=new Set(),errors=new Map(),selected,flash,current,limit,elapsed,started,wrong,tick,advance,letters,flag,focusMisses,original
const aliases={US:['USA','US','America'],GB:['UK','Britain','Great Britain'],CD:['DRC','Democratic Republic of Congo','Congo Kinshasa'],CG:['Congo','Congo Brazzaville','Republic of Congo'],TR:['Turkey'],CI:['Cote d Ivoire'],CZ:['Czech Republic'],SZ:['Swaziland'],AE:['UAE'],RU:['Russia'],KR:['Republic of Korea'],KP:['DPRK'],VA:['Holy See','Vatican'],MM:['Burma'],CV:['Cabo Verde'],TL:['East Timor'],MK:['Macedonia'],BA:['Bosnia'],DO:['Dominican Republic'],PS:['Palestine'],FM:['Federated States of Micronesia']}
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/[^a-z]/g,'').replace(/^st(?!ate)/,'saint')
for(const f of countries)f.keys=[f.name,...f.aliases,...aliases[f.id]||[]].map(clean).filter(Boolean)
function matches(f,value,submit){
 const a=clean(value)
 if(!a)return false
 if(f.keys.includes(a))return true
 if(countries.some(g=>g.keys.includes(a))||a.length<4)return false
 return f.keys.some(b=>{
 if(b.length<5||Math.abs(a.length-b.length)>1||!submit&&a.length!==b.length)return false
 let i=0;while(i<a.length&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i+1)===b.slice(i)||a.slice(i)===b.slice(i+1)
 return a.slice(i+1)===b.slice(i+1)||a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)
 })
}
function mode(b){
 find=b
 $('find').classList.toggle('on',b);$('name').classList.toggle('on',!b)
 $('explain').textContent=b?'Tap the named country. You get three tries.':'Tap a country and type its name.'
}
$('name').onclick=()=>mode(false);$('find').onclick=()=>mode(true)
const regional=()=>countries.filter(f=>$('region').value==='World'||f.region===$('region').value)
function options(id,rows){$(id).replaceChildren(...rows.map(([v,t])=>new Option(t,v)))}
options('region',Object.keys(views).map(r=>[r,r]))
options('time',[...[1,3,5,10,15,20,30].map(n=>[60*n,n+' min']),[0,'Unlimited'],['custom','Custom']])
function toggle(id,input){
 let off=$(id).value!=='custom'
 $(input).hidden=$(input).disabled=off
}
$('region').onchange=()=>{
 const n=regional().length
 options('count',[[n,'All '+n],...[10,25,50,100].filter(i=>i<n).map(i=>[i,i]),['custom','Custom']])
 $('size').max=n;toggle('count','size')
}
$('count').onchange=()=>toggle('count','size')
$('time').onchange=()=>toggle('time','custom')
function home(){
 clearTimeout(advance);clearInterval(tick);phase='home';move(...views.World);document.body.className='home'
 for(const id of ['tools','results','hud','play'])$(id).hidden=true
 $('setup').hidden=false;$('form').reset();$('region').selectedIndex=0;$('region').onchange();$('time').value='0';$('time').onchange();mode(false)
 move(...views.World);layout()
}
$('form').onsubmit=e=>{
 e.preventDefault()
 limit=Number($('time').value)
 if(isNaN(limit)){let [m,s]=$('custom').value.split(':').map(Number);limit=60*m+s;if(!limit)return alert('Choose a positive time or Unlimited.')}
 original=Number($('count').value)||Number($('size').value)
 start()
}
// Start with recognizable, easy-to-tap shapes. Shuffle within each stage.
const familiar=new Set('US CA MX BR AR CL GB FR ES IT DE RU CN IN JP AU NZ EG ZA SA SE NO TR ID TH MG'.split(' '))
function sequence(items,n){
 const shuffled=d3.shuffle([...items])
 if(!find)return shuffled.slice(0,n)
 const easiest=new Set('US CA MX BR GB FR ES IT CN IN JP AU EG ZA'.split(' '))
 const starters=shuffled.filter(f=>familiar.has(f.id)).sort((a,b)=>Number(easiest.has(b.id))-Number(easiest.has(a.id)))
 const count=Math.min(4,Math.ceil(n*.35))
 const first=starters.slice(0,count)
 const byArea=shuffled.filter(f=>!first.includes(f)).sort((a,b)=>b.area-a.area)
 while(first.length<count)first.push(byArea.shift())
 const rest=d3.shuffle(byArea).slice(0,n-count)
 const tier=f=>familiar.has(f.id)||f.area>=900000?0:f.area>=130000?1:2
 return first.concat(rest.sort((a,b)=>tier(a)-tier(b)))
}
function celebrateAnswer(f,guided){
 const box=$('success')
 box.classList.toggle('guided',guided)
 $('verdict').textContent=guided?'Guided find':'✓ Correct!'
 $('solvedName').textContent=f.name
 $('award').textContent=guided?'Practice · No point':'+1 point'
 box.hidden=false
 $('play').innerHTML='<strong class="good">'+(queue.length?'Next country coming up…':'Round complete')+'</strong>'
 if(!guided)$('score').animate([{color:'#61ffc1',transform:'scale(1.25)'},{color:'white',transform:'scale(1)'}],{duration:900})
 update();draw();advance=setTimeout(next,800)
}
function start(retry){
 assisted.clear();levels.clear();atlasKey=null
 clearTimeout(advance);clearInterval(tick);clearTimeout(tapTimer)
 document.body.className='';$('setup').hidden=$('results').hidden=true
 $('hud').hidden=$('play').hidden=$('tools').hidden=false
 round=retry?sequence(retry,retry.length):sequence(regional(),original)
 pool=find?regional():round
 queue=[...round];correct=new Set();missed=new Set();errors=new Map()
 selected=flash=null;wrong=elapsed=0;phase='play'
 $('bar').max=round.length
 resetView();layout();next();tick=setInterval(update,100)
}
const clock=t=>[Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')
function spent(){return elapsed+(phase==='play'?performance.now()-started:0)}
function update(){
 const t=spent()/1000
 $('score').textContent=correct.size+' / '+round.length
 $('bar').value=correct.size
 $('clock').textContent=clock(limit?Math.max(0,Math.ceil(limit-t)):Math.floor(t))
 if(limit&&t>=limit&&phase==='play')finish()
}
function pause(){elapsed=spent();phase='feedback';update()}
function next(){
 $('success').hidden=true
 clearTimeout(tapTimer)
 if(!queue.length)return finish()
 current=find?queue[0]:null;arrowPoint=null;$('prompt').replaceChildren()
 phase='play';started=performance.now();selected=flash=null
 if(find){
 $('prompt').innerHTML='<strong>Find <em>'+current.name+'</em></strong><img alt="Flag" src="flags/'+current.id+'.svg">'
 $('play').innerHTML='<div id="feedback">'+(3-(errors.get(current)?.length||0))+' tries left</div><div id="hints"></div><div class="row" id="actions"><button id="hint" onclick="narrow()">Hint · '+(levels.get(current)||0)+'/3</button><button onclick="skip()" '+(queue.length===1?'disabled':'')+'>Skip</button></div>'
 $('prompt').animate([{opacity:.3,transform:'translateY(-6px)'},{opacity:1,transform:'translateY(0)'}],{duration:350})
 }else idle()
 update();draw()
}
function idle(){
 $('play').innerHTML='<div class="row"><small style="margin:0">Tap a country to name it</small><button onclick="locate()">Locate unsolved</button></div>'
 if(!matchMedia('(pointer:coarse)').matches)$('play').insertAdjacentHTML('afterbegin','<input disabled placeholder="Select a country first">')
}
function locate(){
 const f=d3.shuffle([...queue])[0];focusCountry(f);guess(f)
}
function nameInput(f){
 selected=f;letters=0;flag=false
 $('play').innerHTML='<div id="hints"></div><form id="answer"><input autocomplete="off" autocapitalize="words" spellcheck="false" id="entry" placeholder="Country name" enterkeyhint="go"></form><div id="feedback"></div><div class="row"><button onclick="flag=true;hint()">Flag</button><button onclick="letters++;hint()">Letter</button><button onclick="locate()">Locate unsolved</button></div>'
 const input=$('entry')
 input.oninput=()=>{if(matches(f,input.value,false))solve(f)}
 $('answer').onsubmit=e=>{
 e.preventDefault()
 if(phase!=='play'||!input.value.trim())return
 if(matches(f,input.value,true))return solve(f)
 wrong++;errors.set(f,[]);blink(f);input.select();input.classList.remove('shake');void input.offsetWidth;input.classList.add('shake');$('feedback').textContent='Try again'
 }
 input.focus({preventScroll:true})
 const pos=projection(f.point)
 if(pos[1]>$('play').getBoundingClientRect().top-22)move(...f.point,z)
 draw()
}
function hint(){
 let i=0
 const text=[...selected.name].map(c=>/\p{L}/u.test(c)&&++i>letters?'_':c).join(' ')
 $('hints').innerHTML=(flag?'<img src="flags/'+selected.id+'.svg" alt="Flag">':'')+(letters?text:'')
}
function narrow(){
 if(phase!=='play')return
 const n=Math.min(3,(levels.get(current)||0)+1)
 levels.set(current,n)
 $('hint').textContent='Hint · '+n+'/3'
 const [a,b]=current.point
 const close=Math.min(96,Math.max(2.5,.34/current.radius))
 if(n===1){
  const [l,t,k]=views[current.region]
  const half=d3.geoInterpolate([l,t],current.point)(.48)
  move(...half,Math.min(k,close*.48))
  $('hints').textContent=current.region
 }else if(n===2){
  const area=Math.max(1.7,Math.min(12,close*.65))
  move(a+15/area,b-9/area,area)
  $('hints').textContent='Look in this area'
 }else{
  focusCountry(current)
  $('hints').textContent='Tap the gold outline'
 }
}
function skip(){
 if(phase!=='play'||queue.length<2)return
 pause();queue.push(queue.shift());next()
}
function blink(f){flash=f;draw();setTimeout(()=>{if(flash===f){flash=null;draw()}},650)}
function guess(f,point=f.point){
 if(phase!=='play'||found(f))return
 if(limit&&spent()>=limit*1000)return finish()
 if(!find)return nameInput(f)
 if(f===current)return solve(f)
 arrowPoint=point;wrong++;pause();flash=f;draw();$('feedback').classList.add('wrong')
 const list=errors.get(current)||[];list.push(f);errors.set(current,list)
 const km=Math.round(d3.geoDistance(f.point,current.point)*6371)
 $('feedback').textContent='≈ '+km.toLocaleString()+' km between centers · '+(3-list.length)+' tries left'
 $('actions').hidden=true
 if(list.length>=3){
 missed.add(current);queue.shift()
 phase='review'
 $('feedback').textContent='Finding '+current.name+'…'
 $('hints').textContent='Clock paused · Missed'
 flyToAnswer()
 }else advance=setTimeout(()=>{phase='play';started=performance.now();$('actions').hidden=false},850)
}
function confirmGuided(){
 if(phase!=='review')return
 phase='feedback';flash=null;arrowPoint=null;assisted.add(current)
 celebrateAnswer(current,true)
}
function solve(f){
 if(phase!=='play')return
 pause();correct.add(f);selected=flash=null;queue.splice(queue.indexOf(f),1)
 celebrateAnswer(f,false)
}
function giveUp(){$('confirmEnd').showModal()}
function finish(){
 $('success').hidden=true
 cancelAnimationFrame(flight);flight=0
 clearTimeout(tapTimer)
 if(phase==='end')return
 elapsed=spent();phase='end';clearInterval(tick);clearTimeout(advance);$('confirmEnd').close()
 selected=flash=null;pool=regional();document.body.className=''
 $('play').hidden=$('hud').hidden=true;$('results').hidden=false
 if(!find)for(const f of errors.keys())if(!correct.has(f))missed.add(f)
 const left=round.filter(f=>!correct.has(f)),n=correct.size
 $('results').innerHTML=`<small>ROUND RESULTS</small><h2>${n} / ${round.length}</h2>
 <p>${clock(Math.floor(elapsed/1000))} played · ${n+wrong?Math.round(n/(n+wrong)*100)+'%':'—'} accuracy</p>
 <small>Green • found &nbsp; Red • missed &nbsp; Gray • unanswered</small>
 ${assisted.size?'<p>'+assisted.size+' guided · included in Retry missed</p>':''}
 <div id="review">Tap a country to review</div>
 <details><summary>Missed & unanswered (${left.length})</summary><div id="list"></div></details>
 <div class="row"><button onclick="start()">Play Again</button><button id="retry" ${left.length?'':'disabled'}>Retry missed</button></div>
 <div id="attempts"></div><button class="primary" onclick="home()">Main Menu</button>`
 const recovered=[...errors.keys()].filter(f=>correct.has(f))
 if(find&&recovered.length)$('attempts').innerHTML='<details><summary>Correct after retries ('+recovered.length+')</summary>'+recovered.map(f=>'<p>'+f.name+' · You picked '+errors.get(f).map(g=>g.name).join(', ')+'</p>').join('')+'</details>'
 $('retry').onclick=()=>start(left)
 for(const f of left){
 const b=document.createElement('button');b.textContent=f.name+(!find&&errors.has(f)?' · Missed':errors.has(f)?' · You picked '+errors.get(f).map(g=>g.name).join(', '):' · Unanswered')
 b.onclick=()=>{$('results').querySelector('details').open=false;$('review').textContent=f.name;selected=null;focusCountry(f)}
 $('list').append(b)
 }
 resetView();layout()
}
home()

// In-page option lists stay inside small portrait and landscape viewports.
const choices=document.createElement('dialog')
choices.id='choices'
document.body.append(choices)
const pickers=[]
function refreshPickers(){
 for(const [select,button] of pickers)button.textContent=select.selectedOptions[0]?.text||''
}
for(const select of document.querySelectorAll('#setup select')){
 const button=document.createElement('button')
 button.type='button';button.className='picker';button.id=select.id+'Picker'
 const title=select.labels[0].textContent
 button.setAttribute('aria-haspopup','dialog')
 select.after(button);pickers.push([select,button])
 button.onclick=()=>{
  choices.replaceChildren(title)
  for(const option of select.options){
   const item=document.createElement('button')
   item.textContent=option.text
   item.classList.toggle('on',option.selected)
   item.onclick=()=>{
    select.value=option.value
    select.dispatchEvent(new Event('change',{bubbles:true}))
    choices.close();refreshPickers()
   }
   choices.append(item)
  }
  const cancel=document.createElement('button')
  cancel.textContent='Cancel';cancel.onclick=()=>choices.close()
  choices.append(cancel);choices.showModal();choices.scrollTop=0
 }
}
$('form').addEventListener('change',refreshPickers)
$('form').addEventListener('reset',()=>queueMicrotask(refreshPickers))
refreshPickers()
$('tagline').textContent=countries.length+' countries · Explore the world'
