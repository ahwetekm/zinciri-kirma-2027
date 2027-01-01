'use strict';

const $ = id => document.getElementById(id);
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const dayNames = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const msPerDay = 86400000;
const turkey = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
});

// Serial numbers represent civil dates in Istanbul, independent of the device zone.
function localTime(now = new Date()) {
  const parts = {};
  for (const {type, value} of turkey.formatToParts(now)) parts[type] = Number(value);
  const {year, month, day, hour, minute, second} = parts;
  return {day: Date.UTC(year, month - 1, day) / msPerDay,
    left: 86400 - (hour * 3600 + minute * 60 + second)};
}

const asDate = n => new Date(n * msPerDay);
const monday = n => n - ((n + 3) % 7);
// Split weeks at New Year so every January and December day belongs to its calendar year.
const jan1 = y => Date.UTC(y,0,1)/msPerDay;
const startDay = jan1(2027);
const yearOf = n => asDate(n).getUTCFullYear();
const weekStart = n => Math.max(monday(n),jan1(yearOf(n)));
const weekEnd = n => Math.min(monday(n)+6,jan1(yearOf(n)+1)-1);
const weekNo = n => 1 + (monday(n)-monday(jan1(yearOf(n))))/7;
const currentWeek = () => weekStart(Math.max(startDay,today));
const longDate = n => format(n,{dateStyle:'long'})+', '+format(n,{weekday:'long'});
const format = (n, options) => asDate(n).toLocaleDateString('tr-TR', {timeZone:'UTC', ...options});
const shortDate = n => format(n, {day:'numeric', month:'short'});
const range = m => shortDate(m) + (m===weekEnd(m) ? '' : ' – ' + shortDate(weekEnd(m)));
const weekTotal = m => dayNames.filter((_,i) => status(monday(m)+i,yearOf(m))==='done').length;
const pad = n => String(n).padStart(2, '0');
const list = (count, fn) => Array.from({length:count}, (_, i) => fn(i)).join('');

const storeKey = 'zinciri-kirma.v2';
let today = localTime().day;
let selected = currentWeek();
let year = yearOf(currentWeek());
let overview = false;
let volatile = false;
function fresh(old={}) {
  const item={id:'first',start:startDay,goal:old.goal||'Her gün 20 sayfa oku',days:old.days||{},type:'weekly'};
  return {theme:old.theme||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'), reduced:!!old.reduced, active:item.id, items:[item]};
}
function read(){
  try {
    const stored=JSON.parse(localStorage.getItem(storeKey));
    if(Array.isArray(stored?.items)) return stored;
    return fresh(JSON.parse(localStorage.getItem('zinciri-kirma.v1'))||{});
  } catch {
    volatile=true;
    $('warning').hidden=false;
    return null;
  }
}
let data=read()||fresh();
const activeItem=()=>data.items.find(item=>item.id===data.active)||data.items[0]||null;
let state=activeItem();
function refresh(id=state?.id){
  if(!volatile) data=read()||data;
  data.active=id;
  state=activeItem();
}
function save(){
  try {
    data.active=state?.id??null;
    if(!volatile) {
      localStorage.setItem(storeKey,JSON.stringify(data));
      document.dispatchEvent(new Event('chain-change'));
    }
  } catch {
    volatile=true;
    $('warning').hidden=false;
  }
}
save();
const threshold=item=>item.type==='daily'?7:4;
const typeName=item=>item.type==='daily'?'Günlük':'Haftalık';
function progress(item,day){
  const first=monday(day);
  let count=0;
  for(let n=first;n<=Math.min(first+6,today);n++)
    if(n>=item.start && item.days[n]) count++;
  return count;
}

function toggleTools(open) {
  $('more').setAttribute('aria-expanded',String(open));
}
$('more').onclick=()=>toggleTools($('more').getAttribute('aria-expanded')!=='true');
document.addEventListener('click',e=>{
  if(!e.target.closest('#more')) toggleTools(false);
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && $('more').getAttribute('aria-expanded')==='true'){
    toggleTools(false);
    $('more').focus();
  }
});
document.addEventListener('focusin',e=>{
  if(!e.target.closest('#more,#tools')) toggleTools(false);
});
function setTheme() {
  const theme=findTheme(data.theme);
  const dark=theme[2]==='Gece';
  paintTheme(document.documentElement,theme);
  $('themeName').textContent=theme[1];
  for(const b of $('gallery').children) b.setAttribute('aria-pressed',String(b.dataset.theme===theme[0]));
  $('themeMessage').textContent=data.themePending?'Tema bu cihazda kaydedildi.':'30 tema · Seçimin otomatik kaydedilir.';
  document.documentElement.classList.toggle('dark',dark);
  document.querySelector('meta[name="theme-color"]').content=getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
  $('theme').innerHTML=icon(dark?'sun':'moon');
  $('theme').title=dark?'Açık temaya geç':'Koyu temaya geç';
  $('theme').setAttribute('aria-label',$('theme').title);
}
$('theme').onclick=()=>{
  chooseTheme(document.documentElement.classList.contains('dark')?'light':'dark');
};

