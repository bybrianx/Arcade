const $=id=>document.getElementById(id), app=$('app'), modal=$('popup')
const logo='<svg class="logo"><use href="#mark"/></svg>'
const icon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
const modes=['Multiple Choice','Type Answer'], regions=['Africa','Asia','Europe','North America','South America','Oceania']
const levels=['Easy','Medium','Hard','Expert'], counts=[10,25,50,100,'All']
const presets=['Quick Game','Standard','Extended','Marathon','Custom']
const durations=mode=>mode?[50,110,220,440]:[25,55,110,220], timers=['Countdown','Stopwatch','Countdown']
const hints=['Identify as many flags as possible before time runs out.','Finish the selected flags as quickly as possible. No time limit.','Complete the selected number of flags before time runs out.']
let config, round, code, seed, playing=false, locked=false, interval, delay, fuzzy
function home(){
 playing=false;clearInterval(interval);clearTimeout(delay);clearTimeout(fuzzy);modal.close()
 app.innerHTML=logo+'<h1>Flagged</h1>'+modes.map((m,i)=>`<button class="card" onclick="setup(${i})">${icon(i?'M2 5H22V19H2ZM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8':'M9 5h12M9 12h12M9 19h12M2 5l1 1 2-3M2 12l1 1 2-3M2 19l1 1 2-3')}<span>${m}<small>${i?'Name the country':'Pick one of four'}</small></span>›</button>`).join('')+'<button class="link home" onclick="join()">Enter code</button>'
}
const header=t=>`<div class="row"><h2>${t}</h2><button aria-label="Close" class="plain" onclick="modal.close()">✕</button></div>`
const pool=()=>flags.filter(f=>(config.extra||!f.extra)&&(config.area>>regions.indexOf(f.region)&1)&&(config.level>>f.level&1))
const pad=n=>String(n).padStart(2,'0')
const clock=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))
function preset(){return config.timer===2&&durations(config.mode)[config.count]===config.seconds?config.count:4}
// Six base-32 digits. Common clocks get more shuffle variants.
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const clocks=[10,15,20,25,30,35,40,45,50,55,60,75,90,100,110,120,135,150,165,180,200,210,220,240,270,300,330,360,420,440,480,600]
const combinations=63*15*2*3
const boundary=36000*4*combinations
const limit=boundary+(clocks.length*6+5)*220*combinations
function encode(){
 const c=config
 if(!c.area||!c.level||!c.seconds)return ''
 const filters=(((c.area-1)*15+c.level-1)*2+c.extra)*3+(c.mode?2:c.hard)
 const slot=c.timer===0?0:c.count+1
 const time=clocks.indexOf(c.seconds)
 let n
 if(c.timer===1||time>=0){
  const key=c.timer===1?clocks.length*6+c.count:time*6+slot
  n=boundary+(key*220+seed%220)*combinations+filters
 }else n=(((c.seconds-1)*6+slot)*4+seed%4)*combinations+filters
 let result=''
 for(let i=0;i<6;i++){result=alphabet[n%32]+result;n=Math.floor(n/32)}
 return result
}
function numberOf(str){return [...str].reduce((n,x)=>n*32+alphabet.indexOf(x),0)}
function decode(str){
 if(str.length!==6||[...str].some(x=>!alphabet.includes(x)))return false
 let n=numberOf(str)
 if(n>=limit)return false
 const common=n>=boundary
 if(common)n-=boundary
 function take(b){const v=n%b;n=Math.floor(n/b);return v}
 const t=take(3),extra=take(2),level=take(15)+1,area=take(63)+1
 seed=take(common?220:4)
 const watch=common&&n>=clocks.length*6
 const slot=watch?n-clocks.length*6+1:n%6
 const seconds=watch?60:common?clocks[Math.floor(n/6)]:Math.floor(n/6)+1
 config={mode:+(t===2),hard:+(t===1),extra,level,area,seconds,timer:watch?1:slot?2:0,count:slot?slot-1:4}
 return seconds>0&&seconds<6000&&encode()===str&&valid()
}
function valid(){return pool().length>0&&(config.timer===0||config.count===4||counts[config.count]<=pool().length)}
function share(){return `<div class="row code"><span>Game code</span><button id="copy" onclick="copyCode()">${code} ⧉</button></div><small id="note">Round ${round} · Friends can enter this code to play along.</small>`}
async function copyCode(){try{await navigator.clipboard.writeText(code);$('note').textContent='Copied · Round '+round}catch{$('note').textContent='Share '+code+' · Round '+round}}
function setup(mode){
 config={mode,hard:0,count:1,timer:2,seconds:durations(mode)[1],area:63,level:6,extra:0}
 seed=Math.floor(Math.random()*150000);round=1;settings();modal.showModal()
}
function group(key,labels,multi=false){
 return '<div class="'+(multi?'chips':'group')+'">'+labels.map((v,i)=>{
 let on=multi?(config[key]>>i&1):(key==='timer'?+(config.timer===1):config[key])===i
 return `<button aria-pressed="${!!on}" class="${on?'on':''}" onclick="change('${key}',${i},${multi})">${v}</button>`
 }).join('')+'</div>'
}
function change(k,i,multi){
 if(k==='timer')i=i===1?1:2
 if(k==='preset'){
  if(i===4){$('presetInfo').textContent='Choose your own settings.';return}
  Object.assign(config,{count:i,timer:2,seconds:durations(config.mode)[i]})
 }else config[k]=multi?config[k]^(1<<i):i
 if(config.timer!==1)config.timer=config.count===4?0:2
 if(!config.seconds&&config.timer===1)config.seconds=durations(config.mode)[1]
 settings()
}
function settings(){
 let open=$('advanced')?.open, c=config,p=preset(),pos=modal.scrollTop
 code=encode()
 modal.innerHTML=header(modes[c.mode])+`
 <label for="preset">Preset</label><select id="preset" onchange="change('preset',+this.value)">${presets.map((x,i)=>`<option value="${i}" ${i===p?'selected':''}>${x}${i===4?'':' · '+counts[i]+' flags · '+clock(durations(c.mode)[i])}</option>`).join('')}</select>
 <small id="presetInfo">${p===4?'Choose your own settings.':counts[p]+' flags · '+clock(durations(c.mode)[p])}</small>
 <div class="label">Timer</div>${group('timer',timers.slice(0,2))}<small>${hints[c.timer]}</small>
 <div class="label">Questions</div>${group('count',counts)}
 ${c.timer===1?'':`<label class="row limit">Time limit<input id="limit" inputmode="numeric" maxlength="5" aria-label="Time limit in minutes and seconds" placeholder="MM:SS" value="${c.seconds?clock(c.seconds):''}" onfocus="this.select()" onclick="this.select()" oninput="timeEdit()" onblur="if(config.seconds)this.value=clock(config.seconds)"></label>`}
 ${c.mode?'':`<div class="label">Answer choices</div>${group('hard',['Medium','Hard'])}<small>${c.hard?'Look for flags with similar colors and patterns.':'Most alternatives come from the same region.'}</small>`}
 <details id=advanced ${open?'open':''}><summary>Advanced settings ${c.level===6?'· Medium + Hard':''}</summary>
 <div class="label">Country difficulty</div>${group('level',levels,true)}
 <div class="label">Regions</div>${group('area',regions,true)}
 <div class="label">Territories &amp; additional flags</div>${group('extra',['Exclude','Include'])}
 <small>${pool().length} flags available · Select any combination above.</small></details>
 ${share()}<small class="error" id=error></small><button id=start class=primary onclick="start()">Start Game</button>`
 modal.scrollTop=pos;validate()
}
function validate(){
 let err=!valid()?'Only '+pool().length+' flags available. Choose All or broaden the filters.':!config.seconds?'Enter a time from 00:01 to 99:59.':''
 $('error').textContent=err;$('start').disabled=!!err;$('copy').disabled=!!err;$('copy').textContent=err?'—':(code=encode())+' ⧉'
}
function timeEdit(){
 const field=$('limit')
 const raw=field.value.trim()
 const digits=raw.replace(':','')
 const ok=/^(?:\d{1,4}|\d{1,2}:\d{2})$/.test(raw)
 const sec=Number(digits.slice(-2))
 config.seconds=ok&&sec<60?Number(digits.slice(0,-2))*60+sec:0
 if(ok&&digits.length===4&&!raw.includes(':'))field.value=digits.slice(0,-2)+':'+digits.slice(-2)
 $('preset').value=preset()
 $('presetInfo').textContent=preset()===4?'Choose your own settings.':counts[config.count]+' flags · '+clock(config.seconds)
 validate()
}
function join(){
 modal.innerHTML=header('Enter code')+`<form id=join><label>Game code<input required id=key maxlength=7 autocomplete=off placeholder="KFR82P" style="text-transform:uppercase"></label><label>Round<input id=number type=number min=1 max=999999 required value=1></label><small id=error class=error></small><button class=primary>Load round</button></form>`
 $('join').onsubmit=e=>{
 e.preventDefault();code=$('key').value.replace(/[-\s]/g,'').toUpperCase();round=+$('number').value
 if(!decode(code))return $('error').textContent='Check the game code and try again.'
 modal.innerHTML=header(modes[config.mode])+`<p>${timers[config.timer]} · ${config.timer?size()+' flags':'All flags'} ${config.timer===1?'':'· '+clock(config.seconds)}</p>${share()}<button class=primary onclick="start()">Start Game</button>`
 }
 modal.showModal();$('key').focus()
}
function size(){return config.timer===0||config.count===4?pool().length:counts[config.count]}
// Every player consumes the same sequence, independent of answers or speed.
function buildRound(){
 let state=(numberOf(code)+Math.imul(round,2654435761))>>>0
 function shuffle(list){
  for(let i=list.length-1;i>0;i--){
   state=(Math.imul(state,1664525)+1013904223)>>>0
   let j=Math.floor(state/4294967296*(i+1))
   ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
 }
 return shuffle(pool()).slice(0,size()).map(f=>{
  let others=flags.filter(x=>x!==f&&(config.extra||!x.extra)&&!['IDMC','MCID','TDRO','ROTD'].includes(f.id+x.id))
  let preferred=config.hard?similar[flags.indexOf(f)].map(i=>flags[i]).filter(x=>others.includes(x)).slice(0,5):others.filter(x=>x.region===f.region)
  let options=[...new Set([...shuffle(preferred),...shuffle(others)])].slice(0,3)
  return {f,choices:shuffle([f,...options])}
 })
}
const aliases={US:'USA|US|America',GB:'UK|Britain|Great Britain',AE:'UAE',CD:'DRC|Congo Kinshasa',CG:'Congo Brazzaville|Congo',CZ:'Czech Republic',TR:'Turkey',CI:'Cote d Ivoire',KR:'Republic of Korea|ROK',KP:'DPRK',RU:'Russian Federation',VA:'Vatican|Holy See',PS:'Palestine',NZ:'NZ',NL:'Holland',MM:'Burma',SZ:'Swaziland',MK:'Macedonia',BA:'Bosnia',CF:'CAR',TL:'East Timor',CV:'Cabo Verde',TW:'Taiwan',MO:'Macao',SH:'Saint Helena',CC:'Cocos Islands',VI:'US Virgin Islands',TT:'Trinidad',PG:'PNG',KZ:'Kazakstan',CO:'Columbia'}
function clean(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^the\s+/,'').replace(/^st\.?\s+/,'saint').replace(/&/g,'and').replace(/[^a-z]/g,'')}
for(let f of flags)f.names=[f.name,f.official,...(aliases[f.id]||'').split('|')].map(clean).filter(Boolean)
const known=new Set(flags.flatMap(f=>f.names))
function distance(a,b){
 let d=Array.from({length:a.length+1},(_,i)=>[i])
 d[0]=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
  d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]?1:0))
  if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)
 }
 return d[a.length][b.length]
}
function closeEnough(a,f){
 if(a.length<4||known.has(a))return false
 return f.names.some(b=>b.length>=5&&Math.abs(a.length-b.length)<=2&&distance(a,b)<=(b.length>=8?2:1))
}
let deck,index,elapsed,began
function start(){
 modal.close();playing=true;deck=buildRound();index=0;elapsed=0
 app.innerHTML=`<div class=hud><div class=row><button class=plain aria-label="Exit game" onclick="leave()">✕</button><span id=clock></span><span id=progress></span></div><div class=bar><div id=fill></div></div></div><div id=picture></div>
 ${config.mode?'<input id=answer autocomplete=off autocapitalize=off spellcheck=false autocorrect=off aria-label="Country name" placeholder="Country name" maxlength=85><div id=feedback></div><button class=link id=skip onclick="submitAnswer(null)">Skip →</button>':'<div class=answers id=choices></div>'}`
 if(config.mode){
  $('answer').oninput=()=>typed(false)
  $('answer').onkeydown=e=>{if(e.key==='Enter')typed(true)}
 }
 interval=setInterval(tick,50);showFlag()
}
function showFlag(){
 if(index===deck.length)return finish()
 let q=deck[index]
 $('progress').textContent=config.timer? (index+1)+' / '+deck.length:deck.filter(x=>x.result==='Correct').length+' correct'
 $('fill').style.width=(index+1)*100/deck.length+'%'
 $('picture').innerHTML='<img class=flag alt="Flag to identify" src="'+q.f.src+'">'
 if(config.mode){
  $('answer').value='';$('answer').className='';$('answer').readOnly=false;$('feedback').textContent='';$('answer').focus()
 }else{
  $('choices').innerHTML=q.choices.map((x,i)=>`<button onclick="submitAnswer(${i})">${x.name}</button>`).join('')
 }
 locked=false;began=performance.now();tick()
}
function tick(){
 if(!playing||locked)return
 let t=elapsed+performance.now()-began
 if(config.timer!==1&&t>=config.seconds*1000){elapsed=config.seconds*1000;finish();return}
 $('clock').textContent=clock(config.timer===1?t/1000:Math.ceil(config.seconds-t/1000))
}
function typed(enter){
 if(locked||!playing)return
 clearTimeout(fuzzy)
 let a=clean($('answer').value),f=deck[index].f
 if(f.names.includes(a))return submitAnswer(true)
 if(closeEnough(a,f)){
  if(enter)return submitAnswer(true)
  fuzzy=setTimeout(()=>submitAnswer(true),350)
 }else if(enter){
  $('answer').className='';void $('answer').offsetWidth;$('answer').className='shake'
 }
}
function submitAnswer(choice){
 if(!playing||locked||modal.open)return
 tick();if(!playing)return
 clearTimeout(fuzzy);locked=true;elapsed+=performance.now()-began
 let q=deck[index],ok=config.mode?choice===true:q.choices[choice]===q.f
 q.result=ok?'Correct':'Incorrect'
 if(config.mode){
  $('answer').readOnly=true;$('answer').value=q.f.name;$('answer').className=ok?'good':'bad'
  $('feedback').textContent=ok?'✓ Correct':'Skipped'
 }else{
  q.choices.forEach((x,i)=>{let btn=$('choices').children[i];btn.disabled=true;btn.className=x===q.f?'good':i===choice?'bad':''})
 }
 delay=setTimeout(()=>{index++;showFlag()},config.mode?(ok?300:850):500)
}
function leave(){
 if(locked)return
 modal.innerHTML=header('Leave round?')+'<p>The timer keeps running.</p><button class=primary onclick="modal.close()">Keep playing</button><button class=link onclick="home()">Main Menu</button>'
 modal.showModal()
}
function finish(){
 playing=false;clearInterval(interval);clearTimeout(fuzzy);modal.close()
 let list=config.timer?deck:deck.slice(0,Math.min(deck.length,index+1))
 let correct=list.filter(q=>q.result==='Correct').length
 app.innerHTML=logo+`<h2>Round complete</h2><h1 style="margin:10px 0">${correct} / ${list.length}</h1>
 <p>${Math.round(correct*100/list.length)}% accuracy　·　${clock(elapsed/1000)}.${Math.floor(elapsed/100)%10} elapsed</p>
 ${['Correct','Incorrect','Unanswered'].map(label=>{
 let group=list.filter(q=>(q.result||'Unanswered')===label)
 return `<details><summary>${label}<span style="margin-left:auto">${group.length}</span></summary>${group.map(q=>'<div class=review><img alt="" src="'+q.f.src+'">'+q.f.name+'</div>').join('')||'<small>None</small>'}</details>`
 }).join('')}
 ${share()}<button class=primary onclick="round++;start()">Play Again</button><button class="link home" onclick="home()">Main Menu</button>`
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&playing&&!modal.open){e.preventDefault();leave()}
 if(e.code==='Space'&&modal.open&&$('start')&&!['INPUT','SELECT','BUTTON'].includes(e.target.tagName)){e.preventDefault();$('start').click()}
})
home()
