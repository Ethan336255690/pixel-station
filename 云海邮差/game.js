'use strict';

const $=id=>document.getElementById(id);
const view=$('view'), ctx=view.getContext('2d');
const id='skybound-post';
const arcade=window.frameElement?.hasAttribute('data-arcade')&&parent.Arcade;
let W=480, H=270, L=null, player=null, cam=0, camY=0, scene='home', from='home', lastTip='', toastTime=0;
let touch=matchMedia('(pointer:coarse)').matches;
const empty=()=>Array(ROUTES.length).fill(0);
const book={here:0,finished:0,replies:0,posts:empty(),stamps:empty(),bells:empty(),started:false,
  feathers:0,scarf:0,races:empty(),tower:0,log:Isles.fresh(),voyages:0,seaScarf:false,
  climbs:0,cleanRaces:0,ascent:null,lastMode:''};
let muted=false,canSave=true;
try {
  const saved=arcade?arcade.load(id):JSON.parse(localStorage.getItem(id));
  if([4,8].includes(saved?.posts?.length)&&saved.stamps?.length===saved.posts.length) {
    Object.assign(book,saved);
    book.posts=Object.assign(empty(),saved.posts);
    book.stamps=Object.assign(empty(),saved.stamps);
    book.bells=Object.assign(empty(),saved.bells);
    book.races=Object.assign(empty(),saved.races);
    if(!book.lastMode&&!book.started&&book.log.wood&&!book.log.done)book.lastMode='isles';
  } else if(saved!=null)canSave=false;
} catch { canSave=false; }
try { muted=localStorage.getItem(id+'-mute')==='1'; } catch {}
Art.setScarf(book.scarf);
function bits(n) { let count=0; for(;n;n>>>=1) count+=n&1; return count; }
function available(k) { return k<4?k<=book.finished:k<=book.replies+4; }
function complete(k) { return k<4?k<book.finished:k<book.replies+4; }
function clockText(t) {
  const n=Math.round(t*100),pad=v=>String(v).padStart(2,'0');
  return pad(Math.floor(n/6000))+':'+pad(Math.floor(n/100)%60)+'.'+pad(n%100);
}
function medal(k,time) { return time<=ROUTES[k].gold?'金':time<=ROUTES[k].gold*1.35?'银':'铜'; }
const medals=awardBook(id,[
  ['first','初次投递',1,'送出第一封信'],
  ['letters','往返云海',8,'完成两篇故事的 8 次投递'],
  ['stamps','满页风景',24,'收齐八条邮路的 24 枚邮票'],
  ['feathers','星芒金',8,'找齐 8 支隐藏金羽'],
  ['seaScarf','潮汐蓝',1,'在同一航次找齐 4 枚星贝'],
  ['voyages','千岛信使',3,'在 3 次独立航行中完成群岛通邮'],
  ['cleanRaces','一路顺风',5,'在 5 条不同的竞速邮路上零失误完赛'],
  ['gold','金牌快递',4,'在 4 条不同的竞速邮路取得金牌'],
  ['tower','雾顶摘星',500,'一次无尽攀登达到 500 分'],
  ['climbs','常驻云端',3,'在 3 次独立攀登中分别到达 100 米']
],()=>({
  first:book.finished+book.replies,letters:book.finished+book.replies,
  stamps:countStamps(),feathers:bits(book.feathers),seaScarf:Number(book.seaScarf),
  voyages:book.voyages,cleanRaces:bits(book.cleanRaces),
  gold:book.races.filter((a,i)=>a&&medal(i,a.best)==='金').length,tower:book.tower,climbs:book.climbs
}));
medals.sync(true);
function achievements() {
  panel('medals','邮差成就',medals.html()+button('back','返回','return'));
}
const skyLayer=new Image();
function sky(k) {
  const src='assets/'+ROUTES[k].sky+'.png';
  if(skyLayer.getAttribute('src')!==src) skyLayer.src=src;
  return skyLayer;
}
const tracks=['day','night','island','sprint'].map(n=>{ const a=new Audio('assets/'+n+'.mp3'); a.loop=true; a.preload='none'; return a; });
const clips={};
for(const n of ['tap','jump','spring','puff','save','spark','stamp','post']) clips[n]=new Audio('assets/'+n+'.mp3');
let awake=false;
function play(audio) {
  audio.play().catch(()=>{});
}
function sound(name) {
  if(muted||!awake) return;
  const a=clips[name];
  a.volume={jump:.24,tap:.18,spring:.25,puff:.27}[name]||.39;
  a.currentTime=0;
  play(a);
}
function music() {
  const pick=!L?0:L.mode==='isles'?2:L.mode!=='story'?3:[2,3,5,7].includes(L.k)?1:0;
  tracks.forEach((a,i)=>{
    if(!awake||muted||document.hidden||pick!==i) a.pause();
    else { a.volume=scene==='play'?.38:.24; if(a.paused) play(a); }
  });
}
function audioIcon() {
  $('audio').replaceChildren(icon(muted?'mute':'sound'));
  $('audio').title=muted?'打开声音 (V)':'静音 (V)';
  $('audio').setAttribute('aria-label',$('audio').title);
}
function unlock() {
  if(!awake||!muted&&tracks.every(a=>a.paused)) { awake=true; music(); }
}
function countStamps() {
  return book.stamps.reduce((n,v)=>n+(v&1)+((v>>1)&1)+((v>>2)&1),0);
}
function getSave() {
  if(!canSave)return null;
  if(!book.started&&!book.voyages&&!book.log.wood&&!book.tower&&!book.races.some(Boolean)&&!book.scarf&&!book.lastMode) return null;
  if(L?.mode==='tower'&&!L.ended)book.ascent=towerCheckpoint(L,player);
  const summary=book.lastMode==='tower'&&book.ascent?'无尽攀登 · '+book.ascent.world.height+' 米 · '+book.ascent.world.score+' 分':
    book.lastMode==='isles'?'群岛送达 '+bits(book.log.sent)+'/4 · 星贝 '+bits(book.log.shells)+'/4':
    book.lastMode==='race'?'计时竞速 · '+ROUTES[book.course].name+' · 从起点出发':
    '已投递 '+(book.finished+book.replies)+'/8 · 邮票 '+countStamps()+'/24 · 金羽 '+bits(book.feathers)+'/8';
  return {data:book,summary,resumable:true};
}
function save() {
  medals.sync();
  const data=getSave();
  if(!data)return;
  try {
    if(arcade) arcade.save(data);
    else localStorage.setItem(id,JSON.stringify(book));
  } catch { canSave=false; }
}
function resize() {
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight);
  W=Math.round(clamp(w/h*270,320,840));
  H=clamp(Math.round(W*h/w),270,1024);
  const scale=2;
  if(view.width!==scale*W)view.width=scale*W;
  if(view.height!==scale*H)view.height=scale*H;
  ctx.setTransform(scale,0,0,scale,0,0);
  ctx.imageSmoothingEnabled=false;
  document.documentElement.style.setProperty('--u',Math.min(w/Math.max(395,W),h/H)+'px');
  if(L) snapCamera();
  draw();
}
function targetCam() {
  if(L.mode==='tower') return (L.width-W)/2;
  if(L.mode==='isles') return player.x-W*.5;
  return clamp(player.x-W*.36,0,L.width-W);
}
function targetY(snap=false) {
  if(L.mode==='tower') return Math.max(L.peak-H*.66,player.y-H*.79);
  if(L.mode==='isles') return player.y-H*.5;
  const center=(270-H)/2;
  if(L.k<4) return Math.min(center,player.y-104+center);
  if(snap) return player.y-H*.63;
  return clamp(camY,player.y-H*.72,player.y-H*.45);
}
function snapCamera() { cam=targetCam(); camY=targetY(true); }
function icon(name) {
  const i=document.createElement('i'); i.append(Art.icon(name)); return i;
}
function stampIcon(k,n) {
  const i=document.createElement('i'), owned=!!(book.stamps[k]&(1<<n));
  i.append(Art.stamp(k,n,owned));
  i.title=owned?ROUTES[k].stamps[n][2]:'未收集';
  return i;
}
function paintStamps() {
  const tray=$('stamps');
  tray.replaceChildren();
  if(L.mode==='isles') {
    tray.textContent='已送 '+bits(L.log.sent)+'/4　星贝 '+bits(L.log.shells)+'/4'; return;
  }
  if(L.mode==='story') {
    const feather=icon('feather');
    feather.title=L.feather.taken?'已获得金羽':'金羽未找到';
    feather.classList.toggle('dim',!L.feather.taken);
    tray.append(...[0,1,2].map(n=>stampIcon(L.k,n)),feather);
  }
  for(const b of L.bells) {
    const i=icon('bell'); i.classList.toggle('dim',!b.taken);
    i.title=b.taken?'风铃已响':'待触碰的风铃'; tray.append(i);
  }
  const wing=icon('wing'); wing.id='wing'; wing.title='空中跳跃次数'; tray.append(wing);
}
function notify(text,seconds=1.85) {
  $('notice').textContent=text; $('notice').hidden=false; toastTime=seconds;
}
function flightEvent(name,i) {
  if(name==='respawn') { snapCamera(); if(L.mode!=='race') notify('从最近的邮筒出发',1); return; }
  if(name==='lose'||name==='finish') { finishChallenge(); return; }
  if(name==='hint') { notify(i,2.5); return; }
  if(name==='voyage') { finishVoyage(); return; }
  if(name==='found') {
    if(L.log.shells===15) book.seaScarf=true;
    paintStamps(); save(); sound(i.type==='npc'?'post':'stamp'); notify(i.message,2.5); return;
  }
  sound(({double:'spark',bell:'stamp',feather:'post',gem:'spark'})[name]||name);
  if(name==='gem') return;
  if(name==='stamp') {
    book.stamps[L.k]|=1<<i;
    paintStamps(); save(); notify('收到邮票  ·  '+L.stamps[i].name);
  }
  if(name==='feather') {
    book.feathers|=1<<L.k;
    const n=bits(book.feathers);
    paintStamps(); save(); notify('获得金羽 '+n+'/8'+([1,3,5,8].includes(n)?'　新围巾已解锁':''),2);
  }
  if(name==='bell') {
    if(L.mode==='story') { book.bells[L.k]|=1<<i; save(); }
    const n=L.bells.filter(b=>!b.taken).length;
    paintStamps(); notify(n?'还差 '+n+' 枚风铃':'风铃齐鸣，去找收信人吧！',1.25);
  }
  if(name==='save'&&L.mode==='story') {
    book.posts[L.k]=L.checkpoint; save();
    notify(canSave?'已在邮筒存档':'已点亮邮筒 · 仅本次有效');
  }
  if(name==='puff'&&L.mode==='race') { L.penalty+=3; notify('失误  +3 秒',1.1); }
}
function hud(dt) {
  if(toastTime>0) {
    toastTime-=dt;
    if(toastTime<=0) $('notice').hidden=true;
  }
  let tip='',action='',track='',progress;
  if(L.mode==='isles') {
    action=Isles.action(L,player);
    tip=Isles.guide(L,player);
    progress=100*bits(L.log.sent)/4;
  } else {
    $('wing').classList.toggle('dim',!player.air);
    if(L.mode==='tower') {
      track=L.height+' 米　星星 '+L.gems+'　'+L.score+' 分';
      progress=100*L.score/Math.max(book.tower,100);
      if(!L.running) tip='二段跳向上攀登　避开涨潮的紫雾';
    } else {
      progress=100*(player.x-80)/(L.goal-109);
      if(L.mode==='race') {
        track=clockText(raceTime(L))+'　金牌 '+ROUTES[L.k].gold+' 秒';
        if(!L.running) tip='移动开始计时，'+(L.bells.length?'敲响所有风铃后冲线':'冲到收信人身边完赛');
      } else {
        tip=ROUTES[L.k].tips.find(([l,r])=>player.x>=l&&player.x<r)?.[2]||'';
        if(player.ready) action='投递信件';
      }
      if(player.atEnd&&!player.ready) tip='还有风铃没有敲响，打开地图查看位置';
    }
    if(player.ladder) tip='{climb} 上下攀爬　{jump} 跳离藤梯';
    if(player.falling||action) tip='';
  }
  $('meter').firstElementChild.style.width=clamp(progress,2,100)+'%';
  $('tracker').hidden=!track;
  if(track!==$('tracker').textContent) $('tracker').textContent=track;
  $('deliver').hidden=!action;
  if(action) {
    const label=touch?action:'E  '+action;
    if($('deliver').lastElementChild.textContent!==label) $('deliver').lastElementChild.textContent=label;
  }
  tip=tip.replace('{move}',touch?'左右键':'<kbd>A</kbd><kbd>D</kbd>').replace('{jump}',touch?'跳跃键':'<kbd>空格</kbd>')
    .replace('{climb}',touch?'上下键':'<kbd>W</kbd><kbd>S</kbd>');
  if(tip!==lastTip) { lastTip=tip; $('tip').innerHTML=tip; $('tip').hidden=!tip; }
}
function flash() {
  $('iris').classList.remove('flash');
  void $('iris').offsetWidth;
  $('iris').classList.add('flash');
}
const held=new Map();
function release() {
  held.clear();
  document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));
  if(player) player.buffer=0;
}
function switchTo(next) {
  if(scene==='play'&&next!=='play'&&(L?.mode==='isles'||L?.mode==='tower'&&!L.ended))save();
  scene=next;
  $('game').dataset.mode=L?.mode||'home';
  $('panel').dataset.scene=scene;
  $('medals').hidden=$('closet').hidden=scene!=='home';
  const playing=scene==='play', home=scene==='home';
  release();
  $('game').classList.toggle('playing',!!L);
  $('festival').hidden=scene!=='festival';
  $('game').classList.toggle('festival',scene==='festival');
  $('overlay').hidden=playing||home||scene==='festival';
  $('tools').hidden=!playing&&!home;
  $('pause').hidden=!playing;
  $('home').hidden=!!L;
  $('home').inert=!home;
  $('hud').hidden=!playing;
  $('touch').hidden=!playing||!touch;
  if(playing) updateTouch();
  if(document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
  music();
}
function updateTouch() {
  $('touch').hidden=scene!=='play'||!touch;
  $('touch').querySelector('[data-key="jump"]').hidden=L?.mode==='isles';
}
function enter(name,intro) {
  $('routeName').textContent=name;
  $('notice').hidden=true; toastTime=0; lastTip=null;
  $('routeHud').title=L.mode==='tower'?'攀登规则':'查看地图 (M)';
  $('routeHud').setAttribute('aria-label',$('routeHud').title);
  view.setAttribute('aria-label',name);
  paintStamps(); lag=0;
  switchTo('play'); resize(); flash(); hud(0);
  if(!canSave) notify('本次进度只保留到页面关闭',3);
  else if(intro) notify(intro,2.8);
}
function start(k=book.here,restart=false) {
  if(!ROUTES[k]||!available(k)) return;
  book.here=k; book.started=true; book.lastMode='story';
  if(restart) book.posts[k]=book.bells[k]=0;
  L=makeLevel(k,book,sky(k));
  Art.prepare(L); player=spawn(L); save();
  const goal=['给面包师麦麦送一封星灯节请柬','去空港找到赤尾船长','把信交给守钟人阿梧','前往山顶的观星台'][k];
  enter('0'+(k+1)+'  '+ROUTES[k].name,L.checkpoint?'':goal||'敲响 '+L.bells.length+' 枚风铃，把回信送到终点');
}
function startIsles(replay=false) {
  if(replay&&book.log.done)book.log=Isles.fresh(book.log);
  book.lastMode='isles';
  L=Isles.make(book.log);
  Isles.prepare(L); player=Isles.spawn(book.log); save();
  enter('群岛漫游',L.log.done?'星贝藏在四座藏宝岛的花丛里':'跟随金色箭头　靠近目标'+(touch?'点交互按钮':'按 E'));
}
function startRace(k) {
  book.lastMode='race'; book.course=k;
  L=makeRace(k,book,sky(k));
  save();
  Art.prepare(L); player=spawn(L);
  enter('竞速 · '+ROUTES[k].name,L.ghost.length?'追上自己最快的影子！':'失误加 3 秒，随时可以重新挑战');
}
function startTower(reset=false) {
  const checkpoint=reset?null:book.ascent;
  book.lastMode='tower';
  L=makeTower(sky(7),checkpoint); player=towerPlayer(L,checkpoint);
  save();
  enter('无尽攀登',checkpoint?'已恢复至 '+L.height+' 米 · 移动或跳跃继续':'每颗星星 20 分　最高 '+book.tower+' 分');
}
function continueGame() {
  if(book.lastMode==='isles')startIsles(book.log.done&&book.log.shells===15);
  else if(book.lastMode==='tower')startTower();
  else if(book.lastMode==='race')startRace(book.course);
  else start();
}
function restart() {
  if(L.mode==='isles') { Isles.home(L,player); snapCamera(); save(); switchTo('play'); notify('回到风铃邮局'); }
  else if(L.mode==='race') startRace(L.k);
  else if(L.mode==='tower') startTower(true);
  else start(L.k,true);
}
function home() {
  L=null; player=null; cam=0; camY=0;
  $('game').classList.remove('homecoming');
  $('begin').textContent=!book.started?'开始冒险':book.finished+book.replies===8&&!book.posts.some(Boolean)?'重游云海':'继续冒险';
  switchTo('home'); resize(); select(choices()[0]);
}
const cursor=icon('cursor'); cursor.className='cursor';
function choices() {
  const root=scene==='home'||scene==='festival'?$(scene):$('panel');
  return [...root.querySelectorAll('.choice:not(:disabled):not([hidden]),.route:not(:disabled)')];
}
function select(b) {
  if(!b||b.disabled) return;
  const root=scene==='home'||scene==='festival'?$(scene):$('panel');
  root.querySelectorAll('.selected').forEach(el=>el.classList.remove('selected'));
  b.classList.add('selected');
  if(b.classList.contains('choice')) b.append(cursor);
  else cursor.remove();
}
function choose(dx,dy) {
  const options=choices(), i=options.findIndex(b=>b.classList.contains('selected'));
  if(i<0) return select(options[0]);
  const center=b=>{ const r=b.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height/2]; };
  const [x,y]=center(options[i]);
  let next=null,best=Infinity;
  for(const b of options) {
    const [u,v]=center(b),forward=(u-x)*dx+(v-y)*dy;
    if(forward<2) continue;
    const weight=forward+Math.abs((u-x)*dy+(v-y)*dx)*2;
    if(weight<best) { best=weight; next=b; }
  }
  select(next||options[(i+dx+dy+options.length)%options.length]); sound('tap');
}
function button(action,label,art) {
  return '<button class="choice" data-go="'+action+'">'+(art?'<i data-art="'+art+'"></i>':'')+label+'</button>';
}
function panel(type,title,content,initial=0) {
  switchTo(type);
  const close=['letter','result','voyage'].includes(type)?'':'<button class="square close" aria-label="关闭" data-go="back"><i data-art="close"></i></button>';
  $('panel').innerHTML=close+'<h2 id="heading"><i data-art="star"></i>'+title+'<i data-art="star"></i></h2>'+content;
  fillIcons($('panel')); select(choices()[initial]);
}
function fillIcons(root) {
  root.querySelectorAll('i[data-art]').forEach(i=>i.replaceChildren(Art.icon(i.dataset.art)));
}
function pause() {
  if(scene!=='play') return;
  const isles=L.mode==='isles',story=L.mode==='story',tower=L.mode==='tower';
  panel('pause','旅途暂停','<div class="stack">'+button('resume','继续冒险','play')+
    button('map',tower?'攀登规则':'查看地图','map')+
    button('restart',isles?'回到邮局':story?'重走本关':'再来一局','reset')+
    (story?button('routes','邮路手册','book'):button('modes','更多玩法','book'))+
    button('medals','邮差成就','star')+button('help','操作指南','pad')+button('home','返回标题','return')+'</div>');
}
function back() {
  if(scene==='pause'||scene==='map'&&from==='play') switchTo('play');
  else if(scene==='races') modes();
  else if(scene==='routes'&&from==='map') { switchTo('play'); chart(); }
  else if(['letter','festival','result','voyage'].includes(scene)||scene==='modes'&&L?.ended) { home(); flash(); }
  else if(L) { switchTo('play'); pause(); }
  else home();
}
function help() {
  from=scene;
  panel('help','操作指南',
    '<div class="help">'+
      '<span><kbd>A</kbd> <kbd>D</kbd>　<kbd>W</kbd> <kbd>S</kbd></span><b>左右移动　上下攀爬</b>'+
      '<span><kbd>空格</kbd>　空中再按</span><b>跳跃　再跳一次</b>'+
      '<span>下落时按住 <kbd>空格</kbd></span><b>展开纸翼，乘风滑翔</b>'+
      '<span><kbd>E</kbd> 或 <kbd>Enter</kbd></span><b>投信、开箱、修桥</b>'+
      '<span><kbd>M</kbd>　<kbd>R</kbd></span><b>查看地图　返回邮筒</b>'+
      '<span><kbd>Esc</kbd>　<kbd>V</kbd>　<kbd>F</kbd></span><b>暂停　声音　全屏</b>'+
    '</div><div class="note">方向键也能移动。靠近藤梯按上或下，按跳跃离开。<br>踩花弹起，踩散乌云。新篇要敲响风铃才能投递。<br>群岛可向八方行走。竞速和攀登中 R 会重新挑战。</div>'+
    '<div class="actions">'+button('back','知道了','play')+'</div>');
}
function chart() {
  from=scene;
  if(L.mode==='tower') {
    panel('map','无尽攀登','<div class="towerInfo">每攀登 1 米得 1 分，每颗星星加 20 分。<br>二段跳攀上高台，遇到藤梯可以抓住往上爬。<br>紫雾越升越快，碰到雾面就会结束。<br><br>本局 '+L.score+' 分　个人最佳 '+book.tower+' 分</div><div class="actions">'+button('resume','继续攀登','play')+'</div>');
    return;
  }
  const sea=L.mode==='isles';
  const note=sea?'红点是你，金星是目标，红叉是断桥':L.bells.some(b=>!b.taken)?'敲响图上的风铃，再前往信封处投递':'红点是你，绿梯可以攀爬，信封是终点';
  const content='<canvas id="chart" aria-label="当前位置和路线"></canvas>'+
    '<p class="legend">'+note+'</p>'+(sea?'<p class="mission">'+Isles.guide(L,player)+'</p>':'')+
    '<div class="actions">'+button('resume','继续冒险','play')+(L.mode==='story'?button('routes','邮路手册','book'):'')+'</div>';
  panel('map',sea?'群岛海图':ROUTES[L.k].name+' · 邮路图',content);
  drawMap($('chart'),L,player);
}
function modes() {
  from=scene;
  const cards=[
    ['sequel','canopy','远方回信','新篇 · 05 至 08','送达 '+book.replies+'/4'],
    ['isles','','群岛漫游','探索九座岛屿，修桥寻宝','送达 '+bits(book.log.sent)+'/4'],
    ['races','clockwork','计时竞速','挑战最快路线，追赶自己的影子','金牌 '+book.races.filter((a,i)=>a&&medal(i,a.best)==='金').length+'/8'],
    ['tower','whale','无尽攀登','在升起的紫雾中攀登摘星',book.ascent?'继续 '+book.ascent.world.height+' 米':'最高 '+book.tower+' 分']
  ];
  const html=cards.map(([action,img,title,desc,stat])=>
    '<button class="route mode" data-go="'+action+'">'+(img?'<img alt="" src="assets/'+img+'.png">':'<span id="islePreview"></span>')+
    '<span class="label">'+stat+'</span><div><strong>'+title+'</strong><small>'+desc+'</small></div></button>').join('');
  panel('modes','更多玩法','<div class="routes">'+html+'</div>');
  $('islePreview').append(Isles.preview());
}
function closet() {
  const outfits=[['晚霞红',0],['薄荷绿',1],['鸢尾紫',3],['桃花粉',5],['潮汐蓝',0],['星芒金',8]];
  const cards=outfits.map(([label,n],i)=>{
    const owned=i===4?book.seaScarf:bits(book.feathers)>=n;
    return '<button class="route outfit" data-go="wear" data-k="'+i+'" '+(owned?'':'disabled')+'><span>'+
      (owned?label:i===4?'4 枚星贝':n+' 枚金羽')+'</span></button>';
  });
  panel('closet','围巾收藏','<div class="outfits">'+cards.join('')+'</div><p class="note">收集金羽或群岛星贝解锁新颜色，点选即可换装</p>');
  $('panel').querySelectorAll('.outfit').forEach((b,i)=>{
    Art.setScarf(i);
    b.prepend(Art.canvas(56,46,()=>Art.bunny(0,.1,{x:30,y:43,dir:1,ground:true})));
    if(book.scarf===i) select(b);
  });
  Art.setScarf(book.scarf);
}
function routes(chapter=Math.floor((L?.k??book.here)/4),race=false) {
  if(scene!=='routes'&&scene!=='races') from=scene;
  const first=chapter*4,keys=[];
  const cards=ROUTES.slice(first,first+4).map((r,j)=>{
    const k=first+j,canPlay=race||available(k),record=book.races[k];
    if(canPlay) keys.push(k);
    const label=race?(record?medal(k,record.best)+'牌':'金牌 '+r.gold+'秒'):
      !canPlay?'未抵达':book.posts[k]?'有存档':complete(k)?'已送达':'待投递';
    return '<button class="route" data-go="'+(race?'race':'level')+'" data-k="'+k+'" '+(canPlay?'':'disabled')+'>'+
      '<img alt="" src="assets/'+r.sky+'.png"><span class="num">0'+(k+1)+'</span><span class="label">'+label+
      '</span><div><strong>'+r.name+'</strong>'+(race?'<small>'+(record?clockText(record.best):'未挑战')+'</small>':'')+'</div></button>';
  });
  const nav='<div class="chapters">'+button('part1','星灯之约','mail')+button('part2','远方回信','bell')+'</div>';
  const note=race?'八关均可挑战，失误加 3 秒，每关保留个人最佳':'邮票 '+countStamps()+'/24　·　金羽 '+bits(book.feathers)+'/8　·　投递 '+(book.finished+book.replies)+'/8';
  const index=keys.indexOf(L?.k??book.here);
  panel(race?'races':'routes',race?'计时竞速':'邮路手册',nav+'<div class="routes">'+cards.join('')+'</div><p class="note">'+note+'</p>',2+Math.max(0,index));
  $('panel').querySelectorAll('.chapters button')[chapter].classList.add('current');
  if(!race) $('panel').querySelectorAll('.route div').forEach((div,j)=>{
    const k=j+first,f=icon('feather');
    if(!(book.feathers&(1<<k))) f.classList.add('dim');
    div.append(...[0,1,2].map(n=>stampIcon(k,n)),f);
  });
}
function deliver() {
  if(scene!=='play') return;
  if(L.mode==='isles') { Isles.interact(L,player,flightEvent); return; }
  if(!player.ready||L.mode!=='story') return;
  const k=L.k, last=k%4===3, r=ROUTES[k];
  if(k<4) book.finished=Math.max(book.finished,k+1);
  else book.replies=Math.max(book.replies,k-3);
  book.posts[k]=book.bells[k]=0;
  book.here=last?(k===3?4+book.replies%4:book.finished%4):k+1;
  save(); sound('post');
  panel('letter',last?'最后一封信':'信件已送达',
    '<div class="letter"><p><b>'+r.person+'</b><br>'+r.letter+'</p></div>'+
    '<div class="receipt">'+r.name+'　</div><div class="actions">'+
    (last?button('festival',k===3?'一起看流星':'送别星鲸','play'):button('next','下一站','play'))+
    button('replay','再走一次','reset')+'</div>');
  $('panel').querySelector('.letter').prepend(Art.portrait([0,1,2,3,0,2,1,3][k]));
  $('panel').querySelector('.receipt').append(...[0,1,2].map(n=>stampIcon(k,n)));
}
function festival() {
  const second=L.k===7,n=book.stamps.slice(second?4:0,second?8:4).reduce((s,a)=>s+bits(a),0);
  $('game').classList.toggle('homecoming',second);
  $('endingName').textContent=second?'星鲸归航':'星灯之约';
  $('sequel').hidden=second;
  $('total').textContent=(second?'风铃带星鲸回到了家':'四封信都已送达')+'　·　本篇邮票 '+n+'/12';
  switchTo('festival'); select(choices()[0]); flash();
}
function finishChallenge() {
  if(L.ended)return;
  L.ended=true;
  const race=L.mode==='race';
  let title,stat,note,record;
  if(race) {
    const time=raceTime(L),past=book.races[L.k],k=L.k;
    if(!L.penalty)book.cleanRaces|=1<<k;
    record=!past||time<past.best;
    if(record) book.races[k]={best:time,trail:L.trail};
    title=ROUTES[k].name+' · '+medal(k,time)+'牌';
    stat=clockText(time);
    note='失误罚时 '+L.penalty+' 秒　·　金牌目标 '+ROUTES[k].gold+' 秒<br>'+
      (past?'此前最快 '+clockText(past.best):'首次完成这条邮路');
  } else {
    if(L.height>=100)book.climbs++;
    book.ascent=null;
    record=L.score>book.tower;
    book.tower=Math.max(book.tower,L.score);
    title='无尽攀登'; stat=L.score+' 分';
    note='攀登 '+L.height+' 米　·　星星 '+L.gems+' 颗<br>个人最佳 '+book.tower+' 分';
  }
  save();
  sound(record?'post':race?'stamp':'puff');
  panel('result',title,'<div class="resultStat">'+stat+'</div><p>'+(record?'<b>刷新个人纪录</b><br>':'')+note+
    '</p><div class="actions">'+button('restart','再来一局','reset')+
    (race?button('races','选择邮路','map'):button('home','返回标题','return'))+'</div>');
}
function finishVoyage() {
  if(!book.log.counted) { book.voyages++; book.log.counted=true; }
  save(); sound('post');
  panel('voyage','群岛通邮','<div class="receipt"><i data-art="mail"></i> 四份包裹都已送达 </div>'+
    '<p class="note">修复断桥 4/4　·　星贝 '+bits(book.log.shells)+'/4<br>'+
    (book.log.shells===15?'海蓝围巾已收入收藏':'还能回岛上寻找藏在花丛里的星贝')+'</p><div class="actions">'+
    (book.log.shells!==15?button('resume','继续寻贝','star'):button('sail','再来一轮','reset'))+button('home','返回标题','return')+'</div>');
}