function status(n, y=yearOf(n)) {
  if (n<state.start || n>today || yearOf(n)!==y) return 'idle';
  if (state.days[n]) return 'done';
  if (n === today) return 'now';
  return n >= state.start && n < today ? 'miss' : 'idle';
}
const labels = {idle:'Boş', now:'Bugün', done:'Yapıldı', miss:'Kaçırıldı'};
function streak(item=state) {
  let n = item.days[today] ? today : today - 1;
  let count = 0;
  while (n>=item.start && item.days[n--]) count++;
  return count;
}

const point = (angle, r) => [Math.sin(angle*Math.PI/180)*r, -Math.cos(angle*Math.PI/180)*r];
const xy = (a, r) => point(a, r).map(v => v.toFixed(2)).join(' ');
const line = (a, b, stroke, width, more='') =>
  '<path d="M'+a+'L'+b+'" stroke="'+stroke+'" stroke-width="'+width+'" '+more+'/>';
function circle(r, fill, extra='') {
  return '<circle r="'+r+'" fill="'+fill+'" '+extra+'/>';
}
function text(x, y, value, size, color, weight=650, attr='') {
  return '<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="middle" '+attr+'>'+value+'</text>';
}
function svg(box, html) {
  return '<svg viewBox="'+box+'" xmlns="http://www.w3.org/2000/svg">'+html+'</svg>';
}

// Four clockwise arcs for Monday–Thursday, then three rays from left to right.
function segments(m, r, w, palette, raysAt = r * 1.28, example = -1, rotation = 0) {
  return list(7, i => {
    const key = example < 0 ? status(monday(m)+i,yearOf(m)) : i < example ? 'done' : 'idle';
    const color = palette[key];
    const tip = key === 'now' ? w * 1.12 : w;
    const slices=state?.type==='daily' && example<0 ? 7 : 4;
    if (i < slices) {
      const step=360/slices;
      const gap = (w/r)*30 + (r>100 ? 1.8 : 3.4);
      const arc = 'M'+xy(i*step+gap,r)+'A'+r+' '+r+' 0 0 1 '+xy((i+1)*step-gap,r);
      return '<path d="'+arc+'" stroke="'+color+'" stroke-width="'+tip+'"/>';
    }
    const a = (i-5)*32 + rotation;
    return line(xy(a,raysAt),xy(a,raysAt+r*.14),color,tip*.82);
  });
}
const small = {idle:'var(--unfilled)', now:'#ffaf65', done:'var(--orange)', miss:'#dc4e48'};
const large = {...small, idle:'var(--arc)', now:'var(--glint)', done:'url(#ember)'};

function drawDial() {
  const current = selected === currentWeek();
  const defs = '<defs><linearGradient id="ember" gradientUnits="userSpaceOnUse" x1="-140" y1="-140" x2="110" y2="120"><stop stop-color="var(--glint)"/><stop offset=".52" stop-color="var(--orange)"/><stop offset="1" stop-color="var(--ember)"/></linearGradient></defs>';
  const ticks = list(60, i => line(xy(i*6,154),xy(i*6,i%5 ? 157:161),i%5 ? '#565762':'#a6a6b1',i%5 ? 1:1.7));
  const progress = circle(119,'none','stroke="#363746" stroke-width="6"')+
    circle(119,'none','id="progress" transform="rotate(-90)" stroke="url(#ember)" stroke-width="6" pathLength="86400"')+
    circle(5.5,'var(--glint)','id="hand" cy="-119" stroke="#271f20" stroke-width="2"');
  $('ring').innerHTML = defs + circle(147,'var(--night)') + ticks +
    '<g id="weekArcs">'+segments(selected,138,15,large,170)+'</g>' + (current ? progress : '');
  const waiting=current && today<startDay;
  $('leadDays').hidden=!waiting;
  $('face').classList.toggle('summary',!current);
  if (current) {
    $('eyebrow').textContent = waiting ? 'BAŞLANGICA' : 'GÜNÜN BİTİMİNE';
    $('zone').innerHTML = icon('clock')+'Türkiye saati'+(waiting?'':' · '+weekNo(selected)+'. hafta');
    updateClock(localTime().left);
  } else {
    const total = weekTotal(selected);
    $('eyebrow').textContent = weekNo(selected)+'. HAFTA';
    $('digits').textContent = total+' / '+(weekEnd(selected)-selected+1)+' gün';
    $('zone').textContent = range(selected);
  }
}

