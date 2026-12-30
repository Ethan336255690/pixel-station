'use strict';
const $=q=>document.querySelector(q);
const id='firefly-quest', hub=window.frameElement?.hasAttribute('data-arcade') && parent.Arcade;
const key=id+':1';
const modal=$('dialog');
let s, slots={}, panel='', muted=false, paused=false, destroyed=false, started=false, storageError=false;
const modeOf=r=>r.endless?'endless':r.daily?'daily':'normal';
const slot=mode=>slots[mode];
let audio, toastTimer, busy=false, actionTimer;
try {
  muted=localStorage.getItem(id+'-mute')==='1';
} catch {}
try {
  s=hub?hub.load(id):JSON.parse(localStorage.getItem(key));
  if(s?.format==='firefly/profile3'){
    slots=s.slots;
    s=slots[s.current];
    if(!s)throw Error('缺少当前远征');
  }else if(s?.format==='firefly/profile'){
    if(s.other)slots[modeOf(s.other)]=migrate(s.other);
    s=s.active;
  }
  s=migrate(s);
  if(s)slots[modeOf(s)]=s;
  for(const run of Object.values(slots))run.stats=s.stats;
} catch {
  storageError=true;
  s=null;slots={};
}
let hasSave=!!s;
s ||= newRun();
let starter=s.starter||0;
for(const result of s.stats.log||[])rememberWin(s.stats,result);
const medals=awardBook(id,[
  ['first','微光初现',1,'击败第一支敌队'],
  ['combos','三色交响',30,'累计触发 30 次三色共鸣'],
  ['wins','萤火重燃',1,'完成普通远征或每日试炼'],
  ['trial','破晓轮抽',1,'完成一次每日试炼'],
  ['cleanBoss','毫发无损',1,'在一场首领战中不损失生命获胜'],
  ['nightmare','梦魇行者',1,'以梦魇难度打通普通远征'],
  ['heroes','四方提灯人',4,'用 4 位不同英雄通关普通远征'],
  ['deep','群星之外',15,'在一次无尽挑战中击败 15 队敌人'],
  ['nightSea','暗海航标',5,'在梦魇难度无尽模式击败首位首领'],
  ['battles','百战长明',100,'所有模式累计获胜 100 战']
],()=>{
  const stats=s.stats, best=stats.endlessBest||[0,0,0];
  return {...stats,first:Number(!!(stats.battles||stats.best||stats.wins||Math.max(...best))),
    heroes:starters.filter((_,i)=>stats.heroMask&(1<<i)).length,deep:Math.max(...best),nightSea:best[2]};
});
medals.sync(true);
function packet(){
  if(!hasSave || storageError)return null;
  const phase={battle:'战斗',reward:'选牌',gift:'遗物',rune:'刻印',camp:'营地',route:'岔路',draft:'轮抽',shop:'商店',event:'奇遇',copy:'复制',forge:'锻造',prune:'精简',won:'通关',lost:'战败'}[s.phase];
  const resumable=Object.values(slots).some(r=>!ended(r));
  const summary=(s.endless?'无尽 · 第 '+wave(s)+' 战':(s.daily?'每日试炼':starters[s.starter][0]+' · '+levels[s.level])+' · 第 '+s.stage+' 站')+
    ' · '+phase+' · 生命 '+s.hp+'/60'+(ended(s)&&resumable?' · 另有进度':'');
  return {data:{format:'firefly/profile3',current:modeOf(s),slots},summary,resumable};
}
function save(){
  medals.sync();
  if(!hub && hasSave && !storageError) {
    try{ localStorage.setItem(key,JSON.stringify(packet().data)); }
    catch{ toast('无法写入本机存档'); }
  }
  window.dispatchEvent(new CustomEvent('game:state',{detail:{state:state()}}));
}
function state(){return !started?'menu':paused?'paused':ended(s)?'over':'playing'}
function sound(kind){
  if(muted || destroyed || !window.AudioContext)return;
  audio ||= new AudioContext();
  if(audio.state==='suspended')audio.resume();
  const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime;
  const [start,end,duration]=({hit:[270,38,.16],shield:[360,720,.14],combo:[500,1600,.32],
    hurt:[140,28,.26],win:[330,1320,.42],tap:[420,580,.06],draw:[180,480,.13]})[kind];
  osc.type=kind==='hurt'?'sawtooth':'triangle';
  osc.frequency.setValueAtTime(start,t);
  osc.frequency.exponentialRampToValueAtTime(end,t+duration);
  g.gain.setValueAtTime(.09,t);
  g.gain.exponentialRampToValueAtTime(.001,t+duration);
  osc.connect(g).connect(audio.destination);
  osc.start();osc.stop(t+duration);
}
function toast(text){
  $('#toast').textContent=text;
  $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),1750);
}
// 像素图标统一使用 20 格坐标。
const paths={
  lantern:'M7 1h6v2h2v3h2v2h-1v8h1v2h-5v2H8v-2H3v-2h1V8H3V6h2V3h2z M8 3v3h4V3z M6 8v8h8V8z',
  coin:'M6 1h8v2h3v3h2v8h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3z M6 5v2H5v6h2v2h6v-2h2V7h-2V5z M9 6h2v8H9z',
  deck:'M2 4h2v12h10v2H2z M6 1h12v13H6z M8 3v9h8V3z M11 5h2v2h1v1h-1v2h-2V8h-1V7h1z',
  sound:'M1 7h4V5h2V3h3v14H7v-2H5v-2H1z M12 6h2v2h1v4h-1v2h-2z M15 3h2v2h2v10h-2v2h-2v-3h2V6h-2z',
  mute:'M1 7h4V5h2V3h3v14H7v-2H5v-2H1z M12 7h2v2h2V7h2v2h-2v2h2v2h-2v-2h-2v2h-2v-2h2V9h-2z',
  gear:'M8 1h4v3h3V3h2v2h1v2h-2v2h3v4h-3v2h1v2h-3v-1h-2v3H8v-3H6v1H3v-2h1v-2H1V9h3V7H2V5h1V3h2v1h3z M8 7v1H7v4h1v1h4v-1h1V8h-1V7z',
  heart:'M2 4h2V2h4v2h4V2h4v2h2v2h1v5h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-2H1V6h1z',
  shield:'M1 4h4V3h3V1h4v2h3v1h4v8h-2v3h-2v2h-3v2H8v-2H5v-2H3v-3H1z M10 4v12h2v-2h2v-2h2V6h-4V4z',
  sword:'M18 1v5h-2v2h-2v2h-2v2h-2v2h2v2h-2v1H8v-2H6v2H4v2H1v-3h2v-2h2v-2H3v-2h1V8h2v2h2V8h2V6h2V4h2V2z',
  bolt:'M9 0h8l-6 8h6L5 20l3-9H3z',
  next:'M2 4h3v2h2v2h2v4H7v2H5v2H2v-3h2v-2h2V9H4V7H2z M10 4h3v2h2v2h2v4h-2v2h-2v2h-3v-3h2v-2h2V9h-2V7h-2z',
  map:'M1 4h3V3h3v1h2v1h4V4h3V3h3v13h-3v1h-3v1H9v-1H7v-1H4v1H1z M3 6v8h2V5z M8 6v8h2V7z M13 7v8h2V6z',
  help:'M6 1h8v2h3v6h-2v2h-3v2H8V9h3V7h2V5H7v2H3V3h3z M8 15h4v4H8z',
  fire:'M10 0h2v3h2v4h2V5h1v3h2v7h-2v2h-2v2H5v-2H3v-2H1V9h2V6h2v4h2V6h2z M9 11v3H7v3h6v-4h-2v-2z',
  star:'M9 1h2v4h2v2h2v2h4v2h-4v2h-2v2h-2v4H9v-4H7v-2H5v-2H1V9h4V7h2V5h2z'
};
function icon(name){
  const glow=name==='lantern'?'<path fill="#ff872c" d="M6 8h8v8H6z"/><path fill="#fff6a0" d="M9 9h2v2h1v4H8v-4h1z"/>':'';
  return `<svg class="ico ${name}" viewBox="0 0 20 20" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${paths[name]}"/>${glow}</svg>`;
}
function btn(action,label,cls='',i='',attrs=''){
  return `<button class="${cls}" data-action="${action}" data-i="${i}" ${attrs}>${label}</button>`;
}
function tool(action,img,title){
  return btn(action,icon(img),'tool','',`title="${title}" aria-label="${title}"`);
}
function art(n){
  return `<span class="art ${n>=16?'newArt':''}" style="background-position:${n%4*100/3}% ${Math.floor(n%16/4)*100/3}%"></span>`;
}
const unitBounds=[
  [0,73,421,294],[441,26,369,342],[850,63,404,307],
  [0,420,419,369],[414,410,425,396],[846,414,408,358],
  [0,843,417,391],[418,835,394,355],[775,800,479,449],
  [0,425,408,356],[429,495,370,285],[822,439,432,325],
  [0,825,396,371],[400,823,420,373],[819,800,435,418],
  [0,394,306,198],[310,315,319,304],[634,360,300,243],[945,311,309,293],
  [20,622,285,303],[306,619,325,310],[631,651,294,258],[941,632,308,288],
  [0,929,314,316],[315,925,308,324],[620,923,320,331],[942,935,312,313],
  [0,0,412,390],[417,8,393,384],[832,42,422,349],
  [0,50,313,254],[315,0,310,308],[629,8,307,298],[938,60,316,247]
];
function sprite(i){
  let [x,y,w,h]=unitBounds[i];
  const sheet=i<9?'':i<15||i>=27&&i<30?'party':'abyss';
  return `<span class="sprite ${sheet} u${i}" style="aspect-ratio:${w}/${h};background-size:${125400/w}% auto;background-position:${100*x/(1254-w)}% ${100*y/(1254-h)}%"></span>`;
}
function header(){
  const area=areas[zone(s)];
  $('header').innerHTML=`<div class="brand">${icon('lantern')}萤火远征</div>
    ${btn('map',icon('map')+area+'<span>'+(s.endless?'无尽 · 第 '+wave(s)+' 战':'第 '+s.stage+' / '+s.path.length+' 站')+'</span>','location')}
    <div class="tools">${s.daily?'<strong>试炼</strong>':'<strong>'+icon('coin')+s.gold+'</strong>'}
    ${btn('deck',icon('deck')+s.deck.length,'deckbtn','','title="牌组" aria-label="查看牌组"')}
    ${tool('help','help','玩法说明')}${tool('sound',muted?'mute':'sound',muted?'开启音效':'关闭音效')}${tool('settings','gear','设置与暂停')}</div>`;
}
function makeCard(code,i,mode='play'){
  const c=card(code,mode==='play'||mode==='keep'?s:null);
  const low=mode==='play' && (c.cost>s.battle.energy || c.e.blood>=s.hp);
  const desc=c.text.map(t=>t.replace(/([+−]?\d+)/g,'<b>$1</b>')).join('<br>');
  return btn(mode,`<span class="cost">${c.cost}</span>${art(c.art)}
    <span class="cardname">${c.name}</span>${c.e.once?'<span class="once">消耗</span>':''}
    <span class="effect">${desc}</span>
    <small>${colors[c.type]}${c.e.once?' · 消耗':''}</small>`,
    'card type'+c.type+(low?' low':'')+(c.up?' plus':'')+(mode==='play' && s.battle.keep===i?' kept':''),i,mode==='view'||(mode==='purchase'&&s.gold<30)||(mode==='take'&&s.endless&&s.deck.length>=24)?'disabled':'');
}
function pile(drawPile){
  const b=s.battle;
  return btn(drawPile?'draw':'discard',`<span class="back">${icon(drawPile?'star':'fire')}</span>${drawPile?'抽牌堆':'弃牌堆'} <b>${drawPile?b.draw.length:b.discard.length}</b>`,'pile'+(drawPile?'':' gray'));
}
function board(){
  const b=s.battle, n=b.hand.length;
  const cards=b.hand.map((code,i)=>{
    const j=i-(n-1)/2;
    return `<div class="slot" style="--angle:${j*(n>5?1.3:2.1)}deg;--offset:${Math.abs(j)**2*(n>5 ? .05 : .13)}em">${makeCard(code,i)}</div>`;
  }).join('');
  $('#board').innerHTML=`
    ${btn('log','<i></i>第 '+b.turn+' 回合<i></i>','turn','','title="本回合详情"')}
    <div class="left"><div class="energy" title="能量，每回合恢复">${icon('bolt')}<b>${b.energy}<small> / ${b.baseEnergy||3}</small></b></div>${pile(true)}</div>
    <div id="hand" data-many="${n>6}" style="--count:${Math.max(n,5)}">${cards||'<span class="empty">手牌已用完</span>'}</div>
    <div class="right">${btn('reserve',b.keep>=0?'已留牌':'留牌','reserve','',n?'':'disabled')}${btn('end','结束回合'+icon('next'),'primary end')}${pile(false)}</div>`;
}
function listCards(arr,mode='view'){
  return '<div class="grid">'+arr.map((c,i)=>['upgrade','forge'].includes(mode) && c>=100?'':makeCard(['upgrade','forge'].includes(mode)?c+100:c,i,mode)).join('')+'</div>';
}
function relic(i,action='view',value=i){
  const [name,text,img]=relics[i];
  return btn(action,art(img)+'<span><b>'+name+'</b>'+text+'</span>'+(action==='buy'?'<strong>'+icon('coin')+'70</strong>':''),'relic',value,action==='view'||(action==='buy'&&s.gold<70)?'disabled':'');
}
function label(text){return '<p class="lead">'+text+'</p>'}
function resources(){
  return label(icon('heart')+' '+s.hp+' / 60　 '+icon('coin')+' '+s.gold+'　 '+icon('deck')+' '+s.deck.length);
}
function screen(title,body,close=true){
  modal.dataset.page=panel||s.phase;
  modal.innerHTML=(close?btn('close','×','close','','aria-label="关闭"'):'')+
    '<h2>'+title+'</h2>'+body;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  modal.querySelector('button')?.blur();
}