async function fullscreen() {
  if(arcade?.fullscreen)return arcade.fullscreen();
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    if(scene==='play') notify('浏览器暂不支持全屏');
  }
}
function perform(action,b) {
  unlock();
  if(action!=='audio'&&action!=='deliver') sound('tap');
  switch(action) {
    case 'audio':
      muted=!muted;
      try { localStorage.setItem(id+'-mute',muted?'1':'0'); } catch {}
      audioIcon(); music(); sound('tap'); break;
    case 'medals': achievements(); break;
    case 'fullscreen': fullscreen(); break;
    case 'start': case 'next': start(); break;
    case 'restart': case 'replay': restart(); break;
    case 'sequel': start(book.here>=4?book.here:4+book.replies%4); break;
    case 'isles': startIsles(book.log.done&&book.log.shells===15); break;
    case 'sail': startIsles(true); break;
    case 'race': startRace(Number(b.dataset.k)); break;
    case 'races': routes(Math.floor((L?.k??0)/4),true); break;
    case 'tower': startTower(); break;
    case 'modes': modes(); break;
    case 'closet': closet(); break;
    case 'wear':
      book.scarf=Number(b.dataset.k); Art.setScarf(book.scarf);
      $('closet').replaceChildren(icon('scarf')); save(); home(); break;
    case 'map': chart(); break;
    case 'part1': case 'part2': routes(action==='part1'?0:1,scene==='races'); break;
    case 'level': start(Number(b.dataset.k)); break;
    case 'pause': pause(); break;
    case 'resume': switchTo('play'); break;
    case 'back': back(); break;
    case 'home': home(); flash(); break;
    case 'help': help(); break;
    case 'routes': routes(); break;
    case 'deliver': deliver(); break;
    case 'festival': festival(); break;
  }
}