function updateClock(left) {
  if(document.body.classList.contains('dual')){
    if(!$('sharedDays').open) return;
    const seconds=Math.max(0,startDay-today-1)*86400+left;
    const time=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(pad).join(':');
    $('duoTime').textContent=(today<startDay?'Başlangıca ':'Günün bitimine ')+time;
    return;
  }
  if (!$('progress')) return;
  const elapsed = 86400-left;
  if (today<startDay) {
    const seconds=(startDay-today-1)*86400+left;
    $('leadDays').hidden=seconds<86400;
    $('leadDays').textContent=Math.floor(seconds/86400)+' gün';
    left=seconds%86400;
  }
  $('digits').innerHTML = [Math.floor(left/3600), Math.floor(left/60)%60, left%60]
    .map(n=>[...pad(n)].map(d=>'<span>'+d+'</span>').join('')).join('<i>:</i>');
  $('progress').setAttribute('stroke-dasharray',elapsed+' 86400');
  $('hand').setAttribute('transform','rotate('+(elapsed/240)+')');
}

function weekLabel(count,target){
  return Math.min(count,target)+'/'+target+(count>target?' (+'+(count-target)+')':'');
}
function drawWeekDetails() {
  const days=Object.keys(state.days).map(Number)
    .filter(n=>state.days[n] && n>=state.start && n<=today).sort((a,b)=>a-b);
  let best=0,run=0;
  days.forEach((day,i)=>{
    run=day===days[i-1]+1?run+1:1;
    best=Math.max(run,best);
  });
  $('runBest').textContent=best+' gün';
  $('runNow').textContent=streak()+' gün';
  $('runAll').textContent=days.length+' gün';
  $('weekRange').textContent=range(selected);
  $('weekScore').textContent=weekLabel(progress(state,selected),threshold(state))+' gün';
  $('weekBack').disabled=selected<=startDay;
  $('weekNext').disabled=weekEnd(selected)>=jan1(10000)-1;
}
$('weekBack').onclick=()=>openWeek(weekStart(selected-1));
$('weekNext').onclick=()=>openWeek(weekEnd(selected)+1);

function drawWeek() {
  const current = selected === currentWeek();
  const waiting=current && today<startDay;
  $('date').textContent = current ? longDate(today) : range(selected)+' '+yearOf(selected);
  $('week').classList.toggle('remaining',current);
  if (current) {
    const n=Math.max(startDay,today), y=yearOf(n);
    const remaining=jan1(y+1)-n, total=jan1(y+1)-jan1(y);
    $('week').innerHTML='<strong>'+remaining+'/'+total+'</strong> gün kaldı';
    $('week').title=y+' yılı, bugün dahil';
    if (waiting) $('week').prepend('2027’de ');
  } else {
    $('week').textContent=weekNo(selected)+'. hafta';
    $('week').title='';
  }
  $('days').innerHTML = list(7,i => {
    const n=monday(selected)+i, key=status(n,yearOf(selected));
    const outside=n<selected || n>weekEnd(selected) || n<state.start;
    const focus=!outside && n===Math.max(today,startDay);
    const content = key==='done' ? icon('check') : key==='miss' ? icon('close') : asDate(n).getUTCDate();
    return '<div class="day '+key+(focus?' today':'')+(outside?' outside':'')+'" title="'+shortDate(n)+' · '+labels[key]+'"><span>'+dayNames[i]+'</span><strong>'+content+'</strong><span class="sr">'+labels[key]+'</span></div>';
  });
  $('launch').hidden=!waiting;
  $('action').hidden=waiting;
  $('action').disabled=waiting;
  const done = !waiting && Boolean(state.days[today]);
  $('action').classList.toggle('marked',current && done);
  $('action').innerHTML = !current ? icon('calendar')+(today<startDay?'Başlangıca dön':'Bugüne dön') :
    done ? icon('check')+'Yapıldı <small>Geri al</small>' : icon('check')+'Yapıldı';
  drawDial();
  drawWeekDetails();
}

