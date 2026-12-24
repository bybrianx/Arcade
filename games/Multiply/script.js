const $ = id => document.getElementById(id);
const dialog = document.querySelector('dialog');
let single = false, seconds = 60, timer, deadline, problems, index, answer, correct, attempted;
let dark = false;
try { dark = localStorage.multiplyTheme === 'dark'; } catch {}
function theme() {
  document.documentElement.classList.toggle('dark', dark);
  $('theme').textContent = dark ? '☀' : '☾';
}
theme();
$('theme').onclick = () => {
  dark = !dark;
  theme();
  try { localStorage.multiplyTheme = dark ? 'dark' : 'light'; } catch {}
};
function choose(group, selected) {
  for (const button of group.children) button.setAttribute('aria-pressed', button === selected);
}
$('modes').onclick = e => {
  if (e.target.tagName !== 'BUTTON') return;
  choose($('modes'), e.target);
  single = e.target.textContent === 'Single';
};
const presets = [
  ['Mad Minute',60,30,'Race the clock.'],
  ['Mid-Size Sprint',150,50,'Keep a steady pace.'],
  ['Full Sheet',300,100,'The classic worksheet.'],
  ['Endless Rush',60,0,'Get as many right as you can.'],
  ['Custom',0,0,'Choose your time and question count.']
];
let mode = 0, limit, started, pool, batch, roundName, shareText, previous, config;
function time(n) {
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}
function setMode(i) {
  mode = i;
  choose($('cards'),$('cards').children[i]);
  $('custom').hidden = i!==4;
}
presets.forEach(([name,duration,total,description],i)=>{
  const card = document.createElement('button');
  card.innerHTML = '<strong>'+name+'</strong><span>'+(i===4?'':time(duration)+' · '+(total?total+' questions':'Unlimited'))+'</span><small>'+description+'</small>';
  card.onclick = () => setMode(i);
  $('cards').append(card);
});
setMode(0);
for (let i=1; i<=12; i++) {
  const button = document.createElement('button');
  button.textContent = i;
  button.setAttribute('aria-pressed',false);
  button.onclick = () => {
    button.setAttribute('aria-pressed',button.getAttribute('aria-pressed') !== 'true');
    $('start').disabled = !$('tables').querySelector('[aria-pressed=true]');
  };
  $('tables').append(button);
}
$('switcher').onclick = () => {
  const practice = $('practice').hidden;
  for (const button of $('tables').children) button.setAttribute('aria-pressed',false);
  $('start').disabled = practice;
  $('practice').hidden = !practice;
  $('cards').lastElementChild.hidden = practice;
  if (practice && mode===4) setMode(0);
  $('subtitle').textContent = practice ? 'Table practice' : 'Tables 1–12';
  $('switcher').textContent = practice ? 'Back to all tables' : 'Practice specific tables';
};
function show(id) {
  for (const section of document.querySelectorAll('section')) section.hidden = section.id !== id;
}
function start() {
  const practice = !$('practice').hidden;
  if (mode===4 && (!$('duration').reportValidity() || !$('quantity').reportValidity())) return;
  seconds = mode===4 ? $('duration').valueAsNumber : presets[mode][1];
  limit = mode===4 ? $('quantity').valueAsNumber : presets[mode][2];
  pool = [];
  const tables = [];
  for (const button of $('tables').children) {
    if (practice && button.getAttribute('aria-pressed') !== 'true') continue;
    tables.push(button.textContent);
    for (let n=1;n<=12;n++) pool.push([Number(button.textContent),n]);
  }
  if (!pool.length) return alert('Choose at least one table.');
  roundName = presets[mode][0];
  config = [roundName,seconds,limit,single,tables.join(',')].join('|');
  $('round').textContent = roundName;
  problems = [];
  batch = [];
  index = correct = attempted = 0;
  show('game');
  $('game').focus();
  buildSheet();
  started = Date.now();
  deadline = seconds ? started+seconds*1000 : 0;
  tick();
  timer = setInterval(tick,100);
}
let cells, drafts, visited;
function buildSheet() {
  const sheet = $('sheet');
  sheet.classList.toggle('single',single);
  sheet.replaceChildren();
  drafts = [];
  cells = [];
  visited = new Set();
  appendProblems(limit || 40);
  sheet.scrollTop = 0;
  selectProblem(0);
}
function appendProblems(count) {
  const sheet = $('sheet');
  for (let n=0;n<count;n++) {
    if (!batch.length) batch = pool.slice();
    const [a,b] = batch.splice(Math.floor(Math.random()*batch.length),1)[0];
    const i = problems.length;
    problems.push([a,b]);
    drafts.push('');
    const cell = document.createElement(single ? 'div' : 'button');
    cell.className = 'problem';
    cell.innerHTML = a+'<div><span>×</span>'+b+'</div><output></output>';
    cell.setAttribute('aria-label','Problem '+(i+1)+', '+a+' times '+b);
    if (!single) {
      cell.onclick = () => {
        if (!tick()) return;
        selectProblem(i);
      };
      sheet.append(cell);
    }
    cells.push(cell);
  }
}
function selectProblem(i) {
  const sheet = $('sheet');
  cells[index].classList.remove('active');
  index = i;
  answer = drafts[i];
  const cell = cells[i];
  if (single) sheet.replaceChildren(cell);
  cell.classList.add('active');
  $('count').textContent = (index+1)+' / '+(limit || '∞');
  revealActive();
}
function revealActive() {
  if (single || $('game').hidden) return;
  const sheet = $('sheet');
  const box = sheet.getBoundingClientRect();
  const cell = cells[index].getBoundingClientRect();
  if (cell.top < box.top || cell.bottom > box.bottom)
    sheet.scrollTop += cell.top - box.top - (box.height-cell.height)/2;
}
window.addEventListener('resize', () => requestAnimationFrame(revealActive));
function tick() {
  const left = Math.ceil((deadline-Date.now())/1000);
  if (deadline && left<=0) { end('Time’s up!'); return false; }

  $('clock').textContent = deadline ? time(left) : time(Math.floor((Date.now()-started)/1000));
  return true;
}
function enter(key) {
  if ($('game').hidden || dialog.open || !tick()) return;
  revealActive();
  const problem = problems[index];
  const [a,b] = problem;
  if (key !== 'Next') {
    if (problem[2]) {
      attempted--;
      if (Number(problem[2]) === a*b) correct--;
      problem[2] = '';
      visited.delete(index);
      if (key !== '⌫') answer = '';
    }
    answer = key === '⌫' ? answer.slice(0,-1) : answer+key;
    drafts[index] = answer;
    cells[index].querySelector('output').textContent = answer;
    if (answer.length < String(a*b).length) return;
  }
  if (answer && !problem[2]) {
    attempted++;
    if (Number(answer) === a*b) correct++;
    problem[2] = answer;
  }
  visited.add(index);
  if (!limit && (index >= problems.length-10 || visited.size===problems.length)) appendProblems(40);
  if (limit && attempted===limit) return end('complete');
  if (visited.size===limit) {
    visited = new Set(problems.flatMap((p,i)=>p[2]?[i]:[]));
  }
  let next = (index+1)%problems.length;
  while (visited.has(next)) next = (next+1)%problems.length;
  selectProblem(next);
}
for (const key of [...'123456789','⌫','0','Next']) {
  const button = document.createElement('button');
  button.textContent = key;
  if (key==='⌫') button.setAttribute('aria-label','Backspace');
  button.onclick = () => enter(key);
  $('pad').append(button);
}
document.addEventListener('keydown', e => {
  if ($('game').hidden || dialog.open || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key==='Backspace'?'⌫':e.key==='Enter'?'Next':e.key;
  if (key==='Next' && e.target.matches('button:focus-visible') && !e.target.closest('#sheet,#pad')) return;
  if (!/^(\d|⌫|Next)$/.test(key)) return;
  e.preventDefault();
  if (!e.repeat) enter(key);
});
function end(title) {
  clearInterval(timer);
  dialog.close();
  const elapsed = Math.max(0,Math.min(Date.now(),deadline||Infinity)-started);
  const remaining = Math.max(0,seconds-Math.floor(elapsed/1000));
  const complete = title==='complete';
  const stamp = time(Math.floor(elapsed/1000));
  const summary = complete ? 'Finished in '+stamp+'!' : title;
  const accuracy = attempted ? Math.round(correct*100/attempted)+'%' : '—';
  const rows = [
    ['Attempted',attempted+(limit?'/'+limit:'')],
    ['Correct',correct],['Incorrect',attempted-correct],['Accuracy',accuracy],
    seconds ? ['Time remaining',time(remaining)] : ['Time elapsed',stamp]
  ];
  document.querySelector('#results h2').textContent = roundName;
  $('summary').textContent = summary;
  $('grades').innerHTML = rows.map(([label,value])=>'<div>'+label+'<b>'+value+'</b></div>').join('');
  const result = {config,correct,ms:complete?elapsed:Infinity};
  let comparison = '';
  if (previous && previous.config===config) {
    const diff = correct-previous.correct;
    if (diff) comparison = Math.abs(diff)+(diff>0?' more':' fewer')+' correct than last round';
    else if (result.ms===previous.ms) comparison = 'Tied with last round';
    else comparison = result.ms<previous.ms?'Same score, faster finish':'Same score, previous finish wins';
  }
  $('comparison').textContent = comparison;
  previous = result;
  const details = (single?'Single':'Worksheet')+($('practice').hidden?'':' · Tables '+[...new Set(pool.map(p=>p[0]))].join(', '));
  shareText = ['✏️ Multiply — '+roundName,details+(mode===4?' · '+(seconds?time(seconds):'Untimed'):''),summary,...rows.map(([k,v])=>k+': '+v)].join('\n');
  $('copy').textContent = 'Copy results';
  $('manual').hidden = true;
  show('results');
  $('results').scrollTop = 0;
}
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(shareText);
    $('copy').textContent = 'Copied!';
  } catch {
    const field = $('manual');
    field.value = shareText;
    field.hidden = false;
    field.select();
    if (document.execCommand?.('copy')) {
      field.hidden = true;
      $('copy').textContent = 'Copied!';
    } else $('copy').textContent = 'Select and copy below';
  }
};
$('leave').onclick = () => dialog.showModal();
$('finish').onclick = () => { if (tick()) end('Round finished'); };
$('resume').onclick = () => dialog.close();
$('start').onclick = $('again').onclick = start;
$('change').onclick = () => {
  show('home');
  $('cards').children[mode].focus();
};
$('back').onclick = () => {
  if (!$('practice').hidden) $('switcher').click();
  setMode(0);
  show('home');
  $('home').scrollTop = 0;
};
