'use strict';

((V,B)=>{
  const $=s=>document.querySelector(s);
  const game=$('#game'),screen=$('#screen'),tools=$('#tools'),modal=$('#modal'),surf=$('#surf');
  const {picture:pic,glyph}=Art;
  const {crew,units,stages,relics,route}=V;
  const slot='paw-fleet:save:1',config='paw-fleet:options:1';
  const id='paw-fleet';
  const station=window.frameElement?.hasAttribute('data-arcade') && parent.Arcade;
  let s=null,page='title',dialog='',busy=false,mode='auto',focus=-1,inspect='',view=null;
  let manualPage=0,fishing=null,noticeTimer,saveWarning=false,lastFrame=0;
  function read(key) {
    try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
  }
  const prefs={sound:true,fast:false,hard:false,...read(config)};
  s=station?station.load(id):read(slot);
  if(s&&(!Array.isArray(s.run?.path)||!['fight','port','route','finish'].includes(s.page))) {
    if(station) {
      window.GameAPI={id,loadError:'无法识别这份航程记录。'};
      return;
    }
    s=null;
  }
  if(s&&!s.stats) s.stats=V.record(s.run);
  const medals=awardBook(id,[
    ['battles','出海第一战',1,'赢下第一场海战'],
    ['wins','重燃灯塔',1,'击败黑潮王座的提督'],
    ['volley','甲板清道夫',3,'同一场胜利中推落海盗 3 名'],
    ['fish','不空军',15,'累计在码头钓上 15 条鱼'],
    ['sunk','海浪搭档',25,'在获胜的海战中累计推落 25 名敌人'],
    ['visited','海图全收录',8,'跨航程攻克主线的 8 张不同甲板'],
    ['clean','一帆风顺',1,'不重试任何一战，打通五战航线'],
    ['storm','风暴领航员',1,'在风暴难度打通五战航线'],
    ['returns','三度凯旋',3,'完成 3 次独立的五战航程'],
    ['deep','越过海平线',15,'同一次远海航程赢下 15 战']
  ],()=>{
    if(!s) return {};
    const stats=s.stats;
    return {...stats,returns:stats.wins,visited:stats.visited.length};
  });
  medals.sync(true);
  const deep=()=>s.run.depth!==undefined;
  function achievements() {
    popup('medals','<h2>航海勋章</h2>'+medals.html()+btn('close','返回','bevel gold wide'),'medals');
  }
  function write(key,value) {
    try{localStorage.setItem(key,JSON.stringify(value));}catch{
      if(!saveWarning) {saveWarning=true;notice('浏览器未允许存档，本次进度只能保留到关闭页面。');}
    }
  }
  function save() {
    medals.sync();
    if(station) window.dispatchEvent(new Event('game:state'));
    else write(slot,s);
  }
  function getSave() {
    if(!s) return null;
    const place=s.battle?`${V.stage(s.battle.stage).name} · 第 ${s.battle.turn} 回合`:
      s.page==='finish'?'凯旋归港':s.page==='port'?'小鱼补给港':'选择航线';
    return {data:structuredClone(s),summary:`${s.run.hard?'风暴':'普通'} · ${place} · ${deep()?'远海 '+s.run.depth+' 战':'已胜 '+s.run.path.length+' 战'}`,resumable:true};
  }
  function settings() {write(config,prefs);}
  function notice(text) {
    const el=$('#toast');
    clearTimeout(noticeTimer);el.textContent=text; el.classList.add('visible');
    noticeTimer=setTimeout(()=>el.classList.remove('visible'),2400);
  }
  const tracks={port:new Audio('assets/port.mp3'),battle:new Audio('assets/battle.mp3')};
  for(const song of Object.values(tracks)) {song.volume=.32;song.loop=true;}
  let started=false,ctx;
  function music() {
    const track=page==='fight'&&s.battle.result!=='won'?'battle':'port';
    for(const [key,song] of Object.entries(tracks)) {
      if(!started||!prefs.sound||document.hidden||key!==track) song.pause();
      else if(song.paused) song.play().catch(()=>{});
    }
  }
  function unlock() {
    if(started) return;
    started=true;
    if(window.AudioContext) ctx=new AudioContext();
    music();
  }
  const events=new AbortController();
  const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
  listen(document,'pointerdown',unlock);
  listen(document,'visibilitychange',music);
  const clips={};
  for(const name of ['blade','cannon','crash','tide']) clips[name]=new Audio(`assets/${name}.mp3`);
  function sound(name) {
    if(!prefs.sound||document.hidden) return;
    if(clips[name]){
      const a=clips[name];
      a.currentTime=0;a.volume=name==='tide'?.63:.46;
      a.play().catch(()=>{});
    } else if(ctx) {
      const osc=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime;
      const [from,to,len]=({step:[210,82,.09],coin:[1190,1840,.16],select:[530,805,.07],no:[150,65,.1],undo:[458,185,.11]})[name]||[440,730,.06];
      osc.type=name==='step'?'sine':'triangle';
      osc.frequency.setValueAtTime(from,t);osc.frequency.exponentialRampToValueAtTime(to,t+len);
      gain.gain.setValueAtTime(.075,t);gain.gain.exponentialRampToValueAtTime(.001,t+len);
      osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(t+len);
    }
  }

  const btn=(act,html,cls='',extra='')=>`<button type="button" data-do="${act}" class="${cls}" ${extra}>${html}</button>`;
  const tool=(act,name,title,cls='')=>btn(act,glyph(name),'tool bevel '+cls,`title="${title}" aria-label="${title}"`);
  const gold=n=>`<span class="money">${pic('coin')}<b>${n}</b></span>`;
  const padded=n=>String(n).padStart(2,'0');
  const bgName=idx=>['sea','port','storm'][idx];
  function backdrop(key) {
    clearTimeout(noticeTimer);$('#toast').classList.remove('visible');
    game.dataset.scene=page;
    $('#scenery').style.backgroundImage=`url("assets/${key}.png")`;
  }
  function toolbar(){
    const title=page==='title',fight=page==='fight';
    tools.innerHTML=(title||page==='finish'?btn('medals','★ 成就','tool bevel medal-button'):'')
      +(fight?tool('fast','speed',prefs.fast?'恢复常速':'加速战斗',prefs.fast?'lit':''):'')
      +(!title?tool('help','help','战术手册 [H]'):'')
      +tool('sound',prefs.sound?'sound':'mute',prefs.sound?'关闭声音 [M]':'开启声音 [M]')
      +(document.fullscreenEnabled||station?.fullscreen?tool('full','full','切换全屏 [F]','full'):'')
      +(!title&&page!=='finish'?tool('pause','pause','暂停 [Esc]'):'');
  }
  function close() {
    dialog='';modal.hidden=true;modal.innerHTML='';
    game.classList.remove('modal-open');
  }
  function popup(name,content,style='',closable=true) {
    dialog=name;modal.hidden=false;game.classList.add('modal-open');
    modal.innerHTML=`<section class="window panel ${style}" role="dialog" aria-modal="true">${closable?tool('close','close','关闭','corner-close'):''}${content}</section>`;
    const first=modal.querySelector('button:not(.corner-close):not([disabled])');
    if(first) first.focus({preventScroll:true,focusVisible:false});
  }
  function title(){
    page='title';busy=false;close();backdrop('cover');toolbar();music();
    const resume=!!s;
    screen.innerHTML=`<div class="title-menu ${resume?'resuming':''}">
      <h1><img id="logo" src="assets/logo.png" alt="猫爪舰队 · Paw Fleet" draggable="false"></h1>
      <div class="title-actions">
        ${resume?btn('continue',`${glyph('play')}${s.page==='finish'?'继续远航':'继续航程'}`,'gold bevel major')+
          btn('new',`${glyph('plus')}新的航程`,'bevel major'):
          btn('new',`${glyph('play')}扬帆起航`,'gold bevel major')}
        ${btn('help',`${glyph('book')}战术手册`,'bevel major')}
        ${resume?`<span class="mode-label">${s.run.hard?'风暴':'普通'}航线 · ${s.page==='finish'?'凯旋归港':s.page==='fight'?V.stage(s.battle.stage).name:deep()?'远海 '+s.run.depth+' 战':'补给港'}</span>`:
          btn('difficulty',`${glyph('next')}<span>${prefs.hard?'风暴航线':'普通航线'}</span>${glyph('next')}`,'mode-label','title="切换难度"')}
      </div></div>`;
  }
  function newRun(hard) {
    const run=V.create(hard);
    s={run,stats:s?.stats||V.record(run),page:'fight'};
    startBattle('bay');
  }
  function startBattle(key) {
    s.battle=B.create(s.run,key);
    s.hero='A';s.history=[];s.page='fight';s.shop=null;
    save();showPage();
  }
  function showPage() {
    page=s.page;busy=false;focus=-1;mode='auto';inspect='';fishing=null;
    close();toolbar();music();
    if(page==='fight') fight();
    if(page==='port') port();
    if(page==='route') routes();
    if(page==='finish') finishPage();
  }
  function actor() {return B.byId(s.battle,s.hero);}
  function activeHero() {
    const cats=B.alive(s.battle,'cat');
    return crew.map(id=>cats.find(u=>u.id===id)).find(u=>u&&!u.acted)||cats.find(u=>!u.moved)||cats[0];
  }
  function infoMoney() {
    return btn('bag',`${gold(s.run.coins+(page==='fight'?s.battle.loot:0))}<span class="bag-art">${pic('compass')}${s.run.items.length}</span>`,'bevel bag','title="查看船舱与航程" aria-label="船舱与航程"');
  }
  function fight() {
    const b=s.battle,d=V.stage(b.stage);
    backdrop(bgName(d.bg));
    screen.innerHTML=`<div class="battle-layout">
      <header class="battle-top"><div class="stage panel">
         ${pic('flag')}<span class="stage-count">${deep()?'∞ '+(s.run.depth+1):padded(s.run.path.length+1)+'<small> / 05</small>'}</span>
         <div><h2>${d.name}</h2><span>${V.goals[d.kind]}</span></div>
      </div><div class="round panel" id="round"></div><div id="purse">${infoMoney()}</div></header>
      <div class="field">
        <canvas id="deck" width="1000" height="650" tabindex="0" role="application" aria-label="八列六行战斗甲板，方向键移动光标，回车确认"></canvas>
        <div id="hint" class="panel hint" role="status"></div>
      </div><aside id="orders" class="panel orders"></aside>
    </div>`;
    $('#deck').addEventListener('pointermove',hoverBoard);
    $('#deck').addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!busy&&focus>=0){focus=-1;updateView();}});
    $('#deck').addEventListener('click',e=>{
      if(busy) Board.finish();
      else if(!held) pressCell(Board.locate($('#deck'),e));
    });
    $('#deck').addEventListener('contextmenu',e=>{e.preventDefault();if(!held&&e.pointerType!=='touch')cancelAim();});
    $('#orders').addEventListener('pointerover',e=>{
      const button=e.target.closest('button:not(:disabled)');
      if(e.pointerType==='mouse'&&button&&!busy&&!dialog)previewButton(button.dataset.do);
    });
    $('#orders').addEventListener('pointerout',e=>{
      if(e.pointerType==='mouse'&&!busy&&!dialog)updateView();
    });
    updateFight();
    if(b.result) result();
  }

  function abilities(b,u) {
    const id=u.id,n=B.power(b,u),d=units[id];
    const basic={A:`相邻 · ${n} 伤害，推 1 格`,G:`射程 5 · ${n} 伤害`,M:`射程 4 · ${n} 伤害，拉 2 格`};
    const special={A:`周围八格 · ${n} 伤害并击退`,G:`射程 5 · 中心 ${n+1}，四邻 ${n}`,M:`全队回血 ${B.heal(b)}，护盾 +1`};
    const left=u.wait?`还需 ${u.wait} 回合`:u.used?'本场已用':id==='M'?'每场一次':B.cd(b,u)===1?'每回合':`每 ${B.cd(b,u)} 回合`;
    return [
      ['basic',d.basic,{A:'sword',G:'gun',M:'wave'}[id],basic[id],'Q',''],
      ['special',d.special,{A:'wind',G:'bomb',M:'drop'}[id],special[id],'W',left],
      ['guard','架盾','shield','护盾 +3，近身反击一次','E','']
    ];
  }
  function orders(){
    const b=s.battle,u=actor(),d=units[u.id];
    const portraits=crew.map((id,i)=>{
      const v=B.byId(b,id);
      return btn('pick-'+id,`<span class="shortcut">${i+1}</span>${pic(units[id].art,'crew-art')}<span class="hp-mini"><i style="width:${v.hp/v.max*100}%"></i></span>
        <span class="portrait-name">${v.hp?units[id].name:'倒下'}${v.acted&&v.hp?glyph('check'):''}</span>
        <span class="portrait-hp">${v.hp} / ${v.max}</span>`,
        `portrait ${id===s.hero?'selected':''} ${v.acted?'spent':''}`,`title="${units[id].name}　生命 ${v.hp}/${v.max}　${v.acted?'已出手':'可出手'}" ${!v.hp?'disabled':''}`);
    }).join('');
    const actions=abilities(b,u).map(([key,name,icon,desc,hot,extra])=>{
      const unavailable=u.acted||(key==='special'&&(u.used||u.wait));
      return btn(key,`${pic(icon)}<span class="ability-info"><b>${name} ${extra?`<small>${extra}</small>`:''}</b><em>${desc}</em></span><kbd>${hot}</kbd>`,
        `ability ${mode===key?'arming':''}`,unavailable?'disabled':'');
    }).join('');
    const ready=b.charge===4;
    const empty=B.alive(b,'cat').every(v=>v.acted);
    $('#orders').innerHTML=`<div class="crew">${portraits}</div>
      <div class="identity"><strong>${d.name}</strong><small>${d.role}</small><span>${pic('heart')}${u.hp}<small> / ${u.max}</small>${u.shield?'　+'+u.shield:''}</span></div>
      <div class="action-state">${btn('move',`${pic('boot')}${u.moved?'已移动':`移动 ${B.speed(b,u)} 格`}`,`${mode==='move'?'arming':''}`,u.moved?'disabled':'')}
      <span class="${u.acted?'spent':''}">${pic('sword')}${u.acted?'已出手':'可出手'}</span></div>
      <div class="skills">${actions}</div>
      ${btn('ship',`${pic('cannon')}<span class="ability-info"><b>舰炮齐射 <small>${ready?'就绪':`${b.charge} / 4`}</small></b>
        <span class="charge">${[1,2,3,4].map(i=>`<i class="${b.charge>=i?'on':''}"></i>`).join('')}</span></span><kbd>R</kbd>`,`ability ship ${ready?'charged':''} ${mode==='ship'?'arming':''}`,'title="追击或击败敌人充能，满 4 格免费开炮"')}
      <div class="turn-controls">${btn('undo',`${glyph('back')}撤销`,'bevel',s.history.length?'title="撤销上一步 [Z]"':'disabled')}${btn('end',`结束回合${glyph('next')}`,`bevel gold ${empty?'pulse':''}`,'title="结束回合 [空格]"')}</div>`;
  }
  function updateFight() {
    const b=s.battle;
    const limit=['hunt','guard'].includes(V.stage(b.stage).kind);
    const turn=`<span>第 <b>${b.turn}</b> 回合</span>`;
    const phase=limit?`剩 ${5-b.turn} 回合`:b.rage?'提督暴怒':b.turn>=6?'敌方狂暴':'我方行动';
    $('#round').innerHTML=`${turn}<em class="${b.rage||b.turn>=6||limit&&b.turn===4?'enemy':''}">${phase}</em>`;
    $('#purse').innerHTML=infoMoney();
    orders();updateView();
  }
  function resolve(p) {
    if(p<0) return '';
    if(mode==='special'||mode==='ship') return view.targets.includes(p)?mode:'';
    if(mode!=='move'&&view.targets.includes(p))return 'basic';
    if(mode!=='basic'&&view.moves.includes(p))return 'move';
    return '';
  }
  function updateView() {
    if(page!=='fight'||busy) return;
    const b=s.battle,u=actor(),aiming=mode==='special'||mode==='ship';
    const moves=mode==='auto'||mode==='move'?B.targets(b,u,'move'):[];
    const targets=mode==='move'?[]:B.targets(b,u,aiming?mode:'basic');
    const hovered=B.at(b,focus);
    view={hero:s.hero,focus,aiming,moves,targets,area:[],inspect:!aiming&&hovered?.side==='foe'?hovered.id:inspect,threat:B.threats(b)};
    const action=resolve(focus);
    if(action) {
      view.preview=B.preview(b,s.hero,action,focus);
      view.inspect='';
      if(view.preview&&action!=='move') {
        view.area=B.area(u,action,focus);
        view.prior=view.threat;
        view.threat=B.threats(view.preview.next);
      }
    }
    $('#deck').style.cursor=action||hovered?'pointer':'default';
    hint(hovered,action);
  }
  function endForecast() {
    const b=s.battle,next=structuredClone(b);
    const events=B.end(next);
    const losses=b.units.filter(v=>v.hp>0&&(v.side==='cat'||v.type==='$')).map(u=>{
      const hp=B.byId(next,u.id).hp;
      return hp===u.hp?'':units[u.type].name+(hp?' −'+(u.hp-hp):' 倒下');
    }).filter(Boolean);
    let text=losses.join('，')||'我方不会受伤。';
    if(next.result==='won')text='可赢下本战。';
    if(next.result==='lost')text='本回合将失守，'+next.reason+'。';
    return {next,events,text};
  }
  function previewButton(key) {
    const u=actor(),b=s.battle;
    if(key==='end') {
      const forecast=endForecast();
      view={hero:s.hero,moves:[],targets:[],area:[],threat:B.threats(b),preview:forecast,endForecast:true};
      $('#hint').innerHTML=`${pic('flag')}<b>若现在结束</b><span>${forecast.text}</span>`;
    } else if(key==='special'&&u.id!=='G') {
      const pre=B.preview(b,u.id,'special',u.pos);
      if(!pre)return;
      const area=pre.events[0].cells;
      view={hero:s.hero,moves:[],targets:[],area,threat:B.threats(pre.next),prior:B.threats(b),preview:pre};
      if(u.id==='A')hint(null,'special');
      else $('#hint').innerHTML=`${pic('drop')}<b>甘霖</b><span>所有存活船员恢复 ${B.heal(b)} 点生命，并获得 1 点护盾。本战限用一次。</span>`;
    } else return false;
    return true;
  }
  function hint(hovered,action) {
    const b=s.battle,u=actor(),d=V.stage(b.stage),watch=hovered||B.byId(b,inspect);
    let icon='compass',tag='',text='';
    if(view.preview) {
      const {next,events}=view.preview;
      const after=B.byId(next,u.id);
      if(action==='move') {
        icon='boot';tag='移动预览';
        const threat=view.threat.get(focus)||[];
        const n=threat.reduce((sum,id)=>sum+B.hurtBy(b,B.byId(b,id)),0);
        text=n?`这里会遭到 ${n} 点攻击，当前护盾 ${u.shield}。`:`到达后${after.acted?'本回合行动完毕。':`可以攻击 ${B.targets(next,after,'basic').length} 个目标。`}`;
      } else {
        tag=action==='ship'?'舰炮齐射':units[u.type][action];
        icon=action==='ship'?'cannon':abilities(b,u)[action==='basic'?0:1][2];
        const lost=events.filter(e=>e.kind==='hit').map(e=>e.tag).filter(k=>k==='追击'||k==='爆炸'||k==='碰撞');
        if(events.some(e=>e.kind==='boom'))lost.push('引爆');
        if(events.some(e=>e.kind==='slide'))lost.push('移位');
        const details=b.units.filter(v=>v.hp>B.byId(next,v.id).hp).map(v=>{
          const n=B.byId(next,v.id);
          return units[v.type].name+(n.hp?' −'+(v.hp-n.hp):events.some(e=>e.kind==='fall'&&e.id===v.id)?' 落海':' 击破');
        });
        const hits=details.length>3?`命中 ${details.length} 个目标，击败 ${next.kills-b.kills} 个敌人`:details.join('，');
        const allies=b.units.filter(v=>v.side==='cat'&&B.byId(next,v.id).hp<v.hp);
        text=(lost.length?[...new Set(lost)].join(' · ')+'　':'')+hits;
        if(allies.length) text='小心误伤！'+details.filter(d=>allies.some(v=>d.startsWith(units[v.id].name))).join('，')+'　·　其余伤害见甲板';
      }
    } else if(mode==='special'||mode==='ship'){
      icon=mode==='ship'?'cannon':'bomb'; tag=mode==='ship'?'舰炮齐射':'开花弹';
      text=`点金框格作为中心，${mode==='ship'?`全图 ${B.cannon(b)} 伤害，不耗行动`:'射程 5 格'}。再点技能取消。`;
    } else if(watch&&watch.side!=='cat') {
      icon=units[watch.type].art;
      tag=units[watch.type].name+'　'+watch.hp+'/'+watch.max;
      text=(watch.elite?'头目免疫位移。':'')+units[watch.type].desc;
    } else if(hovered?.side==='cat'){
      icon=units[hovered.type].art;tag=units[hovered.type].name;
      text=`${hovered.moved?'已移动':'可移动'} · ${hovered.acted?'已出手':'可出手'}　${hovered===u?'当前选中':'点击切换船员'}`;
    } else if(focus>=0&&!B.dry(b,focus)){
      icon='wave';tag='甲板缺口';text='将普通敌人推入水中，可以直接击败它。';
    } else if(mode==='basic'||mode==='move') {
      tag=mode==='move'?'选择落点':units[u.id].basic;
      text=mode==='move'?'点击青色格子移动，留意红色预警。':'点击带金色四角的目标。再次点击技能返回。';
    } else if(b.turn===1&&!s.history.length){
      tag=V.kinds[d.kind];text=d.intro;
    } else if(B.alive(b,'cat').every(v=>v.acted)){
      tag='全员已出手';text='还可以移动，避开红格后结束回合。';
    } else if(u.acted) {
      tag='接力行动';text='点另一只猫切换船员，或移动到安全格。';
    } else if(b.charge===4){
      icon='cannon';tag='舰炮已就绪';text='点击舰炮齐射即可免费轰击十字五格。';
    } else {
      tag='轮到你了';text='青格可移动，红格会受击。点敌人普攻，点头像换人。';
    }
    $('#hint').innerHTML=`${pic(icon)}<b>${tag}</b><span>${text}</span>`;
  }

  function hoverBoard(e) {
    if(busy||dialog||e.pointerType==='touch')return;
    const p=Board.locate($('#deck'),e);
    if(focus!==p){focus=p;updateView();}
  }
  function choose(id) {
    if(!B.byId(s.battle,id)?.hp)return;
    s.hero=id;cancelAim();sound('select');save();
  }
  function cancelAim() {
    if(busy||dialog||page!=='fight')return;
    inspect='';focus=-1;mode='auto';orders();updateView();
  }
  function pressCell(p) {
    if(busy||dialog)return;
    if(p<0) {cancelAim();return;}
    const b=s.battle,v=B.at(b,p);
    if(v?.side==='cat'&&mode!=='special'&&mode!=='ship'){choose(v.id);return;}
    focus=p;updateView();
    const act=resolve(p);
    if(act&&view.preview) {applyAction(act,p);return;}
    if(mode==='special'||mode==='ship'){
      notice('让十字范围覆盖敌人或木箱、火药桶。');sound('no');return;
    }
    if(v){
      inspect=v.id;updateView();
      if(v.side==='foe'&&!actor().acted) notice(mode==='move'?'再次点移动，返回普攻。':'超出普攻范围，先移动靠近或换一名船员。');
      return;
    }
    if(!B.dry(b,p)) notice('这里是海水，无法落脚。');
    else if(actor().moved)notice('本回合已移动，点其他船员切换。');
    else notice(mode==='basic'?'选择金色四角标出的目标。':'请选择青色的可达格。');
  }
  function arm(key) {
    const b=s.battle,u=actor();
    if(mode===key){cancelAim();return;}
    const options=B.targets(b,u,key);
    if(!options.length){
      sound('no');
      if(key==='ship')notice('追击或击败敌人可充能。集满 4 格后免费开炮。');
      else if(key==='move')notice('目前无法再移动。');
      else if(u.acted)notice('已经出手，换一名船员吧。');
      else if(key==='special'&&(u.wait||u.used))notice(u.used?'本场已用过甘霖。':`还需冷却 ${u.wait} 回合。`);
      else notice('范围内没有目标，先试试移动。');
      return;
    }
    if(key==='guard'||(key==='special'&&u.id!=='G')){applyAction(key,u.pos);return;}
    focus=-1;inspect='';mode=key;sound('select');orders();updateView();
  }
  function applyAction(action,p) {
    const b=s.battle;
    if(busy||b.result)return;
    const ending=action==='end';
    const before=structuredClone(b);
    const ev=ending?B.end(b):B.act(b,s.hero,action,p);
    if(!ev)return;
    if(ending)s.history=[];
    else s.history.push({b:before,hero:s.hero});
    const unit=actor();
    if(!b.result && (ending||!unit.hp||(unit.acted&&unit.moved))) s.hero=activeHero().id;
    save();
    mode='auto';inspect='';focus=-1;busy=true;
    $('#orders').classList.add('locked');
    if(ending) {
      $('#round').innerHTML=`<span>第 <b>${before.turn}</b> 回合</span><em class="enemy">敌方行动</em>`;
      $('#hint').innerHTML=`${pic('flag')}<b>敌方行动</b><span>点击甲板可加速跳过动画。</span>`;
    }
    Board.play(ending?before:structuredClone(before),ev,prefs.fast?2.4:1,sound,attack=>{
      const d=units[attack.type];
      $('#hint').innerHTML=`${pic(d.art)}<b>${d.name} · ${d.attack}</b><span>威力 ${attack.n}　·　点击甲板跳过</span>`;
    },()=>{
      busy=false;$('#orders').classList.remove('locked');updateFight();
      if(b.result) result();
    });
  }
  function undo() {
    const last=s.history.pop();
    if(!last)return;
    close();s.hero=last.hero;s.battle=last.b;mode='auto';focus=-1;inspect='';
    sound('undo');updateFight();music();save();
  }
  function endTurn() {
    const unused=B.alive(s.battle,'cat').filter(u=>!u.acted);
    if(!unused.length) {applyAction('end');return;}
    popup('end',`<h2>结束本回合？</h2><p>${unused.map(v=>units[v.id].name).join('、')}还没出手。可以先攻击或架盾，结束后就无法撤销。</p><p class="forecast">预计　${endForecast().text}</p>
      <div class="row">${btn('close','继续行动','bevel')}${btn('confirm-end','结束回合','bevel gold')}</div>`,'small');
  }
  function result() {
    clearTimeout(noticeTimer);$('#toast').classList.remove('visible');
    const b=s.battle,won=b.result==='won',last=b.stage==='crown';
    const art=won?(last?0:3):9;
    music();
    sound(won?'coin':'no');
    popup('result',`<div class="trophy">${pic(art)}</div>
      <h2>${won?(last?'黑潮退散！':'海战胜利！'):'暂时撤退'}</h2>
      <p>${won?V.stage(b.stage).name+' · '+V.goals[V.stage(b.stage).kind]:b.reason}</p>
      <div class="outcome-stats"><span>回合<b>${b.turn}</b></span><span>击败<b>${b.kills}</b></span><span>落海<b>${b.sunk}</b></span></div>
      ${won&&!last?`<div class="prize">${gold(V.stage(b.stage).reward+b.loot)}<span>全队恢复 ${s.run.items.includes('fish')?6:3} 生命，倒下的船员归队。</span></div>`:''}
      ${won?btn('win',(last?'凯旋归港':'前往补给港')+glyph('next'),'bevel gold wide'):btn('retry','再战本关','bevel gold wide')}
      ${!won&&s.history.length?btn('undo','撤销最后一步','minor'):''}
      ${!won?btn('title','返回标题','minor'):''}`,'small result',false);
  }
  function win(){
    const b=s.battle;
    if(b?.result!=='won')return;
    s.shop=V.dock(s.run,b);
    V.logWin(s.stats,s.run,b);
    s.history=[];s.battle=null;
    s.page=b.stage==='crown'?'finish':'port';
    save();showPage();
  }
  function endless() {
    if(s.page!=='finish'||deep())return;
    s.run.seed=Math.floor(Math.random()*0x100000000);
    s.run.depth=0;
    s.page='port';
    save();showPage();
  }

  function voyageHead(title,icon) {
    return `<header class="voyage-head"><div class="stage panel">${pic(icon)}<div><h2>${title}</h2>
      <span>${s.run.hard?'风暴':'普通'}航线　${deep()?'远海 · 已胜 '+s.run.depth+' 战':'已完成 '+s.run.path.length+' / 5 战'}</span></div></div>${infoMoney()}</header>`;
  }
  function status() {
    return `<div class="crew-status">${crew.map((id,i)=>`<div>${pic(units[id].art)}<span>${units[id].name}<strong>${s.run.hp[i]} / ${V.maxHp(s.run,id)}</strong></span></div>`).join('')}</div>`;
  }
  function port(){
    backdrop('port');
    const shop=s.shop,r=s.run;
    const meal=shop.rested?'已用餐':crew.every((id,i)=>r.hp[i]===V.maxHp(r,id))?'生命已满':'全队 +5';
    screen.innerHTML=`<div class="harbor">
      ${voyageHead('小鱼补给港','anchor')}
      <div class="port-center">
        <div class="shop panel">
          <div class="shop-title"><h2>海猫杂货铺</h2><span>本战收获 ${gold(shop.prize)}</span></div>
          <div class="goods">${shop.stock.map(key=>{
            const [name,desc,price,icon]=relics[key];
            const bought=r.items.includes(key);
            return `<article class="good ${bought?'sold':''}">
              ${pic(icon)}<h3>${name}</h3><p>${desc}</p>
              ${btn('buy-'+key,bought?glyph('check')+'已购入':`买入 ${gold(price)}`,'bevel gold',bought||r.coins<price?'disabled':'')}</article>`;
          }).join('')||'<p class="sold-all">全套装备已就位 · 可用金币补充舰炮与生命</p>'}</div>
          <div class="supply">${status()}${btn('buy-meal',`${pic('fish')}<span>${meal}</span>${gold(12)}`,'bevel',meal!=='全队 +5'||r.coins<12?'disabled':'')}</div>
        </div>
        <div class="port-actions">
          ${deep()?btn('buy-charge',pic('cannon')+(r.charge>=4?'舰炮已满':'充能 '+gold(25)),'bevel',r.charge>=4||r.coins<25?'disabled':''):''}
          ${btn('fish',pic('fish')+`码头钓鱼 <small>${3-shop.fishing.attempts} 次</small>`,'bevel',shop.fishing.attempts>=3?'disabled':'')}
          ${btn('route','选择航线'+glyph('next'),'bevel gold')}
        </div>
      </div>
    </div>`;
  }
  function routes(){
    backdrop('port');
    const n=deep()?s.run.depth%5:s.run.path.length;
    screen.innerHTML=`<div class="harbor">${voyageHead('选择航线','compass')}
      <div class="route-content">
        <div class="path-line">${route.map((stage,i)=>`<div class="${i<n?'passed':i===n?'now':''}"><i>${i<n?glyph('check'):i===4?pic(9):i+1}</i></div>`).join('')}</div>
        <div class="choices">${V.routesFor(s.run).map((key,i)=>{
          const d=V.stage(key),enemy=[...new Set([...d.deck.join('')].filter(k=>units[k]?.attack))];
          return `<article class="destination panel">
            <div class="mini-scene" style="background-image:url('assets/${bgName(d.bg)}.png')"><div>${enemy.map(k=>pic(units[k].art)).join('')}</div><span>${V.kinds[d.kind]}</span></div>
            <div class="route-info"><h2>${d.name}</h2><span>${d.reward?gold(d.reward):'最终决战'}</span></div>
            <p>${V.goals[d.kind]}　·　${deep()?'威胁 '+d.tier+' 级':i?'高风险':n===4?'提督坐镇':'常规'}</p>
            ${btn('sail-'+key,'向这里进发'+glyph('next'),'bevel gold wide')}</article>`;
        }).join('')}</div>
        ${btn('port',glyph('back')+'返回补给港','bevel back-to-port')}
      </div>
    </div>`;
  }
  function cast() {
    const f=s.shop.fishing;
    if(f.attempts>=3)return;
    const pos=[.67,.27,.75][f.attempts];
    fishing={pos,start:performance.now(),x:0,span:.116-f.attempts*.012};
    popup('fish',`<h2>码头钓鱼</h2><p>等浮漂进入绿色区域，再按空格或点击收竿。</p>
      <div class="pond">${pic('fish')}<i></i></div>
      <div class="meter"><b style="left:${(pos-fishing.span)*100}%;width:${200*fishing.span}%"></b><i id="lure"></i></div>
      <div class="catch-label">第 ${f.attempts+1} / 3 竿　·　已钓到 ${f.catch} 条鱼</div>
      ${btn('reel','收 竿','bevel gold wide')}`,'fishing');
  }
  function reel(){
    if(!fishing)return;
    const f=s.shop.fishing;
    const offset=Math.abs(fishing.x-fishing.pos);
    const reward=offset<=fishing.span*.36?9:offset<=fishing.span?5:0;
    f.attempts++;
    if(reward){f.catch++;s.run.fish++;s.stats.fish++;}
    f.gold+=reward;s.run.coins+=reward;
    fishing=null;
    save();port();sound(reward?'coin':'tide');
    popup('catch',`${pic(reward?'fish':'wave','catch-pic')}<h2>${reward===9?'正中靶心，大丰收！':reward?'钓到鲜鱼！':'鱼溜走了……'}</h2>
      <p>${reward?`卖出鲜鱼，获得 ${reward} 枚金币。`:'这次没有收获。'}<br>本港合计 ${f.catch} 条鱼，${f.gold} 枚金币。</p>
      ${f.attempts<3?btn('fish','再钓一竿','bevel gold wide'):''}${btn('close','返回补给港','bevel wide')}`,'small');
  }
  function finishPage(){
    backdrop('cover');
    const r=s.run;
    screen.innerHTML=`<div class="final panel">
      ${pic(3,'treasure')}<h2>凯旋归港</h2>
      <p>小鱼港的灯塔亮了！带着现有装备驶向远海，海图每战变化，每五战迎击一位提督。</p>
      <div class="outcome-stats"><span>总回合<b>${r.turns}</b></span><span>击败<b>${r.kills}</b></span><span>推落海<b>${r.sunk}</b></span></div>
      <p>${r.hard?'风暴':'普通'}航线通关　·　钓鱼 ${r.fish} 条　·　重试 ${r.retries} 次</p>
      ${btn('endless','驶向远海 · 无尽','bevel gold wide')}${btn('again','新航程','minor')}${btn('title','返回标题','minor')}</div>`;
  }

  function bag() {
    const r=s.run;
    popup('bag',`<h2>船舱与航程</h2>
      <p>${r.hard?'风暴':'普通'}航线　·　${deep()?'远海已胜 '+r.depth+' 战':r.path.map(k=>stages[k].name).join(' → ')}${s.battle?' → '+V.stage(s.battle.stage).name:''}</p>
      <div class="inventory">${r.items.map(k=>`<div>${pic(relics[k][3])}<span><b>${relics[k][0]}</b>${relics[k][1]}</span></div>`).join('')||'<p>船舱还是空的。赢下海战，就能在港口购买装备。</p>'}</div>
      ${btn('close','返回','bevel gold wide')}`,'bag-view');
  }
  function pause() {
    popup('pause',`<h2>航程暂停</h2>
      <p>${station?'通过大厅保存本次航程。':saveWarning?'当前浏览器未允许存档。':'进度已自动保存在当前浏览器。'}</p>
      ${btn('close','继续游戏','bevel gold wide')}
      ${btn('medals','★ 航海勋章','bevel wide')}
      ${btn('help','战术手册','bevel wide')}
      ${page==='fight'?btn('restart','重新挑战本关','bevel wide'):''}
      ${btn('title','返回标题','bevel wide')}`,'small');
  }
  function help(index=0) {
    manualPage=index;
    const content=[
      [['boot','每只猫每回合移动一次、出手一次','点猫或头像换人。点青色格移动，点金色四角标出的敌人直接普攻。先打再走、交替出手都可以。'],
       ['flag','先看红色预警，再决定落脚点','红格数字是攻击伤害，未扣除护盾。悬停或长按预览出手后的红区。近战攻击跟随敌人移动，远程瞄准固定格。海盗会误伤同伴。'],
       ['shield','回合结束前可以撤销','架盾占一次出手，护盾 +3，近身受击时反击 2 点一次。悬停或长按「结束回合」可预览损失。敌人先出手再移动，第 6 回合起伤害 +1。']],
      [[0,'船长 · 阿橘','普攻击退相邻敌人，旋风斩击退周围八格。撞上海盗或障碍时双方额外扣 2 血。推出甲板或掉进缺口即可击败，戴王冠的头目和提督不受位移。'],
       [1,'炮手 · 墨豆','隔着木箱也能射击，开花弹命中十字五格。射程按横竖距离之和计算。技能不会误伤队友，火药桶爆炸则会伤害周围八格所有单位。'],
       [2,'法师 · 泡芙','引潮术将敌人拉近两格。甘霖每场一次，治疗所有存活的船员并加 1 点本回合护盾。受伤后记得在港口补给。']],
      [['cannon','追击与舰炮','同一回合多只猫攻击同一敌人，后续攻击多 1 点伤害。每次追击或击败敌人充能 1 格，满 4 格可免费轰击任意十字五格，伤害 4。余量保留到下一战。'],
       [3,'目标与补给','五战击败提督后可继续远航，每五战迎战新提督。追击战只需击败头目，守卫战要让宝箱撑过敌方第 4 回合。货箱打碎额外获得 3 金币。胜利时全队回血 3 点，倒下的船员也会归队。'],
       ['compass','键鼠与触屏','点选格子或方向键移动光标，回车确认。1 / 2 / 3 换人，Q 普攻，W 绝技，E 架盾，R 舰炮，Z 撤销，空格结束，Esc 取消或暂停。触屏长按格子可查看预览。']]
    ];
    popup('help',`<h2>战术手册</h2><div class="manual-tabs">${['基本操作','船员技能','进阶技巧'].map((n,i)=>btn('manual-'+i,n,i===index?'on':'')).join('')}</div>
      <div class="manual">${content[index].map(([icon,title,desc])=>`<div>${pic(icon)}<div><h3>${title}</h3><p>${desc}</p></div></div>`).join('')}</div>
      <div class="row">${btn('close','合上手册','bevel')}${index<2?btn('manual-'+(index+1),'下一页'+glyph('next'),'bevel gold'):btn('close','回到游戏','bevel gold')}</div>`,'handbook');
  }

  function askRetry() {
    popup('restart',`<h2>重新挑战本关？</h2><p>回到本战开始时，保留之前的航线和装备。</p>
      <div class="row">${btn('close','取消','bevel')}${btn('retry','重新挑战','bevel gold')}</div>`,'small');
  }
  function newPrompt(){
    popup('new',`<h2>开始新的航程？</h2><p>选择难度后，将覆盖当前航程。风暴航线中的敌人拥有更高生命和伤害。</p>
      ${btn('easy','普通航线','bevel gold wide')}${btn('hard','风暴航线','bevel wide')}${btn('close','取消','minor')}`,'small');
  }
  function action(key) {
    if(key==='sound'){prefs.sound=!prefs.sound;settings();toolbar();music();sound('select');return;}
    if(key==='full'){
      if(station?.fullscreen){station.fullscreen();return;}
      const op=document.fullscreenElement?document.exitFullscreen():game.requestFullscreen?.();
      op?.catch(()=>notice('当前浏览器未允许全屏。'));return;
    }
    if(key==='fast'){prefs.fast=!prefs.fast;toolbar();settings();notice(prefs.fast?'战斗加速':'恢复常速');return;}
    if(busy) return;
    if(!['reel','undo','end','confirm-end'].includes(key)) sound('select');
    const [verb,arg]=key.split('-');
    switch(verb) {
      case 'close':fishing=null;close();break;
      case 'new':if(s)newPrompt();else newRun(prefs.hard);break;
      case 'medals':achievements();break;
      case 'endless':endless();break;
      case 'easy':case 'hard':newRun(verb==='hard');break;
      case 'again':newRun(s.run.hard);break;
      case 'difficulty':
        prefs.hard=!prefs.hard;settings();title();
        notice(prefs.hard?'风暴航线 · 敌人生命提高，伤害 +1':'普通航线 · 推荐首次游玩');break;
      case 'continue':showPage();break;
      case 'help':help();break;
      case 'manual':help(Number(arg));break;
      case 'pick':choose(arg);break;
      case 'move':case 'basic':case 'special':case 'guard':case 'ship':arm(verb);break;
      case 'undo':undo();break;
      case 'end':endTurn();break;
      case 'confirm':close();applyAction('end');break;
      case 'pause':pause();break;
      case 'title':title();break;
      case 'bag':bag();break;
      case 'restart':askRetry();break;
      case 'retry':s.run.retries++;startBattle(s.battle.stage);break;
      case 'win':win();break;
      case 'buy':
        if(V.buy(s.run,s.shop,arg)) {save();port();sound('coin');notice(arg==='meal'?'全队已用餐':arg==='charge'?'舰炮已充满':`已装备${relics[arg][0]}`);}
        break;
      case 'fish':cast();break;
      case 'reel':reel();break;
      case 'route':case 'port':s.page=key;save();showPage();break;
      case 'sail':startBattle(arg);break;
    }
  }
  listen(game,'click',e=>{
    const button=e.target.closest('[data-do]');
    if(held&&button?.closest('#orders'))return;
    if(button&&!button.disabled&&(!dialog||modal.contains(button))) {
      action(button.dataset.do);
    } else if(e.target===modal&&dialog!=='result') action('close');
  });
  let holdTimer=null,held=false;
  listen(game,'pointerdown',e=>{
    held=false;
    if(page!=='fight'||e.pointerType==='mouse'||busy||dialog)return;
    const control=e.target.closest('#orders button:not(:disabled)');
    if(control) {
      holdTimer=setTimeout(()=>{if(!busy&&!dialog&&page==='fight')held=previewButton(control.dataset.do);},350);
      return;
    }
    if(e.target.id!=='deck')return;
    const p=Board.locate(e.target,e);
    holdTimer=setTimeout(()=>{
      if(!busy&&!dialog&&page==='fight'){focus=p;held=true;updateView();}
    },350);
  });
  for(const evt of ['pointerup','pointercancel']) listen(game,evt,()=>clearTimeout(holdTimer));
  listen(game,'contextmenu',e=>e.preventDefault());
  listen(document,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(e.repeat&&!key.startsWith('arrow'))return;
    if(key==='tab') {
      if(dialog){
        const list=[...modal.querySelectorAll('button:not(:disabled)')],index=list.indexOf(document.activeElement);
        e.preventDefault();list[(index+list.length+(e.shiftKey?-1:1))%list.length]?.focus();
      }
      return;
    }
    unlock();
    if([' ','enter','arrowup','arrowdown','arrowright','arrowleft'].includes(key))e.preventDefault();
    if(key==='m') {action('sound');return;}
    if(key==='f') {action('full');return;}
    if(busy) {if(key===' '||key==='enter'||key==='escape')Board.finish();return;}
    if(dialog) {
      if(key==='escape'&&dialog!=='result')action('close');
      else if(dialog==='fish'&&(key===' '||key==='enter'))action('reel');
      else if(dialog==='end'&&key===' ')action('confirm-end');
      else if(dialog==='help'&&key.startsWith('arrow'))help((manualPage+(['arrowright','arrowdown'].includes(key)?1:2))%3);
      else if(key==='enter'||key===' ')modal.querySelector('button:focus')?.click();
      return;
    }
    if(key==='h') {action('help');return;}
    if(key==='escape'){
      if(page==='fight'&&(mode!=='auto'||focus>=0||inspect))cancelAim();
      else if(page==='route')action('port');
      else if(page==='fight'||page==='port')pause();
      else if(page==='finish')title();
      return;
    }
    if(page!=='fight') {
      if(key==='enter'||key===' '){
        const button=game.querySelector('button:focus')||screen.querySelector('.gold:not([disabled])');
        button?.click();
      }
      return;
    }
    const shortcut={'1':'pick-A','2':'pick-G','3':'pick-M',q:'basic',w:'special',e:'guard',r:'ship',z:'undo',' ':'end'};
    if(shortcut[key]) {action(shortcut[key]);return;}
    if(key.startsWith('arrow')) {
      const [dx,dy]=({arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]})[key];
      const q=B.step(focus>=0?focus:actor().pos,dx,dy);
      if(q>=0){focus=q;updateView();}
    }else if(key==='enter'){
      if(focus>=0)pressCell(focus);
      else game.querySelector('button:focus')?.click();
    }
  });

  function glitter(t){
    const w=560,h=Math.min(1600,Math.round(w*innerHeight/Math.max(innerWidth,1)));
    if(surf.width!==w||surf.height!==h){surf.width=w;surf.height=h;}
    const c=surf.getContext('2d');
    c.clearRect(0,0,w,h);
    const title=page==='title';
    for(let j=0;j<100;j++) {
      const phase=Math.sin(t*.002+j*76);
      if(phase<.66)continue;
      const x=(j*193+Math.floor(t/350))%w;
      const y=(j*73)%(title?Math.ceil(h*.14):Math.ceil(h*.8))+Math.floor(h*(title?.86:.2));
      if(title&&x>w*.43)continue;
      const a=phase>.94?3:1;
      c.fillStyle=phase>.9?'#fffdde':'#ffffff86';
      c.fillRect(x-a,y,a*2+1,1);c.fillRect(x,y-a,1,a*2+1);
    }
    if(title) for(let i=0;i<6;i++) {
      const x=(Math.floor(t/85)+i*13+Math.floor(i/3)*150)%(w+60)-30;
      const y=Math.floor(.095*h+Math.sin(t/2100+i)*6+i*3);
      const flip=Math.floor(t/310+i)%2===1?1:-1;
      c.fillStyle='#fff6dc';
      c.fillRect(x,y,3,1);c.fillRect(x-3,y-flip,3,1);c.fillRect(x+3,y-flip,3,1);
    }
  }
  let raf;
  function frame(t) {
    raf=requestAnimationFrame(frame);
    if(document.hidden||(dialog&&dialog!=='fish'&&dialog!=='result')) return;
    if(t-lastFrame<(busy?14:32))return;
    lastFrame=t;
    if(!dialog) glitter(t);
    if(page==='fight'&&(!dialog||dialog==='result'))Board.draw($('#deck'),s.battle,view,t);
    if(fishing&&dialog==='fish'){
      const progress=(t-fishing.start)/(1280-s.shop.fishing.attempts*135);
      fishing.x=1-Math.abs(1-progress%2);
      $('#lure').style.left=(fishing.x*100)+'%';
    }
  }
  function destroy() {
    cancelAnimationFrame(raf);
    clearTimeout(holdTimer);
    clearTimeout(noticeTimer);
    events.abort();
    for(const a of [...Object.values(tracks),...Object.values(clips)]) {
      a.pause();
      a.removeAttribute('src');
      a.load();
    }
    if(ctx&&ctx.state!=='closed')ctx.close();
    screen.replaceChildren();
    view=fishing=null;
  }
  window.GameAPI={id,version:'1.1.0',getSave,getAchievements:medals.list,showAchievements:achievements,
    pause(){if(!busy&&!dialog&&page!=='title'&&page!=='finish')pause();},
    resume(){if(dialog==='pause')close();},
    destroy,
    start(){
      if(page!=='title')return;
      if(s)showPage();
      else newRun(prefs.hard);
    }
  };
  title();
  raf=requestAnimationFrame(frame);
})(Voyage,Battle);