// Reference outline, with a single shared week at the crossing.
// Sample each lobe separately so neither a 52- nor a 53-week year overlaps.
function loopPoints(count) {
  const outline = [[0,0],[58,-57],[110,-110],[161,-162],[213,-214],
    [272,-258],[339,-286],[411,-298],[484,-291],[554,-267],[615,-226],
    [664,-172],[698,-108],[717,-36],[717,37],[698,108],[664,173],
    [615,226],[554,267],[484,291],[411,298],[339,286],[272,258],
    [213,213],[161,161],[110,110],[58,57],[0,0]];
  const lengths=[0];
  for(let i=1; i<outline.length; i++) {
    const [x,y]=outline[i], [a,b]=outline[i-1];
    lengths.push(lengths[i-1]+Math.hypot(x-a,y-b));
  }
  function lobe(side, size) {
    return Array.from({length:size},(_,i)=>{
      const d=lengths.at(-1)*(i+1)/(size+1);
      const j=lengths.findIndex(v => v>=d);
      const t=(d-lengths[j-1])/(lengths[j]-lengths[j-1]);
      const [a,b]=outline[j-1], [x,y]=outline[j];
      return [side*(a+(x-a)*t), b+(y-b)*t];
    });
  }
  return [[0,0], ...lobe(-1,26), ...lobe(1,count-27)];
}

const portrait = matchMedia('(max-width:760px) and (orientation:portrait)');
function drawYear() {
  const start = jan1(year), end = jan1(year+1);
  const count = weekNo(end-1);
  const points = loopPoints(count);
  const vertical = portrait.matches;
  const pos = ([x,y]) => vertical ? [-y,x] : [x,y];
  $('year').textContent = year;
  $('prior').disabled = year <= 2027;
  $('after').disabled = year >= 9998;
  let best=0, run=0, total=0;
  for(let d=start;d<end;d++) {
    run = d>=state.start && d<=today && state.days[d] ? run+1 : 0;
    best = Math.max(best,run);
    if(run) total++;
  }
  let art='<defs><pattern id="hatch" width="7" height="7" patternTransform="rotate(38)" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#ffcf94"/><path d="M0 0V7" stroke="#f69b4f" stroke-width="3"/></pattern></defs>';
  art+='<path d="M'+points.map(p=>pos(p).join(' ')).join('L')+'Z" stroke="var(--wire)" stroke-width="4"/>';
  for (const side of [-1,1]) {
    const [x,y] = pos([side*420,0]);
    art += text(x,y+4,side<0?total:best,82,'var(--ink)',760)+
      text(x,y+54,side<0?'Tamamlanan gün':'En uzun seri (gün)',vertical?35:26,'var(--muted)',550);
  }
  art += list(count,i => {
    const m=Math.max(start,monday(start)+i*7);
    const [x,y]=pos(points[i]);
    const active=m===currentWeek();
    const complete=weekTotal(m);
    const met=progress(state,m)>=threshold(state) && complete>0;
    const title=(i+1)+'. hafta, '+range(m)+', '+complete+' gün tamamlandı';
    const [u,v]=points[i];
    const angle=(vertical?90:0) + (i===0 ? 0 :
      Math.atan2(v,u-Math.sign(u)*420)*180/Math.PI+90);
    return '<g role="button" tabindex="0" data-week="'+m+'" aria-label="'+title+'" transform="translate('+x+' '+y+')"><title>'+title+'</title>'+
      circle(31,active?'var(--soft)':'var(--paper)','class="hit"')+
      (active ? circle(35,'none','stroke="#f36a21" stroke-width="3"'):'')+
      (met ? circle(21,'url(#hatch)') : '')+
      segments(m,26,5,small,38,-1,angle)+
      text(0,8,i+1,24,met?'#71320b':active?'var(--accent)':'var(--number)',730)+'</g>';
  });
  $('map').innerHTML = svg(vertical?'-375 -790 750 1580':'-790 -375 1580 750',art);
}