const heroArt=[0,27,28,29,30,31,32,33];
const heroNames=['提灯剑士','焰心法师','星盾骑士','青藤猎手','紫影刺客','晨曦祭司','凛霜女巫','铜炉匠师'];
const today=()=>new Date().toLocaleDateString('sv-SE');
const dailySeed=()=>Number(today().replaceAll('-',''));
let bookTab=0, upgraded=false, enemyIndex=0, tradeId;
function drawTitle(){
  const cv=$('#logo'),ctx=cv.getContext('2d');
  ctx.font='900 42px "Microsoft YaHei",sans-serif';
  ctx.fillStyle='#fff';
  for(let i=0;i<4;i++)ctx.fillText('萤火远征'[i],3+i*47,40);
  const pixels=ctx.getImageData(0,0,cv.width,cv.height).data;
  ctx.clearRect(0,0,cv.width,cv.height);
  for(const [pad,down,color] of [[2,2,'#0b0b20'],[1,2,'#9e4420'],[1,1,'#c0722e'],[0,0,null]]){
    for(let i=3;i<pixels.length;i+=4)if(pixels[i]>=105){
      const x=Math.floor(i/4)%cv.width,y=Math.floor(i/(4*cv.width));
      ctx.fillStyle=color||(y<15?'#fffce2':y<25?'#ffeaa2':y<34?'#ffcf68':'#ffaf46');
      ctx.fillRect(x-pad,y-pad+down,1+2*pad,1+2*pad);
    }
  }
}
function home(){
  started=false;paused=false;panel='menu';
  modal.close();
  $('#game').hidden=true;
  const main=$('#home'),run=slot('normal'),trial=slot('daily'),abyss=slot('endless');
  main.hidden=false;
  const resume=run&&!ended(run);
  const entry=(a,img,name,highlight=false,detail='')=>btn(a,icon(img)+'<span>'+name+(detail?'<small>'+detail+'</small>':'')+'</span>'+icon('next'),'entry'+(highlight?' chosen':''));
  main.innerHTML=`<div class="glow"></div><div class="motes"></div>
    <div class="utilities">${btn('medals',icon('star')+'成就','medalBtn')}${tool('help','help','远征指南')}${tool('sound',muted?'mute':'sound',muted?'开启音效':'关闭音效')}</div>
    <section class="titleMenu">
      <h1><canvas id="logo" width="190" height="49" aria-label="萤火远征">萤火远征</canvas></h1>
      <div class="subtitle">${icon('star')} FIREFLY QUEST ${icon('star')}</div>
      <nav>${resume?entry('continue','lantern','继续远征',true,heroNames[run.starter]+' · '+areas[zone(run)]+' · 第 '+run.stage+' 站'):''}
      ${entry('modes','sword','新的远征',!resume)}
      ${entry('endless','star','无尽模式',false,abyss&&!ended(abyss)?heroNames[abyss.starter]+' · 第 '+wave(abyss)+' 战':'')}
      ${entry('daily','fire','每日试炼',false,trial&&!ended(trial)?'进行中 · 第 '+trial.stage+' 战':'')}
      ${entry('book','deck','远征图鉴')}
      ${entry('records','map','远征记录')}</nav>
    </section>
    <div class="version">v3.1　·　无尽星海</div>`;
  drawTitle();
  $('.motes').innerHTML=$('#motes').innerHTML;
  if(storageError)toast('旧存档无法读取，本次不会覆盖');
}
function intentText(f){
  if(f.burn+f.poison+(f===target(s.battle)?s.battle.turret||0:0)>=f.hp)return icon('fire')+(f.id===25&&!f.reborn?'即将复燃':'即将败退');
  if(f.frozen)return icon('star')+'冰封';
  const a=intent(s,f);
  return (a.attack?icon('sword')+'攻击 '+a.damage:'')+
    (a.armor?icon('shield')+'护盾 '+a.armor:'')+(a.boost?icon('star')+'蓄力 +'+a.boost:'')+
    (a.heal?icon('heart')+'吸血 '+a.heal:'')+(a.regen?icon('heart')+'回复 '+a.regen:'');
}
function unit(i){
  const b=s.battle,f=b.foes[i],hero=i<0,duo=b.foes.length>1;
  if(!hero&&!f.hp)return '';
  const hp=hero?s.hp:f.hp,max=hero?60:f.max,shield=hero?b.shield:f.armor;
  const extras=hero?[[b.power,'力量'],[b.counter,'反击'],[b.carry?1:0,'保留'],[b.delay,'蓄能'],[b.echo?1:0,'残影'],[b.turret,'炮台']]:
    [[f.burn,'灼烧'],[f.poison,'毒素'],[f.mark,'标记'],[f.boost,'蓄力']];
  const pic=hero?sprite(heroArt[s.starter]):btn('aim',sprite(f.id),'enemyPic',i,'aria-label="锁定'+monsters[f.id][0]+'"');
  return `<div class="unit ${hero?'hero':'enemy foe'+i+(duo&&i===b.aim?' aimed':'')}">
    <div class="body">${hero?'':btn('enemy',intentText(f),'intent',i)}${pic}</div>
    <div class="info"><div class="name">${hero?heroNames[s.starter]:monsters[f.id][0]}${shield?'<span>'+icon('shield')+shield+'</span>':''}</div>
    <div class="hp"><i style="width:${100*hp/max}%"></i>${icon('heart')}<b>${hp} / ${max}</b></div>
    <div class="statuses">${extras.filter(x=>x[0]).map(([n,t])=>'<em>'+t+' '+n+'</em>').join('')}</div></div></div>`;
}
function render(){
  if(!started)return home();
  $('#home').hidden=true;
  $('#game').hidden=false;
  header();
  $('#arena').dataset.zone=zone(s);
  const b=s.battle;
  $('#field').className=b?.foes.length===2?'duo':'';
  if(b){
    const name=skills[s.starter][0];
    $('#field').innerHTML=unit(-1)+b.foes.map((_,i)=>unit(i)).join('')+
      btn('relics',icon('lantern')+'<span>萤火共鸣</span>'+[0,1,2].map(i=>'<i class="type'+(b.used[i]??'X')+'"></i>').join(''),'combo')+
      btn('skill',art(skills[s.starter][2])+'<span>'+name+' · '+(b.echo?'生效中':b.charge===charges(s)?'就绪':b.charge+'/'+charges(s))+'</span>','skill'+(!b.echo&&b.charge===charges(s)?' ready':''))+
      (living(b).length>1?'<div class="aimHelp">点击敌人切换目标</div>':'')+
      (b.ward?btn('log',b.used.length>=3?'本轮已破除结界':wards[b.ward]+'　共鸣可破','ward'):'');
    board();
  }else{
    $('#field').innerHTML='';
    $('#board').innerHTML='';
  }
  show(panel);
}
const footer=()=>'<div class="footer">'+btn('deck',icon('deck')+' 牌组')+btn('map',icon('map')+' 路线')+btn('home',icon('lantern')+' 主界面')+'</div>';
function modes(infinite=false){
  const run=slot(infinite?'endless':'normal');
  return '<div class="heroes">'+heroNames.map((name,i)=>btn('starter',sprite(heroArt[i])+name,'',i,'aria-pressed="'+(starter===i)+'"')).join('')+'</div>'+
    '<div class="heroDetail"><b>'+starters[starter][0]+' · '+starters[starter][1]+'</b>'+
    btn(infinite?'endlessDeck':'startDeck',icon('deck')+' 起始牌组')+'<br>'+skills[starter][0]+'　'+skills[starter][1]+'</div>'+
    '<div class="difficulties">'+levels.map((name,i)=>btn('new',name+'<small>'+['标准难度','敌攻 +2　生命约 +14%','敌攻 +4　生命约 +28%'][i]+'</small>',i?'':'primary',i)).join('')+'</div>'+
    label(run&&!ended(run)?'选择难度后需要确认替换当前模式的存档。':infinite?'选择起始难度 · 每五战挑战一位首领':'选择难度出发 · 共三章十八站');
}
function records(){
  return '<div class="bests">'+levels.map((name,i)=>'<div>'+name+'<b>'+(s.stats.endlessBest?.[i]||0)+' 战</b></div>').join('')+'</div>';
}
function runesText(){
  return s.endless?blessingText()+label(runes.map(([name],i)=>name+' × '+s.endless.runes[i]).join('　')):'';
}
function blessingText(){
  return '<div class="blessing">'+icon('star')+' '+blessings[zone(s)]+'</div>';
}
function guide(){
  return screen('远征指南',`<article>
   <b>出牌与选敌</b>点击手牌或按 1–8 出牌。点击敌人或按 Q 切换目标，金色光圈表示当前目标。点击敌人头顶查看意图与预计失血。护盾先抵伤，通常在自身下次行动前清空。
   <b>三色共鸣与技能</b>一回合打出任意三种颜色，追加 5 点穿甲伤害，每轮一次，并破除本轮敌人结界。英雄技能开场就绪，使用后每次共鸣充能一格。按 F 查看并发动技能。
   <b>异常状态</b>灼烧与毒素在敌人出手前按层数穿甲，灼烧逐轮减一，毒素不衰减。标记使下一张直接伤害牌每段 +4，打出后减少一层。冰封跳过一次行动。
   <b>留牌与结束回合</b>R 可留一张，占下一轮一个抽牌位。空格结束回合，剩余手牌弃掉，抽空牌库时洗回弃牌。消耗牌每场限用一次。第 7 回合起敌攻每轮增加 2 点。
   <b>旅途</b>路线预告的牌一定出现在战后三选一里。精英与章节首领掉落遗物。奇遇可交换资源，营地能强化或回血。D 查牌组，Esc 暂停或返回。三种模式分别保存。
   <b>无尽模式</b>每轮地图自带一种祝福，点击地图可查看。第 2、5 战后整备，第 5 战后再选一枚可叠加的本局刻印。牌组上限 24 张，满牌后可跳过换金币。按难度分别记录击败的敌方队伍数。
   <b>无尽整备</b>最多携带 8 件遗物，满额后战利品折算为 20 金币，营地可购买新遗物替换旧件。战备补给仅在下一战首回合生效。</article>`+btn('close','知道了','primary'));
}
function catalog(){
  const tabs=['卡牌 · 40','遗物 · 16','敌人 · '+(monsters.length-1)];
  const tabsHtml='<div class="tabs">'+tabs.map((name,i)=>btn('tab',name,i===bookTab?'active':'',i)).join('')+'</div>';
  let body='';
  if(bookTab===0)body=btn('upbook',upgraded?'查看基础版':'查看强化版')+listCards(Array.from({length:40},(_,i)=>i+(upgraded?100:0)));
  if(bookTab===1)body=relics.map((_,i)=>relic(i)).join('');
  if(bookTab===2)body='<div class="bestiary">'+monsters.slice(1).map(([name,hp,seq],i)=>'<div>'+sprite(i+1)+'<b>'+name+' · '+hp+'</b><small>'+traits[i+1]+'</small><small>基础攻击　'+seq.map(row=>row[0]||'蓄势').join(' → ')+'</small></div>').join('')+'</div>';
  screen('远征图鉴',tabsHtml+body);
}
function nodeLabel(node){
  return node.ids?node.ids.map(i=>monsters[i][0]).join('、'):node.kind==='event'?scenes[node.event][0]:nodeNames[node.kind];
}
function timeline(){
  return '<div class="trail">'+s.path.map((row,i)=>{
    const types=row.map(n=>n.kind);
    const name=types.includes('boss')?'fire':types.includes('camp')?'heart':types.includes('shop')?'coin':types.includes('event')?'help':types.includes('elite')?'star':'sword';
    return '<span class="'+(i+1===s.stage?'now':i+1<s.stage?'past':'')+'">'+icon(name)+'</span>';
  }).join('')+'</div>';
}
function routeChoice(node,i){
  const {kind,ids}=node;
  const info=ids?ids.map(id=>icon('heart')+enemyHP(s,id,node)).join('　'):'';
  const artHtml=ids?ids.map(sprite).join(''):art(kind==='shop'?7:scenes[node.event][4]);
  const desc={shop:'用金币交换卡牌或遗物',event:'两种选择，交换资源',elite:s.endless&&s.relics.length===8?'65 金币 · 含遗物折价':'45 金币 · 遗物三选一',pair:'双敌 · 32 金币',fight:ids?traits[ids[0]]:'',boss:ids?traits[ids[0]]:''};
  const drop=node.preview===undefined?null:card(node.preview);
  const preview=drop?'<div class="forecast type'+drop.type+'">'+art(drop.art)+'可选 · '+drop.name+'</div>':'';
  return btn('enter','<small>'+nodeNames[kind]+(node.ward?'　'+wards[node.ward]:'')+'</small><div class="scene">'+artHtml+'</div><b>'+nodeLabel(node)+'</b><span>'+info+'</span><small>'+(s.daily&&kind==='pair'?'双敌 · 依次行动':desc[kind])+'</small>'+preview,'pathCard '+kind,i);
}
function show(page){
  panel=page;
  paused=started&&page==='settings';
  const b=s.battle, trial=slot('daily'), abyss=slot('endless');
  switch(page){
    case 'endless':
      return screen('无尽模式','<div class="portal"><b>无尽星海</b><span>每五战一轮 · 挑战最高纪录</span></div>'+
        records()+label('第 2、5 战后可整备。击败首领，叠加本局刻印。')+
        (abyss&&!ended(abyss)?btn('resumeEndless','继续 · '+heroNames[abyss.starter]+' · 第 '+wave(abyss)+' 战','primary'):'')+
        btn('endlessHero','开始新挑战',abyss&&!ended(abyss)?'':'primary'));
    case 'endlessHero':return screen('选择无尽英雄',modes(true));
    case 'endlessDeck':case 'startDeck':return screen(heroNames[starter]+' · 起始牌组',
      btn('close','返回选角')+listCards(starters[starter][2]));
    case 'replaceEndless':return screen('重新挑战无尽模式？',label('会替换当前无尽进度，最高纪录和其他模式存档保留。')+btn('launchEndless','确认出发','primary')+btn('endless','返回'));
    case 'modes':return screen('选择远征英雄',modes());
    case 'replace':return screen('替换当前远征？',label('原远征的进度将被替换。试炼存档和历史战绩会保留。')+btn('launch','确认出发','primary')+btn('modes','返回选角'));
    case 'daily':{
      const i=dailySeed()%starters.length;
      return screen('每日试炼',label(today()+'　·　'+heroNames[i])+'<div class="trophy">'+sprite(heroArt[i])+'</div>'+
        label('六轮选牌，连续六战。战后恢复 6 点生命，跳过选牌可再回复 9 点。')+
        label('今日技能 · '+skills[i][0]+'　'+skills[i][1])+
        (trial&&!ended(trial)?btn('resumeTrial','继续 '+trial.daily+' 的试炼','primary'):'')+
        btn('tryDaily',trial&&!ended(trial)?'重开今日试炼':'开始试炼',trial&&!ended(trial)?'':'primary'));
    }
    case 'replaceTrial':return screen('替换已有试炼？',label('当前试炼的进度将被替换，普通远征不受影响。')+btn('launchDaily','确认开始','primary')+btn('daily','返回'));
    case 'book':return catalog();
    case 'medals':return screen('远征成就',medals.html()+btn('close','返回','primary'));
    case 'records':
      return screen('远征记录',label('通关 '+s.stats.wins+' 次　战败 '+s.stats.losses+' 次　最高攻克 '+s.stats.best+' 站')+
        label('无尽模式 · 已完成 '+(s.stats.endlessRuns||0)+' 局 · 最高纪录')+records()+
        '<article>'+((s.stats.log||[]).map(r=>'<div class="stop">'+(r.total===0?'无尽':r.win?'胜利':'失利')+' · '+heroNames[r.hero]+' · '+(r.daily?'每日试炼 '+r.daily:levels[r.level])+'<span>'+r.stage+(r.total===0?' 战':'/'+r.total+' 站')+'　'+r.turns+' 回合</span></div>').join('')||label('完成一局后，这里会显示最近 12 场的结果。'))+'</article>');
    case 'help':return guide();
    case 'settings':return screen('远征暂停',resources()+label('进度自动保留，返回主界面后可以继续。')+btn('close','继续战斗','primary')+btn('medals','远征成就')+btn('help','玩法说明')+btn('home','返回主界面'));
    case 'map':return screen(s.endless?'无尽 · 第 '+s.endless.round+' 轮':'远征路线',timeline()+runesText()+'<article>'+s.path.map((row,i)=>
      `<div class="stop ${s.stage===i+1?'here':''}">${i+1}　${s.history[i]?nodeLabel(s.history[i]):row.map(nodeLabel).join(' / ')} <span>${i+1<s.stage?'已通过':i+1===s.stage?'当前':''}</span></div>`).join('')+'</article>');
    case 'deck':return screen(starters[s.starter][0]+'牌组 · '+s.deck.length,resources()+listCards(s.deck)+btn('relics','查看遗物'));
    case 'draw':return screen('抽牌堆 · '+b.draw.length,label('按种类展示，抽取顺序隐藏。')+listCards(b.draw.slice().sort((a,c)=>a-c)));
    case 'discard':return screen('弃牌堆 · '+b.discard.length,label('抽牌堆耗尽时，弃牌会重新洗入。')+listCards(b.discard)+(b.exile.length?label('本场已消耗')+listCards(b.exile):''));
    case 'relics':return screen('随身遗物'+(s.endless?' · '+s.relics.length+' / 8':''),runesText()+label('红色攻击 · 蓝色防御 · 绿色技巧 · 紫色法术')+label('当前三色共鸣 · '+resonance(s)+' 点穿甲伤害')+s.relics.map(i=>relic(i)).join(''));
    case 'swap':return screen('替换一件遗物',relic(tradeId)+label('花费 70 金币购入，选择要舍弃的旧遗物。')+
      s.relics.slice(1).map((v,j)=>relic(v,'swap',j+1)).join('')+btn('close','取消替换'));
    case 'skill':{
      const [name,desc,img]=skills[s.starter];
      return screen(name,'<div class="feature">'+art(img)+'</div>'+label(desc)+label('技能充能 '+b.charge+' / '+charges(s)+'　每次共鸣 +1')+
        btn('cast',b.echo?'残影已生效':'发动技能','primary','',b.echo||b.charge<charges(s)?'disabled':''));
    }
    case 'enemy':case 'log':{
      const f=page==='enemy'?b.foes[enemyIndex]:target(b),[name,,seq]=monsters[f.id];
      const total=living(b).reduce((sum,t)=>sum+intent(s,t).damage,0);
      return screen(name+' · 第 '+b.turn+' 回合',label(intentText(f))+'<article>'+
        seq.map(([hit,armor,power,heal],i)=>`<div class="stop ${(b.turn-1)%seq.length===i?'here':''}">${i+1}　${hit?'攻击 '+hit:''} ${armor?'护盾 '+armor:''} ${power?'蓄力 +'+power:''} ${heal?'吸血 '+heal:''}</div>`).join('')+
        '<b>'+traits[f.id]+'</b>上表为基础循环，头顶为实际数值。蓄力永久增加本场攻击，吸血最多回复实际扣血量。'+
        '<b>结束回合预估</b>敌方总攻击 '+total+'　护盾 '+b.shield+'　预计失血 '+Math.max(0,total-b.shield)+'</article>');
    }
    case 'reserve':return screen('留牌',label('选一张带入下回合，占一个抽牌名额。')+listCards(b.hand,'keep')+(b.keep>=0?btn('keep','取消留牌','',-1):''));
    case 'upgrade':return screen('强化一张牌',label('以下显示强化后的效果，点击确认强化。')+listCards(s.deck,'upgrade'));
    case 'remove':return screen('移除一张牌',label('点击移除，花费 40 金币。至少保留 6 张。')+listCards(s.deck,'remove'));
  }
  const top=resources();
  switch(s.phase){
    case 'battle':modal.close();return;
    case 'route':return screen(areas[zone(s)]+' · 第 '+wave(s)+(s.endless?' 战':' 站'),(s.endless?label('无尽 · 第 '+s.endless.round+' 轮　'+levels[s.level]+'　已胜 '+s.endless.cleared+' 战')+blessingText():'')+timeline()+top+
      '<div class="routes">'+s.path[s.stage-1].map(routeChoice).join('')+'</div>'+footer(),false);
    case 'draft':return screen('试炼轮抽 · '+(7-s.draft.length/3)+' / 6',label(heroNames[s.starter]+' · 选择一张加入牌组')+
      '<div class="grid">'+s.draft.slice(0,3).map(i=>makeCard(i,i,'draft')).join('')+'</div>'+btn('deck','查看牌组')+btn('home','返回主界面'),false);
    case 'reward':return screen('战斗胜利',label((s.prize?'获得 '+s.prize+' 金币　':'')+(s.recovery?'回复 '+s.recovery+' 生命　':'')+(s.endless&&s.deck.length>=24?'已满 24 张，请跳过':'选一张加入牌组'))+
      '<div class="grid">'+s.rewards.map(i=>makeCard(i,i,'take')).join('')+'</div>'+btn('take',s.daily?'跳过 · 回复 9 生命':'跳过 · 获得 15 金币','',-1)+footer(),false);
    case 'gift':return screen('战利品',label('选择一件遗物，本次远征持续生效。')+s.gifts.map(i=>relic(i,'gift')).join('')+footer(),false);
    case 'rune':return screen('首领陨落 · 选择刻印',label('已胜 '+wave(s)+' 战 · 刻印在本次挑战内永久叠加')+
      runes.map(([name,desc,img],i)=>btn('rune',art(img)+'<span><b>'+name+'　'+s.endless.runes[i]+' → '+(s.endless.runes[i]+1)+'</b>'+desc+'</span>','relic',i)).join('')+footer(),false);
    case 'event':{
      const [title,story,one,two,img]=scenes[s.event];
      return screen(title,top+'<div class="feature">'+art(img)+'</div>'+label(story)+
        btn('event',one,'choice',0,canPick(s,0)?'':'disabled')+btn('event',s.event===4&&s.deck.length<=6?'保留牌组，继续出发':two,'choice',1)+footer(),false);
    }
    case 'forge':case 'copy':case 'prune':
      return screen(({forge:'选择强化后的牌',copy:'复制一张牌',prune:'永久移除一张牌'})[s.phase],btn('cancelEvent','返回奇遇')+listCards(s.deck,s.phase),false);
    case 'camp':case 'shop':{
      const camp=s.phase==='camp';
      const trade=!camp||s.legacy||s.endless;
      return screen(camp?'篝火营地':'夜市行商',top+(camp?'<div class="feature">'+art(29)+'</div>'+(s.free?label('免费整备一次，休息与强化二选一。')+btn('rest','休息 · 回复 22','','',s.hp===60?'disabled':'')+btn('upgrade','强化卡牌','','',s.deck.every(c=>c>=100)?'disabled':''):label('整备完成')):'')+
        (s.endless?label('遗物 '+s.relics.length+' / 8'+(s.relics.length===8?'　购买时选择替换':'')):'')+
        (trade?s.shop.filter(i=>!has(s,i)).map(i=>relic(i,'buy')).join(''):'')+
        (s.endless?btn('supply',art(7)+'<span><b>'+(s.provision?'补给已备好':'战备补给')+'</b>下一战首回合 +12 护盾、+1 能量</span><strong>'+icon('coin')+'85</strong>','relic','',s.provision||s.gold<85?'disabled':''):'')+
        (!camp&&s.stock.length?label('卡牌 · 每张 30 金币')+'<div class="grid">'+s.stock.map(c=>makeCard(c,c,'purchase')).join('')+'</div>':'')+
        btn('remove','删牌 · 40 金币','','',s.gold<40||s.deck.length<=6?'disabled':'')+btn('leave',camp&&s.free?'放弃整备并出发':'继续远征','primary')+footer(),false);
    }
    default:if(s.endless)return screen('无尽挑战结束','<div class="trophy">'+sprite(heroArt[s.starter])+'</div>'+
      label(levels[s.level]+' · 击败 '+s.endless.cleared+' 队 · '+s.turns+' 回合')+records()+btn('home','返回主界面','primary')+btn('deck','回顾牌组'),false);
      return screen(s.phase==='won'?'萤火重燃 · 远征胜利':'提灯熄灭 · 远征结束',
      '<div class="trophy">'+sprite(s.phase==='won'?heroArt[s.starter]:target(b).id)+'</div>'+
      label((s.daily?'每日试炼':levels[s.level])+' · 第 '+s.stage+' 站 · '+s.turns+' 回合 · '+s.relics.length+' 件遗物')+
      label('累计通关 '+s.stats.wins+' 次 · 战败 '+s.stats.losses+' 次')+btn('home','返回主界面','primary')+btn('deck','回顾牌组'),false);
  }
}

