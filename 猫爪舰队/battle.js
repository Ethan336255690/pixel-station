'use strict';

const Battle = ((V) => {
  const { crew, units: data } = V;
  const cols=8, rows=6, tiles=Array.from({length:cols*rows},(_,i)=>i);
  const dirs=[[1,0],[0,1],[0,-1],[-1,0]];
  const x=p=>p%cols, y=p=>Math.floor(p/cols);
  const dist=(a,b)=>Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b));
  const nearby=(a,b)=>Math.max(Math.abs(x(a)-x(b)),Math.abs(y(a)-y(b)))===1;
  function step(p,dx,dy) {
    const a=x(p)+dx,b=y(p)+dy;
    return a<0||a>=cols||b<0||b>=rows ? -1 : a+cols*b;
  }
  function direction(a,b) {
    const dx=x(b)-x(a),dy=y(b)-y(a);
    return Math.abs(dx)>=Math.abs(dy)?[Math.sign(dx),0]:[0,Math.sign(dy)];
  }
  const dry=(b,p)=>p>=0&&p<48&&!b.holes.includes(p);
  const at=(b,p)=>b.units.find(u=>u.pos===p && u.hp>0);
  const byId=(b,id)=>b.units.find(u=>u.id===id);
  const alive=(b,side)=>b.units.filter(u=>u.side===side&&u.hp>0);
  const has=(b,k)=>b.items.includes(k);
  const cross=p=>tiles.filter(t=>dist(p,t)<=1);
  const isTarget=u=>u && u.side!=='cat' && u.type!=='$';
  const kind=b=>V.stage(b.stage).kind;
  const combo=b=>has(b,'flag')?3:1;
  const cannon=b=>has(b,'cannon')?6:4;
  const speed=(b,u)=>data[u.type].steps+(u.side==='cat'&&has(b,'boots')?1:0);
  const power=(b,u)=>data[u.type].power+(has(b,({A:'blade',G:'powder',M:'orb'})[u.type])?1:0);
  const heal=b=>has(b,'orb')?5:3;
  const cd=(b,u)=>u.type==='M'?0:data[u.type].cd-(has(b,'wheel')?1:0);
  const hurtBy=(b,u)=>data[u.type].power+(b.hard?1:0)+(b.turn>=6?1:0)+(b.tier>=5?1:0);
  function addUnit(b,type,pos,run) {
    const def=data[type];
    const side=crew.includes(type)?'cat':def.attack?'foe':'item';
    const elite=V.stage(b.stage).elite===type;
    let max=def.hp;
    if(side==='cat') max=V.maxHp(run,type);
    if(side==='foe') {
      max+=(elite?8:0)+(b.hard?(type==='k'?9:2):0);
      if(b.tier) max+=type==='k'?2*b.tier:Math.ceil(b.tier/2);
    }
    const id=side==='cat'?type:type+(b.seq++);
    const hp=side==='cat'?run.hp[crew.indexOf(type)]:max;
    const unit={type,side,id,elite,pos,hp,max};
    if(side==='cat') Object.assign(unit,{moved:false,acted:false,shield:has(b,'shell')?3:0,wait:0,used:false});
    b.units.push(unit);
    return unit;
  }
  function create(run,stage) {
    const b={stage, tier:V.stage(stage).tier||0, hard:run.hard, seq:0, items:run.items.slice(), units:[], holes:[], turn:1,
      charge:Math.min(4,run.charge+(has(run,'compass')?2:0)), loot:0, kills:0, sunk:0, result:'', reason:''};
    [...V.stage(stage).deck.join('')].forEach((type,p)=>{
      if(type==='~') b.holes.push(p);
      else if(data[type]) addUnit(b,type,p,run);
    });
    for(const u of alive(b,'foe')) aim(b,u);
    return b;
  }

  // 广度优先展开移动格，保留每条最短路径用于移动动画。队友之间可以穿过。
  function paths(b,u) {
    const paths=new Map([[u.pos,[]]]);
    for(const [p,path] of paths) {
      if(path.length>=speed(b,u)) continue;
      for(const [dx,dy] of dirs) {
        const q=step(p,dx,dy);
        if(!dry(b,q)||paths.has(q)) continue;
        const other=at(b,q);
        if(other && (other.side!==u.side||u.side!=='cat')) continue;
        paths.set(q,path.concat(q));
      }
    }
    for(const q of paths.keys()) if(at(b,q)) paths.delete(q);
    return paths;
  }
  function aim(b,u) {
    const targets=alive(b,'cat');
    const box=b.units.find(v=>v.type==='$'&&v.hp>0);
    targets.sort((a,c)=>dist(u.pos,a.pos)-dist(u.pos,c.pos)||a.hp-c.hp);
    if(box && (u.type!=='j'||b.turn%2===0)) targets.unshift(box);
    if(!targets.length) return;
    const focus=targets[0].pos;
    const [dx,dy]=direction(u.pos,focus);
    u.plan={focus,dx,dy};
    if(u.type==='k') {
      u.plan.next=targets[targets.length-1].pos;
      u.plan.rage=u.hp*2<=u.max;
    }
  }
  // 近战方向随单位位移，远程攻击锁定甲板坐标。
  function zone(b,u) {
    const {focus:f,dx,dy,next,rage}=u.plan;
    const p=u.pos;
    let area;
    switch(u.type) {
      case 'c': area=[-1,0,1].map(n=>step(p,dx+n*dy,dy+n*dx)); break;
      case 's': area=[1,2,3,4].map(n=>step(p,n*dx,n*dy)); break;
      case 'p': area=tiles.filter(t=>nearby(p,t)); break;
      case 'o': area=cross(f); break;
      case 'j': area=tiles.filter(t=>b.turn%2?y(t)===y(f):x(t)===x(f)); break;
      case 'k':
        area=b.turn%2?cross(f).concat(cross(next)):tiles.filter(t=>x(t)===x(f)||y(t)===y(f));
        if(rage) area.push(...tiles.filter(t=>nearby(t,p)));
        break;
    }
    return [...new Set(area)].filter(t=>t!==p&&dry(b,t));
  }
  function threats(b) {
    const map=new Map();
    for(const u of alive(b,'foe')) for(const q of zone(b,u)) {
      if(!map.has(q)) map.set(q,[]);
      map.get(q).push(u.id);
    }
    return map;
  }
  function targets(b,u,mode) {
    if(b.result||!u||u.hp<=0||u.side!=='cat') return [];
    if(mode==='move') return u.moved?[]:Array.from(paths(b,u).keys());
    const splash=t=>dry(b,t)&&b.units.some(v=>v.hp>0&&isTarget(v)&&dist(t,v.pos)<=1);
    if(mode==='ship') return b.charge>=4?tiles.filter(splash):[];
    if(u.acted) return [];
    if(mode==='guard') return [u.pos];
    if(mode==='basic') return b.units.filter(v=>v.hp>0&&isTarget(v)&&dist(u.pos,v.pos)<=data[u.type].range).map(v=>v.pos);
    if(mode!=='special'||u.wait||u.used) return [];
    if(u.type==='A') return b.units.some(v=>v.hp>0&&isTarget(v)&&nearby(u.pos,v.pos))?[u.pos]:[];
    if(u.type==='G') return tiles.filter(t=>dist(u.pos,t)<=data.G.range&&splash(t));
    return [u.pos];
  }
  function area(u,mode,p) {
    if(mode==='ship'||(mode==='special'&&u.type==='G')) return cross(p);
    if(mode==='special'&&u.type==='A') return tiles.filter(q=>nearby(p,q));
    return [p];
  }

  function charge(b) { b.charge=Math.min(4,b.charge+1); }
  function damage(b,v,n,events,tag='',source=null) {
    if(!v||v.hp<=0||n<=0) return;
    const blocked=Math.min(v.shield||0,n);
    if(blocked) v.shield-=blocked;
    const hit=Math.min(v.hp,n-blocked);
    v.hp-=hit;
    events.push({kind:'hit',id:v.id,pos:v.pos,n:hit,hp:v.hp,blocked,tag});
    if(v.hp<=0) {
      if(v.side==='foe') {
        b.kills++;
        if(tag==='落海') b.sunk++;
        charge(b);
      }
      if(v.type==='#') b.loot+=3;
      if(v.type==='*') {
        events.push({kind:'boom',pos:v.pos});
        for(const other of b.units) if(other.hp>0 && nearby(v.pos,other.pos)) damage(b,other,3,events,'爆炸');
      }
    } else if(source && v.guarding && source.hp>0 && nearby(v.pos,source.pos)) {
      v.guarding=false;
      damage(b,source,2,events,'反击');
    }
  }
  function moveBy(b,v,dx,dy,events) {
    if(v.hp<=0||v.side!=='foe'||v.elite||v.type==='k') return false;
    const q=step(v.pos,dx,dy);
    if(!dry(b,q)) {
      events.push({kind:'fall',id:v.id,from:v.pos,dx,dy});
      damage(b,v,v.hp,events,'落海');
      return false;
    }
    const obstacle=at(b,q);
    if(obstacle) {
      if(isTarget(obstacle)) {
        const n=has(b,'anchor')?4:2;
        damage(b,v,n,events,'碰撞');
        damage(b,obstacle,n,events,'碰撞');
      }
      return false;
    }
    events.push({kind:'slide',id:v.id,from:v.pos,pos:q,path:[q]});
    v.pos=q;
    return true;
  }
  function strike(b,v,n,events) {
    if(!isTarget(v)||v.hp<=0) return;
    const linked=v.marked;
    if(v.side==='foe') {
      if(linked) charge(b);
      v.marked=true;
    }
    damage(b,v,n+(linked?combo(b):0),events,linked?'追击':'');
  }
  function guard(u,events) {
    u.acted=true;
    u.guarding=true;
    u.shield+=3;
    events.push({kind:'guard',id:u.id,pos:u.pos,n:3});
  }
  function check(b,roundOver=false) {
    const enemies=alive(b,'foe');
    if(!alive(b,'cat').length) {
      b.result='lost'; b.reason='船员全部倒下了';
    } else if(kind(b)==='guard' && b.units.some(u=>u.type==='$'&&!u.hp)) {
      b.result='lost'; b.reason='宝箱被海盗击碎了';
    } else if((kind(b)==='clear'&&!enemies.length) ||
              (kind(b)==='guard'&&roundOver&&b.turn>=4) ||
              (kind(b)==='hunt'&&!enemies.some(v=>v.elite)) ||
              (kind(b)==='boss'&&!enemies.some(v=>v.type==='k'))) {
      b.result='won';
    } else if(kind(b)==='hunt'&&roundOver&&b.turn>=4) {
      b.result='lost'; b.reason='头目带着海图逃跑了';
    }
  }
  function act(b,id,mode,p) {
    const u=byId(b,id);
    if(!targets(b,u,mode).includes(p)) return null;
    const events=[];
    if(mode==='move') {
      events.push({kind:'move',id,from:u.pos,pos:p,path:paths(b,u).get(p)});
      u.moved=true;
      u.pos=p;
      return events;
    }
    if(mode==='guard') {
      guard(u,events);
      return events;
    }
    const cells=mode==='special'&&id==='M'?alive(b,'cat').map(v=>v.pos):area(u,mode,p);
    const victims=cells.map(t=>at(b,t)).filter(isTarget);
    events.push({kind:'cast',mode,id,from:u.pos,pos:p,cells});
    if(mode==='ship') {
      b.charge=0;
      for(const v of victims) damage(b,v,cannon(b),events,'舰炮');
    } else {
      u.acted=true;
      const n=power(b,u);
      if(mode==='basic') {
        const v=at(b,p);
        strike(b,v,n,events);
        if(id==='A') moveBy(b,v,...direction(u.pos,p),events);
        if(id==='M') for(let i=0;i<2;i++) {
          if(dist(v.pos,u.pos)<=1||!moveBy(b,v,...direction(v.pos,u.pos),events)) break;
        }
      } else {
        u.wait=cd(b,u);
        if(id==='A') {
          for(const v of victims) {
            strike(b,v,n,events);
            moveBy(b,v,Math.sign(x(v.pos)-x(p)),Math.sign(y(v.pos)-y(p)),events);
          }
        } else if(id==='G') {
          for(const v of victims) strike(b,v,n+(v.pos===p?1:0),events);
        } else {
          u.used=true;
          for(const cat of alive(b,'cat')) {
            const amount=Math.min(heal(b),cat.max-cat.hp);
            cat.hp+=amount;
            cat.shield+=1;
            events.push({kind:'heal',id:cat.id,pos:cat.pos,n:amount,hp:cat.hp});
          }
        }
      }
    }
    check(b);
    return events;
  }

  function reposition(b,u,events) {
    if(!speed(b,u)) return;
    const moves=paths(b,u);
    const start=u.pos;
    let best=-Infinity,end=start;
    for(const p of [start,...moves.keys()]) {
      u.pos=p;
      aim(b,u);
      const cells=zone(b,u);
      const hits=cells.reduce((n,q)=>{
        const target=at(b,q);
        if(!target || target===u) return n;
        if(target.type==='$') return n+16;
        return n+(target.side==='cat'?10:target.side==='foe'?-2:0);
      },0);
      const score=hits-dist(p,u.plan.focus)-(moves.get(p)?.length||0)*0.1;
      if(score>best) { best=score;end=p; }
    }
    u.pos=end;
    if(end!==start) events.push({kind:'move',id:u.id,from:start,pos:end,path:moves.get(end)});
  }
  function reinforce(b,types,events) {
    const entries=[7,39,23,15,47,31,6,38,22,14,46,30,5,37,21,13,45,29];
    for(const type of types) {
      const q=entries.find(p=>dry(b,p)&&!at(b,p));
      if(q===undefined) return;
      const u=addUnit(b,type,q);
      events.push({kind:'spawn',unit:{...u},pos:q});
    }
  }
  function end(b) {
    if(b.result) return null;
    const events=[];
    for(const foe of alive(b,'foe')) {
      if(!foe.hp) continue;
      const cells=zone(b,foe);
      const n=hurtBy(b,foe);
      if(!cells.length) continue;
      const from=foe.pos;
      const pos=foe.type==='s'?cells[cells.length-1]:foe.type==='c'?cells[Math.floor(cells.length/2)]:foe.type==='p'?from:foe.plan.focus;
      events.push({kind:'attack',id:foe.id,type:foe.type,from,pos,cells,n});
      for(const p of cells) damage(b,at(b,p),n,events,'',foe);
      check(b);
      if(b.result) return events;
    }
    check(b,true);
    if(b.result) return events;
    b.turn++;
    for(const u of alive(b,'cat')){
      u.moved=u.acted=u.guarding=false;
      u.shield=0;
      if(u.wait) u.wait--;
    }
    for(const u of alive(b,'foe')) {
      u.marked=false;
      reposition(b,u,events);
    }
    const waves=V.stage(b.stage).waves;
    if(waves) reinforce(b,waves[b.turn-2]||[],events);
    const boss=alive(b,'foe').find(u=>u.type==='k');
    if(boss&&boss.hp*2<=boss.max&&!b.rage) {
      b.rage=true;
      reinforce(b,['p','o'],events);
    }
    for(const u of alive(b,'foe')) aim(b,u);
    return events;
  }
  function preview(b,id,mode,p) {
    const next=structuredClone(b);
    const events=act(next,id,mode,p);
    return events?{next,events}:null;
  }
  return { cols,rows,tiles,x,y,step,nearby,cross,dist,dry,at,byId,alive,create,paths,zone,threats,
    power,speed,heal,cd,cannon,hurtBy,combo,targets,area,act,end,preview };
})(typeof module !== 'undefined' ? require('./voyage.js') : Voyage);
if(typeof module !== 'undefined') module.exports = Battle;