function render() {
  setTheme();
  document.body.classList.toggle('noRings',!state);
  $('emptyHome').hidden=!!state;
  $('editSettings').hidden=$('tabYear').disabled=!state;
  if(!state){
    overview=false;
    document.body.classList.remove('dual','overview','waiting');
    $('duo').hidden=$('homeMode').hidden=true;
    $('tabYear').removeAttribute('aria-current');
    $('tabToday').setAttribute('aria-current','page');
    if($('collection').open) renderList();
    if($('archive').open) $('archive').close();
    if($('partnerGoals').open) $('partnerGoals').close();
    return;
  }
  document.body.classList.toggle('waiting',!overview && today<startDay && selected===currentWeek());
  $('launch').hidden=true;
  $('legend').querySelector('.now').textContent=today<startDay?'Başlangıç':'Bugün';
  document.body.classList.toggle('reduced',data.reduced);
  document.body.classList.toggle('overview',overview);
  $('tabToday').removeAttribute('aria-current');
  $('tabYear').removeAttribute('aria-current');
  $(overview?'tabYear':'tabToday').setAttribute('aria-current','page');
  $('goal').textContent = state.goal;
  $('goal').classList.toggle('long',state.goal.length>26);
  const count=progress(state,selected), needed=threshold(state);
  $('target').textContent=typeName(state)+' · '+Math.min(count,needed)+'/'+needed+' gün'+(count>=needed?' ✓':'');
  if ($('collection').open) renderList();
  $('streak').textContent = streak()+' gün';
  $('when').hidden = $('days').hidden = overview;
  $('legend').hidden = $('yearNav').hidden = !overview;
  $('near').inert = overview;
  $('far').inert = !overview;
  $('zoom').innerHTML = overview ? icon('contract')+(today<startDay?'Başlangıca dön':'Bu haftaya dön') : icon('expand')+'Tüm zinciri gör';
  document.dispatchEvent(new Event('chain-render'));
  if(document.body.classList.contains('dual')){
    updateClock(localTime().left);
    return;
  }
  if (overview) drawYear();
  else drawWeek();
  renderNote();
}
// Keep the selected week under the camera while changing scale.
const reducedMotion = () => data.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches;
function switchView(out) {
  if(document.body.classList.contains('dual') || (overview && document.body.dataset.mode==='duo')){
    overview=out;
    render();
    return;
  }
  const near=$('near'), far=$('far');
  const intro=document.querySelector('.intro');
  for (const el of [near,far,intro,$('controls')]) el.getAnimations().forEach(a=>a.cancel());
  const center=el=>{
    const b=el.getBoundingClientRect();
    return {x:b.left+b.width/2,y:b.top+b.height/2,width:b.width};
  };
  const initial=center($('scene')), headingY=center(intro).y;
  overview=out;
  render();
  if (reducedMotion()) return;
  const final=center($('scene'));
  const hit=$('map').querySelector('[data-week="'+selected+'"] .hit');
  const node=center(hit||far);
  const dx=node.x-final.x, dy=node.y-final.y;
  const ratio=hit ? Math.min(.3,node.width/center($('dial')).width) : .15;
  const scale=1/ratio;
  const shift=initial.y-final.y;
  const frame=(x,y,z,opacity,offset)=>({transform:'translate('+x+'px,'+y+'px) scale('+z+')',opacity,offset});
  const opts={duration:800, easing:'cubic-bezier(.45,0,.15,1)', direction:out?'normal':'reverse'};
  const from=out?shift:0, to=out?0:shift;
  near.animate([frame(0,from,1,1,0),{opacity:1,offset:.27},
    {opacity:0,offset:.75},frame(dx,dy+to,ratio,0,1)],opts);
  far.animate([frame(-dx*scale,from-dy*scale,scale,0,0),{opacity:0,offset:.22},
    {opacity:1,offset:.77},frame(0,to,1,1,1)],opts);
  intro.animate([{transform:'translateY('+(headingY-center(intro).y)+'px)'},{transform:'none'}],{duration:500,easing:'ease-out'});
  $('controls').animate([{opacity:0},{opacity:0,offset:.4},{opacity:1}],{duration:650});
}
function openWeek(m) {
  selected=m;
  document.querySelector('main').scrollTop=0;
  if (overview) return switchView(false);
  render();
}
$('home').onclick = e => {e.preventDefault();openWeek(currentWeek())};
$('zoom').onclick = () => {
  if (!state || overview) return openWeek(currentWeek());
  year=yearOf(selected);
  switchView(true);
};
$('prior').onclick = () => {year--;drawYear()};
$('after').onclick = () => {year++;drawYear()};
portrait.onchange = () => {if (overview) drawYear()};
$('scene').onclick = e => {
  const target=e.target.closest('[data-week]');
  if (!target) return;
  openWeek(Number(target.dataset.week));
  const focus=document.body.classList.contains('dual')?'myPick':$('action').hidden?'edit':'action';
  $(focus).focus({preventScroll:true});
};
$('map').onkeydown = e => {
  if (e.key==='Enter'||e.key===' ') {
    e.preventDefault();
    e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  }
};
// Only a local check-in should celebrate. Undo cancels any unfinished motion.
let checkInEffects=[];
function animateCheckIn(done){
  for(const effect of checkInEffects) effect.cancel();
  checkInEffects=[];
  if(!done || reducedMotion()) return;
  function play(el,frames,duration,delay=0){
    if(!el?.animate) return;
    checkInEffects.push(el.animate(frames,{duration,delay,fill:'backwards',easing:'ease-out'}));
  }
  const dual=document.body.classList.contains('dual');
  const orbit=$('twins').querySelector('.orbitBody');
  const paths=dual
    ? (progress(state,today)<=threshold(state)?orbit.querySelectorAll('.latestArc path'):[])
    : [$('weekArcs').children[today-monday(today)]];
  for(const path of paths){
    const length=Math.ceil(path.getTotalLength())+'px';
    play(path,[{strokeDasharray:length,strokeDashoffset:length},
               {strokeDasharray:length,strokeDashoffset:'0px'}],620);
  }
  play(dual?orbit:$('ring'),[
    {transform:'scale(1)'},{transform:'scale(1.055)',offset:.65},{transform:'scale(1)'}
  ],800);
  const rise=[{opacity:0,transform:'translateY(7px) scale(.87)'},
    {opacity:1,transform:'translateY(-2px) scale(1.1)'},{transform:'none'}];
  if(dual) play($('myPoints'),rise,510);
  play(dual?$('myStats'):$('runNow'),rise,520,110);
  const badge=$('streak').parentElement;
  play(badge,[{transform:'none'},{transform:'scale(1.14)',boxShadow:'0 0 0 7px var(--soft)'},
    {transform:'none'}],740,120);
  play(badge.querySelector('svg'),[{transform:'none'},{transform:'rotate(-14deg) scale(1.55)'},
    {transform:'rotate(9deg) scale(1.22)'},{transform:'none'}],720,100);
  play($('streak'),rise,480,140);
}
$('action').onclick = $('myDone').onclick = () => {
  const {day} = localTime();
  if (today !== day || selected !== currentWeek()) {
    today = day;
    return openWeek(currentWeek());
  }
  const target=state?.id;
  refresh();
  if (!state || state.id!==target || day<state.start) return render();
  if (state.days[today]) delete state.days[today];
  else state.days[today]=true;
  save();
  render();
  $('notice').textContent=state.days[today]?'Bugün tamamlandı.':'Bugünkü kayıt geri alındı.';
  animateCheckIn(!!state.days[today]);
};
$('help').onclick = () => {
  $('example').innerHTML=svg('0 0 360 78', list(5,i =>
    '<g transform="translate('+(36+i*72)+' 43)">'+segments(0,22,4,small,28,[1,2,3,4,7][i])+'</g>'));
  $('guide').showModal();
};
function renderList(){
  const day=Math.max(startDay,today);
  $('periodNow').textContent='Haftalık ilerleme · '+shortDate(monday(day))+' – '+shortDate(monday(day)+6);
  $('ringList').replaceChildren();
  for(const item of data.items){
    const count=progress(item,day), goal=threshold(item);
    const total=Object.keys(item.days).filter(d=>+d>=Math.max(item.start,jan1(yearOf(day))) && +d<=today && item.days[d]).length;
    const row=document.createElement('button');
    row.className='ringRow';
    row.setAttribute('aria-pressed',String(item.id===state?.id));
    row.innerHTML='<span class="rowHead"><strong></strong><b></b></span><span class="rowProgress"></span><span class="rowStats"></span>';
    row.querySelector('strong').textContent=item.goal;
    row.querySelector('b').textContent=typeName(item)+' · '+Math.min(count,goal)+'/'+goal+(count>=goal?' ✓':'');
    row.querySelector('.rowProgress').innerHTML=list(goal,i=>'<i class="'+(i<count?'filled':'')+'"></i>');
    row.querySelector('.rowStats').textContent='Bu hafta '+count+' gün · Bu yıl '+total+' gün · Seri '+streak(item)+' gün';
    row.onclick=()=>{
      refresh(item.id);
      save();
      $('collection').close();
      openWeek(currentWeek());
    };
    const remove=document.createElement('button');
    remove.className='removeRing';
    remove.setAttribute('aria-label',item.goal+' zincirini sil');
    remove.title='Zinciri sil';
    remove.innerHTML=icon('trash');
    remove.onclick=()=>{
      if(!confirm('“'+item.goal+'” zinciri ve tüm ilerlemesi silinsin mi? Eşitlenen cihazlardan da kaldırılır. Bu işlem geri alınamaz.')) return;
      refresh();
      data.items=data.items.filter(r=>r.id!==item.id);
      data.deleted=[...new Set([...(data.deleted||[]),item.id])];
      state=activeItem();
      save();
      $('collection').close();
      openWeek(currentWeek());
      $('notice').textContent='Zincir silindi.';
    };
    const group=document.createElement('div');
    group.className='ringEntry';
    group.append(row,remove);
    $('ringList').append(group);
  }
}
$('rings').onclick=()=>{
  renderList();
  $('collection').showModal();
  $('collection').scrollTop=0;
};
let editingId=null;
function openEditor(create){
  editingId=create?null:state.id;
  $('prefTitle').textContent=create?'Yeni halka':'Halka ayarları';
  $('name').value=create?'':state.goal;
  $('form').elements.type.value=create?'weekly':state.type;
  $('typeInfo').textContent=create?'Takip en erken 1 Ocak 2027’de başlar. Daha sonra eklediğin halkalarda önceki günler boş kalır.':'Türü değiştirirsen geçmiş günlerin korunur ve haftalar yeni hedefe göre değerlendirilir.';
  $('motion').checked=data.reduced;
  $('motion').parentElement.hidden=create;
  $('form').querySelector('button').textContent=create?'Halka oluştur':'Kaydet';
  $('prefs').showModal();
  $('name').select();
}
$('newRing').onclick=()=>{ $('collection').close();openEditor(true); };
$('emptyCreate').onclick=()=>openEditor(true);
$('edit').onclick=()=>openEditor(false);
setupSettings();
$('form').onsubmit=e=>{
  e.preventDefault();
  const goal=$('name').value.trim(),type=$('form').elements.type.value;
  if(!goal) return;
  refresh(editingId||state?.id);
  if(editingId && state?.id!==editingId){ $('prefs').close();render();return; }
  if(editingId){
    state.goal=goal;
    state.type=type;
    data.reduced=$('motion').checked;
  }else{
    state={id:crypto.randomUUID?.() || String(Date.now()),goal,type,start:Math.max(startDay,localTime().day),days:{}};
    data.items.push(state);
  }
  save();
  $('prefs').close();
  if(editingId) render();
  else openWeek(currentWeek());
};
document.querySelectorAll('.dismiss').forEach(button => button.onclick=()=>button.closest('dialog').close());
document.querySelectorAll('dialog').forEach(dialog => dialog.onclick = e => {
  if (e.target !== dialog) return;
  const rect=dialog.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom) dialog.close();
});

