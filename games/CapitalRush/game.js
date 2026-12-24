const $=id=>document.getElementById(id), app=$('app'), modal=$('modal')
const modes=[
 ['Random Rush','Name the capital of each state','M14 2 4 14h7l-1 8 10-13h-7z'],
 ['Map Challenge','Identify the state and its capital','M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17'],
 ['Multiple Choice','Pick the capital from four cities','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17l3 3 5-6'],
 ['Reverse','Match each capital to its state','M3 7h18l-5-5M21 17H3l5 5']]
let mode=0,limit=300,start,timer,queue,correct,wrong,hints,current,answer,locked,advance,playing
const logo='<img src="icon.svg" alt="">'
function home(){
 mode=0
 app.innerHTML=`<header>★ ★ ${logo} ★ ★</header><h1>Capital <em>Rush</em></h1><p>50 states. 50 capitals. How fast can you go?</p>
 <div class="label">Game mode</div>${modes.map(([name,desc,path],i)=>`<button class="row mode" onclick="choose(${i})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg><span>${name}<small>${desc}</small></span></button>`).join('')}
 <label for="limit">Time limit</label><form onsubmit="begin();return false"><div class="row"><select id="limit" onchange="$('custom').hidden=$('custom').disabled=this.value!='custom'">
 ${[1,3,5,10].map(n=>`<option value="${60*n}" ${n===5?'selected':''}>${n} minute${n===1?'':'s'}</option>`).join('')}<option value="0">Unlimited</option><option value="custom">Custom</option></select>
 <input id="custom" aria-label="Custom time MM:SS" hidden disabled required pattern="[0-9]{1,2}:[0-5][0-9]" placeholder="MM:SS"></div>
 <button class="primary">Start Game &nbsp; →</button></form>`
 choose(0)
}
function choose(i){
 mode=i
 document.querySelectorAll('.mode').forEach((el,j)=>{el.classList.toggle('active',i===j);el.setAttribute('aria-pressed',i===j)})
}
function begin(){
 limit=Number($('limit').value)
 if(isNaN(limit)){
  const [m,s]=$('custom').value.split(':').map(Number)
  limit=m*60+s
  if(!limit)return alert('Enter at least 00:01.')
 }
 countdown()
}
function shuffle(list){
 const a=[...list]
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
function countdown(){
 let n=3
 app.innerHTML=logo+'<h2>'+modes[mode][0]+'</h2><b class="big" id="count">3</b>'
 timer=setInterval(()=>{if(--n)$('count').textContent=n;else{clearInterval(timer);play()}},1000)
}
function clock(t){return [Math.floor(t/60),t%60].map(n=>String(n).padStart(2,'0')).join(':')}
function elapsed(){return (Date.now()-start)/1000}
function tick(){
 if(limit&&elapsed()>=limit){finish('Time’s up');return false}
 $('clock').textContent=clock(limit?Math.ceil(limit-elapsed()):Math.floor(elapsed()))
 return true
}
function play(){
 queue=shuffle(states);correct=[];wrong=hints=0;playing=true
 app.innerHTML=`<div class="pair"><button class="plain" onclick="giveUp()">× Give up</button><strong id="score"></strong><time id="clock"></time></div>
 <progress max="50" id="bar"></progress><small>${modes[mode][0]}</small><section id="question"></section>
 <section id="history"></section>`
 start=Date.now();tick();timer=setInterval(tick,100);next()
}
function rows(items){return items.map(([s,,c])=>`<div class="pair item"><span>${s}</span>${c}</div>`).join('')}
function update(){
 $('score').textContent=correct.length+' / 50'
 $('bar').value=correct.length
 $('history').innerHTML=correct.length?`<div class="pair"><span class="label">Recent correct</span><button class="plain" onclick="showAll()">View all ↗</button></div>${rows(correct.slice(-3).reverse())}`:''
}
function showAll(){
 modal.innerHTML='<h2>Correct answers</h2>'+rows([...correct].reverse())+'<button class="primary" onclick="modal.close()">Close</button>'
 modal.showModal()
}
function giveUp(){
 modal.innerHTML='<h2>End this round?</h2><p>The clock keeps running.</p><button onclick="modal.close()">Keep playing</button> <button onclick="finish(\'Round ended\')">Give up</button>'
 modal.showModal()
}
function next(){
 update()
 if(!queue.length)return finish('Round complete')
 locked=false
 current=queue.shift();answer=current[mode===3?0:2]
 $('question').innerHTML=`<div id="art"></div><h2 id="title">${mode===1?'Name the capital':current[mode===3?2:0]}</h2>
 ${mode===2?'<div class="answers" id="choices"></div>':`<b id="hint"></b><form id="guess"><input aria-label="Your answer" id="entry" placeholder="Type the ${mode===3?'state':'capital'}…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go"></form>`}
 <div id="status" role="status"></div><div class="row">${mode===2?'':'<button id="reveal">Hint</button>'}<button id="skip" ${queue.length?'':'disabled'}>Skip →</button></div>`
 $('skip').onclick=()=>{if(!locked){queue.push(current);next()}}
 if(mode===3)$('art').innerHTML=logo
 else draw()
 if(mode===2)return choices()
 let letters=0,hidden=mode===1
 $('reveal').onclick=()=>{
  if(locked)return
  hints++
  if(hidden){$('title').textContent=current[0];hidden=false;return}
  letters++
  let count=0
  $('hint').textContent=[...answer].map(c=>c===' '?'  ':++count<=letters?c:'_').join(' ')
  $('reveal').disabled=letters>=answer.replaceAll(' ','').length-1
 }
 const input=$('entry')
 input.focus({preventScroll:true})
 input.oninput=()=>{input.classList.remove('bad');$('status').textContent='';if(!locked&&matches(input.value,false))accept()}
 $('guess').onsubmit=e=>{
  e.preventDefault()
  if(locked||!clean(input.value))return
  if(matches(input.value,true))return accept()
  wrong++;input.classList.remove('bad');void input.offsetWidth;input.classList.add('bad');input.select();$('status').textContent='Try again'
 }
}
const clean=s=>s.toLowerCase().replace(/[^a-z]/g,'').replace(/^stpaul$/,'saintpaul')
function matches(value,submitted){
 const a=clean(value),b=clean(answer)
 if(a===b)return true
 if(!submitted&&a.length!==b.length)return false
 if(states.some(r=>clean(r[mode===3?0:2])===a))return false
 // Allow one insertion, deletion, substitution or adjacent swap.
 if(b.length<4||Math.abs(a.length-b.length)>1)return false
 let i=0
 while(i<Math.min(a.length,b.length)&&a[i]===b[i])i++
 if(a.length!==b.length)return a.slice(i+1)===b.slice(i)||a.slice(i)===b.slice(i+1)
 return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2))
}
function accept(){
 if(!tick())return
 correct.push(current);$('entry').classList.add('good');$('status').textContent='✓ '+answer;move(380)
}
function move(delay){
 locked=true;update()
 if(!queue.length){clearInterval(timer);if(mode!==2)return finish("Round complete");advance=setTimeout(()=>finish("Round complete"),delay);return}
 advance=setTimeout(next,delay)
}
function draw(){
 const map=mode===1
 $('art').innerHTML=`<svg class="${map?'map':''}" viewBox="-65 0 1040 620">${(map?states.filter(r=>r!==current):[]).concat([current]).map(r=>`<path class="state ${r===current?'hot':''}" d="${r[1]}"/>`).join('')}</svg>`
 const svg=$('art').firstChild
 if(!map){
  const {x,y,width,height}=svg.getBBox()
  svg.setAttribute('viewBox',[x-4,y-4,width+8,height+8].join(' '))
 }else zoom(svg)
}
function zoom(svg){
 svg.insertAdjacentHTML('afterend','<div class="tools"><button aria-label="Zoom out">−</button> <button>Reset</button> <button aria-label="Zoom in">+</button></div>')
 let x=0,y=0,k=1
 const points=new Map()
 function change(f,cx=svg.clientWidth/2,cy=svg.clientHeight/2,dx=0,dy=0){
  let scale=Math.max(1,Math.min(14,k*f)),ratio=scale/k
  x=Math.min(0,Math.max(svg.clientWidth*(1-scale),(x-cx)*ratio+cx+dx))
  y=Math.min(0,Math.max(svg.clientHeight*(1-scale),(y-cy)*ratio+cy+dy))
  k=scale
  svg.style.transformOrigin='0 0'
  svg.style.transform='translate('+x+'px,'+y+'px) scale('+k+')'
 }
 const box=document.createElement('div')
 box.style.overflow='hidden';svg.before(box);box.append(svg)
 ;[...box.nextSibling.children].forEach((b,i)=>b.onclick=()=>change([.6,0,1.7][i]))
 svg.onpointerdown=e=>{svg.setPointerCapture(e.pointerId);points.set(e.pointerId,e)}
 svg.onpointerup=svg.onpointercancel=e=>points.delete(e.pointerId)
 svg.onpointermove=e=>{
  const p=points.get(e.pointerId)
  if(!p)return
  const other=[...points.values()].find(q=>q!==p),r=box.getBoundingClientRect()
  if(other){
   const distance=q=>Math.hypot(q.clientX-other.clientX,q.clientY-other.clientY)
   change(distance(e)/Math.max(1,distance(p)),other.clientX-r.left,other.clientY-r.top)
  }else change(1,0,0,e.clientX-p.clientX,e.clientY-p.clientY)
  points.set(e.pointerId,e)
 }
}
function choices(){
 const center=p=>{const b=p.getBBox();return [b.x+b.width/2,b.y+b.height/2]}
 const path=$('art').querySelector('path'),[x,y]=center(path)
 const distance=r=>{path.setAttribute('d',r[1]);const [a,b]=center(path);return Math.hypot(a-x,b-y)}
 const near=shuffle(states.filter(r=>r!==current&&r[2]!==current[3]).map(r=>[distance(r),r[2]]).sort((a,b)=>a[0]-b[0]).slice(0,6))[0][1]
 path.setAttribute('d',current[1])
 const options=[answer,current[3],near]
 options.push(shuffle(states.map(r=>r[2])).find(c=>!options.includes(c)))
 for(const city of shuffle(options)){
  const button=document.createElement('button')
  button.textContent=city;$('choices').append(button)
  button.onclick=()=>{
   if(locked||!tick())return
   if(city===answer)correct.push(current)
   else{wrong++;button.classList.add('bad')}
   for(const el of $('choices').children)if(el.textContent===answer)el.classList.add('good')
   $('status').textContent=(city===answer?'Correct! ':'Correct answer • ')+answer
   move(1250)
  }
 }
}
function finish(title){
 if(!playing)return
 playing=false;clearInterval(timer);clearTimeout(advance);modal.close()
 const missed=states.filter(r=>!correct.includes(r)),n=correct.length
 const seconds=Math.floor(elapsed())
 app.innerHTML=`${logo}<h2>${title}</h2><small>${modes[mode][0]}</small><h1><em>${n}</em> / 50</h1>
 <p>${n===50?'Perfect score!':n>=40?'Almost a clean sweep!':n>=25?'Over halfway there!':'Keep practicing!'}</p>
 <div class="row"><div>${clock(limit?Math.min(seconds,limit):seconds)}<small>Time played</small></div><div>${n+wrong?Math.round(n*100/(n+wrong))+'%':'—'}<small>Accuracy</small></div><div>${hints}<small>Hints used</small></div></div>
 ${missed.length?'<details><summary>Missed capitals ('+missed.length+')</summary>'+rows(missed)+'</details>':''}
 <button class="primary" onclick="countdown()">Play Again</button><button class="plain" onclick="home()">Main Menu</button>`
}
home()