const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',Space:'jump'};
function press(key,code) {
  held.set(code,key);
  if(L.mode==='isles') return;
  if(key==='jump'||key==='up'&&!player.ladder&&!nearLadder(L,player,true)) player.buffer=.14;
}
const events=new AbortController();
const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal:events.signal});
listen(window,'pagehide',()=>{if(L)save()});
listen(window,'keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey) return;
  const key=e.code;
  if(['Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter'].includes(key)) e.preventDefault();
  if(e.repeat) return;
  unlock();
  if(key==='KeyF') return perform('fullscreen');
  if(key==='KeyV') return perform('audio');
  if(key==='KeyC'&&scene==='home') return perform('closet');
  if((key==='Enter'||key==='Space')&&document.activeElement.matches('button:focus-visible')) {
    document.activeElement.click(); return;
  }
  if(scene==='play') {
    if(bindings[key]) press(bindings[key],key);
    if(key==='KeyE'||key==='Enter') deliver();
    if(key==='Escape'||key==='KeyP') pause();
    if(key==='KeyM') chart();
    if(key==='KeyR') {
      if(L.mode==='story') { player=spawn(L); flightEvent('respawn'); }
      else restart();
    }
  } else {
    if((key==='Escape'&&scene!=='home')||(key==='KeyP'&&scene==='pause')||(key==='KeyM'&&scene==='map')) { back(); return; }
    if(key==='ArrowDown'||key==='KeyS') choose(0,1);
    if(key==='ArrowUp'||key==='KeyW') choose(0,-1);
    if(key==='ArrowLeft'||key==='KeyA') choose(-1,0);
    if(key==='ArrowRight'||key==='KeyD') choose(1,0);
    if(key==='Enter'||key==='Space'||key==='KeyE') choices().find(b=>b.classList.contains('selected'))?.click();
  }
});
listen(window,'keyup',e=>held.delete(e.code));
listen(document,'pointermove',e=>{
  const b=e.target.closest('.choice,.route');
  if(scene!=='play'&&b&&!b.classList.contains('selected')&&e.pointerType==='mouse') select(b);
});
listen(document,'click',e=>{
  const b=e.target.closest('[data-go]');
  if(!b||b.disabled) return;
  b.blur(); perform(b.dataset.go,b);
});
function heldKeys() { return [...held.values()].flatMap(v=>v.split(' ')); }
function paintTouch() {
  const keys=heldKeys();
  document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('pressed',keys.includes(b.dataset.key)));
}
function steer(e) {
  const bounds=$('touch').querySelector('.pad').getBoundingClientRect();
  const x=(e.clientX-bounds.left)/bounds.width-.5, y=(e.clientY-bounds.top)/bounds.height-.5;
  const keys=[];
  if(Math.abs(x)>Math.max(.09,Math.abs(y)*.45)) keys.push(x<0?'left':'right');
  if(Math.abs(y)>Math.max(.09,Math.abs(x)*.45)) keys.push(y<0?'up':'down');
  held.set(e.pointerId,keys.join(' ')); paintTouch();
}
listen(document,'pointermove',e=>{
  if(scene==='play'&&L.mode==='isles'&&held.has(e.pointerId)) steer(e);
});
listen(document,'pointerdown',e=>{
  if(e.pointerType==='touch'&&!touch) { touch=true; updateTouch(); }
  if(scene!=='play') return;
  if(L.mode==='isles') {
    const pad=e.target.closest('.pad');
    if(pad) { e.preventDefault(); pad.setPointerCapture(e.pointerId); steer(e); }
    return;
  }
  const b=e.target.closest('[data-key]');
  if(!b) return;
  e.preventDefault();
  b.setPointerCapture(e.pointerId);
  press(b.dataset.key,e.pointerId);
  b.classList.add('pressed');
});
function unpress(e) {
  if(held.delete(e.pointerId)) paintTouch();
}
listen(document,'pointerup',unpress);
listen(document,'pointercancel',unpress);
listen(document,'lostpointercapture',unpress);
listen(document,'contextmenu',e=>e.preventDefault());
listen(document,'fullscreenchange',()=>{
  $('fullscreen').replaceChildren(icon(document.fullscreenElement?'shrink':'expand'));
  $('fullscreen').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'进入全屏');
  resize();
});
listen(window,'blur',()=>{ release(); pause(); });
listen(document,'visibilitychange',()=>{
  if(document.hidden) { release(); pause(); }
  music(); last=performance.now();
});
listen(window,'resize',resize);