// Only build DOM for dates that have already opened. No placeholders carry future text.
let noteKey='', noteObserver;
function renderNote() {
  const note=$('note');
  note.hidden=overview;
  if ($('archive').open) fillArchive();
  if (overview) return;
  const key=[today,selected,reducedMotion()].join('-');
  if (noteKey===key) return;
  noteKey=key;
  const current=selected===currentWeek(), locked=selected>today;
  const item=(!locked && current) ? quoteFor(today) : null;
  const msg=item?.text || (locked ?
    (current?'İlk söz 1 Ocak’ta açılacak.':'Her söz kendi gününde açılır.') :
    'Bu haftanın sözlerini yeniden oku.');
  $('noteTitle').innerHTML=icon(locked?'lock':'book')+(locked?'KİTAP ALINTILARI':current?'GÜNÜN SÖZÜ':'SÖZ ARŞİVİ');
  $('spoken').textContent=msg;
  $('credit').replaceChildren();
  $('readWeek').hidden=locked;
  if(item){
    const name=document.createElement('strong');
    name.textContent=item.author;
    $('credit').append(name,' · '+item.title);
  }
  const ink=$('ink');
  noteObserver?.disconnect();
  const animate=current && !reducedMotion();
  writeNote(ink,msg,animate);
  // Wait for a reader on a small screen before starting the pen.
  if (animate && 'IntersectionObserver' in window) {
    const rect=ink.getBoundingClientRect();
    if (rect.bottom>innerHeight || rect.top<0) {
      const strokes=ink.getAnimations({subtree:true});
      strokes.forEach(a=>a.pause());
      noteObserver=new IntersectionObserver(([entry],observer)=>{
        if(entry.isIntersecting && entry.intersectionRatio>=.6) {
          strokes.forEach(a=>a.play());
          observer.disconnect();
        }
      },{threshold:.6});
      noteObserver.observe(ink);
    }
  }
}
function fillArchive(){
  const end=Math.min(weekEnd(selected),localTime().day);
  $('entries').replaceChildren();
  if (end<selected || selected<startDay) {
    if ($('archive').open) $('archive').close();
    return false;
  }
  $('period').textContent=(end===selected?shortDate(selected):shortDate(selected)+' – '+shortDate(end))+' '+yearOf(selected)+' · '+weekNo(selected)+'. hafta';
  const add=(parent,tag,str)=>{
    const el=document.createElement(tag);
    el.textContent=str;
    parent.append(el);
    return el;
  };
  for(let d=selected;d<=end;d++){
    const q=quoteFor(d);
    if(!q) continue;
    const li=add($('entries'),'li','');
    add(li,'time',format(d,{day:'numeric',month:'long',weekday:'long'}))
      .dateTime=asDate(d).toISOString().slice(0,10);
    add(li,'blockquote','“'+q.text+'”');
    const by=add(li,'div','');
    add(by,'strong',q.author);
    by.append(' · ');
    const source=add(by,'a',q.title+' ↗');
    source.href=q.source;
    source.target='_blank';
    source.rel='noopener noreferrer';
    if(q.translated) add(li,'small','İngilizce metinden Türkçeye çevrildi.');
  }
  return $('entries').childElementCount>0;
}
function showArchive(){
  if (!fillArchive()) return;
  $('archive').showModal();
  $('archive').scrollTop=0;
}
$('readWeek').onclick=showArchive;
$('archive').addEventListener('close',()=>$('entries').replaceChildren());