function flash(selector,value,cls){
  const node=$(selector);
  if(!node)return;
  node.classList.add(cls);
  if(value){
    const num=document.createElement('span');
    num.className='float '+(value>0?'positive':'');
    num.textContent=(value>0?'+':'')+value;
    node.append(num);
    setTimeout(()=>num.remove(),850);
  }
}
function particles(from,to,tone,shield=false){
  if(!from||!to||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const palette={fire:['#fffac1','#ffb024','#ff5222'],poison:['#f6ffab','#7eff6c','#1fd49b'],
    ice:['#fff','#9bedff','#358eff'],star:['#fff4c6','#ffbc40','#ff7cd6'],arcane:['#fff','#e886ff','#844dff']};
  const size=Math.min(7,Math.max(3,innerWidth/220));
  const x=to.x+to.width/2,y=to.y+to.height*.55;
  const dx=from.x+from.width/2-x,dy=from.y+from.height*.52-y;
  const count=shield?24:14;
  for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count,r=to.height*(shield ? .62 : .23+Math.random()*.45);
    const ex=r*Math.cos(angle),ey=r*Math.sin(angle);
    const dot=document.createElement('i');
    dot.className='spark';
    dot.style.cssText='left:'+x+'px;top:'+y+'px;width:'+size+'px;height:'+size+'px;color:'+palette[tone][i%3];
    document.body.append(dot);
    const path=shield?[[ex*.45,ey*.45],[ex,ey],[ex,ey-size*3]]:
      [[dx,dy],[dx*.55+ex*.18,dy*.5-to.height*.28+ey*.18],[0,0],[ex,ey]];
    const animation=dot.animate(path.map(([a,b],j)=>({transform:'translate('+Math.round(a)+'px,'+Math.round(b)+'px)',opacity:j===path.length-1?0:1})),
      {duration:shield?440:340,delay:i*4,easing:'steps(16)',fill:'both'});
    animation.onfinish=animation.oncancel=()=>dot.remove();
  }
}
function battleAction(a,i){
  if(busy||s.phase!=='battle'||(panel&&a!=='cast'))return;
  const b=s.battle,hp=s.hp,shield=b.shield,old=b.foes.map(f=>f.hp);
  const attacks=b.foes.map(f=>intent(s,f).attack);
  const hero=$('.hero .sprite').getBoundingClientRect();
  const enemies=b.foes.map((_,j)=>$('.foe'+j+' .sprite')?.getBoundingClientRect());
  const aim=b.aim;
  let effect='guard',tone='',all=false,times=1,self=false;
  if(a==='end'){
    endTurn(s);
    effect=s.hp<hp?'hit':'guard';
    sound(s.hp<hp?'hurt':'shield');
  }else if(a==='cast'){
    if(!useSkill(s))return;
    sound('combo');effect='cast';
    tone=['star','fire','ice','poison','arcane','star','ice','fire'][s.starter];all=[1,6].includes(s.starter);self=[0,2,4,7].includes(s.starter);
  }else{
    if(b.hand[i]===undefined)return;
    const move=playCard(s,i);
    if(!move)return toast(card(b.hand[i],s).cost>b.energy?'能量不足':'生命不足');
    const {combo,e}=move;
    sound(combo?'combo':e.hit?'hit':e.shield?'shield':'draw');
    if(combo)toast('萤火共鸣　穿甲 +'+resonance(s));
    effect=e.hit?'lunge':e.shield?'guard':'cast';
    tone=e.burn||e.double?'fire':e.poison||e.venom?'poison':e.freeze||e.shield?'ice':combo?'star':e.hit?'arcane':'star';
    all=e.all;times=e.times||1;self=!(e.hit||e.poison||e.mark||e.freeze||e.burn||combo);
  }
  panel='';
  render();
  if(s.phase==='battle'){
    if(a==='end'){
      attacks.forEach((hit,j)=>{if(hit)particles(enemies[j],hero,s.hp<hp?'fire':'ice')});
    }else if(self)particles(hero,hero,tone,true);
    else enemies.forEach((to,j)=>{if(all||j===aim)particles(hero,to,tone)});
  }
  flash('.hero',s.hp-hp||(a==='end'?0:b.shield-shield),effect);
  b.foes.forEach((f,j)=>{
    if(a==='end'&&attacks[j])flash('.foe'+j,f.hp-old[j],'lunge');
    else if(f.hp!==old[j]){
      flash('.foe'+j,f.hp-old[j],'hit');
      if(times>1)$('.foe'+j)?.classList.add('multi');
    }
  });
  if(!living(b).length)sound('win');
  busy=true;
  actionTimer=setTimeout(()=>busy=false,a==='end'?300:130);
  save();
}
function startRun(mode,resume){
  const stats=s.stats;
  if(resume)s=slot(mode);
  else if(mode==='endless')s=newEndless(level,stats,undefined,starter);
  else if(mode==='daily')s=newRun(0,stats,dailySeed(),dailySeed()%starters.length,today());
  else s=newRun(level,stats,undefined,starter);
  slots[mode]=s;
  started=hasSave=true;
  panel='';
  render();save();
}
let level=0;
function act(a,i){
  if(destroyed)return;
  if(['play','end','cast'].includes(a))return battleAction(a,i);
  if(a==='sound'){
    muted=!muted;
    try{localStorage.setItem(id+'-mute',muted?'1':'0')}catch{}
    if(started)header();else home();
    sound('tap');return;
  }
  sound('tap');
  if(a==='home'){save();return home()}
  if(a==='close'&&(panel==='endlessDeck'||panel==='startDeck'))return show(panel==='endlessDeck'?'endlessHero':'modes');
  if(a==='close')return started?show(''):home();
  if(a==='continue')return startRun('normal',true);
  if(a==='resumeTrial')return startRun('daily',true);
  if(a==='resumeEndless')return startRun('endless',true);
  if(a==='starter'){starter=i;return show(panel)}
  if(a==='tab'){bookTab=i;return catalog()}
  if(a==='upbook'){upgraded=!upgraded;return catalog()}
  if(a==='enemy')enemyIndex=i;
  if(a==='new'){
    level=i;
    const mode=panel==='endlessHero'?'endless':'normal';
    if(slot(mode)&&!ended(slot(mode)))return show(mode==='normal'?'replace':'replaceEndless');
    return startRun(mode,false);
  }
  if(a==='tryDaily'&&slot('daily')&&!ended(slot('daily')))return show('replaceTrial');
  if(a==='launchEndless')return startRun('endless',false);
  if(['launch','tryDaily','launchDaily'].includes(a))return startRun(a==='launch'?'normal':'daily',false);
  if(a==='buy'&&s.endless&&s.relics.length===8){tradeId=i;return show('swap')}
  if(['take','enter','rest','buy','leave','gift','keep','aim','purchase','draft','event','cancelEvent','copy','prune','forge','rune','supply','swap'].includes(a)||(['upgrade','remove'].includes(a)&&Number.isInteger(i))){
    if(a==='swap')choose(s,'buy',tradeId,i);
    else choose(s,a,i);
    panel='';render();save();return;
  }
  show(a);
}
function click(ev){
  const button=ev.target.closest('button[data-action]');
  if(button&&!button.disabled)act(button.dataset.action,button.dataset.i===''?null:Number(button.dataset.i));
  else if(ev.target===modal&&panel){
    const r=modal.getBoundingClientRect();
    if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)act('close');
  }
}
function keydown(ev){
  if(ev.altKey||ev.ctrlKey||ev.metaKey||ev.repeat||destroyed)return;
  if(ev.key==='Escape'){
    ev.preventDefault();
    if(panel&&panel!=='menu')act('close');
    else if(started&&!modal.open)act('settings');
    return;
  }
  if(!started||modal.open||s.phase!=='battle')return;
  const k=ev.key.toLowerCase();
  if(ev.code==='Space'){ev.preventDefault();act('end')}
  else if(/^[1-8]$/.test(k))act('play',Number(k)-1);
  else if(k==='d')act('deck');
  else if(k==='r'&&s.battle.hand.length)act('reserve');
  else if(k==='f')act('skill');
  else if(k==='q'&&living(s.battle).length>1)act('aim',1-s.battle.aim);
}
document.addEventListener('click',click);
document.addEventListener('keydown',keydown);
modal.addEventListener('cancel',e=>e.preventDefault());
$('#motes').innerHTML=Array.from({length:38},()=>`<i style="left:${Math.random()*100}%;top:${Math.random()*78+12}%;animation-delay:-${Math.random()*7}s"></i>`).join('');
window.GameAPI={
  id,version:'3.1.0',loadError:storageError?'无法识别这份远征记录。':'',getSave:packet,getState:()=>({state:state()}),
  getAchievements:medals.list,showAchievements:()=>show('medals'),
  start(){
    if(started||destroyed)return;
    const run=hasSave&&!ended(s)?s:Object.values(slots).find(r=>!ended(r));
    if(run)startRun(modeOf(run),true);
    else home();
  },
  pause(){
    if(started&&!modal.open)show('settings');
    audio?.suspend();
  },
  resume(){if(paused&&started)show('')},
  destroy(){
    destroyed=true;
    document.removeEventListener('click',click);
    document.removeEventListener('keydown',keydown);
    clearTimeout(toastTimer);clearTimeout(actionTimer);
    audio?.close();document.getAnimations().forEach(a=>a.cancel());
  }
};
home();