let last=performance.now(), lag=0, raf, lastAutosave=0, lastTitle=0;
function draw() {
  if(!L||scene==='festival') Art.title(ctx,W,H,last/1000);
  else if(L.mode==='isles') Isles.draw(ctx,W,H,L,player,cam,camY);
  else Art.world(ctx,W,H,L,player,cam,camY);
}
function frame(now) {
  const dt=clamp((now-last)*.001,0,.08);
  last=now;
  if(scene==='play') {
    const keys=heldKeys();
    const input={left:keys.includes('left'),right:keys.includes('right'),up:keys.includes('up'),
      down:keys.includes('down'),jump:keys.includes('jump')||keys.includes('up')};
    lag+=dt;
    while(lag>=STEP&&scene==='play') {
      if(L.mode==='isles') Isles.step(L,player,input);
      else if(L.mode==='race') raceStep(L,player,input,flightEvent);
      else {
        if(L.mode==='tower'&&(keys.length||player.buffer)) L.running=true;
        if(L.mode!=='tower'||L.running)advance(L,player,input,flightEvent);
      }
      cam+=(targetCam()-cam)*.095;
      camY+=(targetY()-camY)*.12;
      lag-=STEP;
    }
    if(scene==='play') hud(dt);
    draw();
    if(!arcade&&now-lastAutosave>5000&&((L.mode==='tower'&&L.running&&!L.ended)||L.mode==='isles')) {
      lastAutosave=now;
      save();
    }
  } else if((scene==='home'||scene==='festival')&&now-lastTitle>=33) {
    draw();lastTitle=now;
  }
  raf=requestAnimationFrame(frame);
}
function destroy() {
  cancelAnimationFrame(raf);
  events.abort();
  release();
  L=player=null;
  for(const audio of [...tracks,...Object.values(clips)]) {
    audio.pause();audio.removeAttribute('src');audio.load();
  }
  skyLayer.removeAttribute('src');
}
window.GameAPI={id,version:'2.1.0',loadError:canSave?'':'无法识别这份邮路记录。',start:()=>{if(scene==='home'){unlock();continueGame()}},pause,
  resume:()=>{if(scene==='pause')switchTo('play')},getSave,getAchievements:medals.list,showAchievements:achievements,destroy};
Art.logo($('logo'));
fillIcons(document); audioIcon();
if(!arcade?.fullscreen&&!document.fullscreenEnabled) $('fullscreen').hidden=true;
home();
raf=requestAnimationFrame(frame);