$('sharedDays').addEventListener('toggle',()=>updateClock(localTime().left));
function tick() {
  const {day,left}=localTime();
  if (day!==today) {
    const follow=selected===currentWeek();
    if (year===yearOf(currentWeek())) year=yearOf(Math.max(startDay,day));
    today=day;
    if (follow && !$('archive').open) selected=currentWeek();
    render();
  }
  if (state && !overview && !document.hidden) updateClock(left);
}
window.addEventListener('storage', e=>{
  if ((e.key===storeKey || !e.key) && !volatile) {
    data=read()||fresh();
    state=activeItem();
    render();
  }
});
function fitViewport(){
  const viewport=window.visualViewport;
  if (viewport && viewport.scale!==1) return;
  const height=Math.floor(Math.min(window.innerHeight,viewport?.height||window.innerHeight));
  document.documentElement.style.setProperty('--screen',height+'px');
}
fitViewport();
window.addEventListener('resize',fitViewport);
window.visualViewport?.addEventListener('resize',fitViewport);
window.addEventListener('pageshow',tick);
document.addEventListener('visibilitychange',tick);
render();
setInterval(tick,1000);

$('exportData').onclick = () => {
  const payload = JSON.stringify({format:storeKey, data:volatile ? data : read() || data});
  const url = URL.createObjectURL(new Blob([payload], {type:'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'zinciri-kirma.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  toggleTools(false);
};
