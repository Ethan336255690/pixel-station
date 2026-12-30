'use strict';

const SPEED=142, STEP=1/120;
function platform([x,y,w,kind='rock',dx=0,dy=0]) {
  return {x,y,w,kind,dx,dy,ox:x,oy:y,mark:Math.round(x+w/2),fade:0,bounce:0};
}
function makeLevel(k,book,sky,race=false) {
  const data=ROUTES[k];
  const platforms=data.platforms.map(platform);
  const posts=platforms.filter(a=>a.kind==='start'||a.kind==='post');
  posts.forEach((a,i)=>{ a.index=i; a.tree=i?a.w-22:22; });
  const last=platforms[platforms.length-1];
  for(const a of data.branch||[]) platforms.push(platform(a));
  const [x,y]=data.feather;
  return {
    mode:race?'race':'story',k,sky,time:0,platforms,posts,particles:[],width:last.x+last.w,goal:last.x+92,
    checkpoint:race?0:Math.min(book.posts[k],posts.length-1),
    ladders:data.ladders.map(([x,top,bottom])=>({x,top,bottom})),
    bells:(data.bells||[]).map(([x,y],i)=>({x,y,taken:!race&&!!(book.bells[k]&(1<<i))})),
    feather:race?null:{x,y,taken:!!(book.feathers&(1<<k))},
    stamps:race?[]:data.stamps.map(([x,y,name],i)=>({x,y,name,taken:!!(book.stamps[k]&(1<<i))})),
    gusts:data.gusts.map(([x,y,width,bottom=258])=>({x,y,width,bottom})),
    storms:data.storms.map(([x,y,dx,dy])=>({x,y,ox:x,oy:y,dx,dy,dead:false}))
  };
}
function spawn(L) {
  const ground=L.posts[L.checkpoint];
  return {x:L.mode==='tower'?160:L.checkpoint?ground.mark+23:80,y:ground.y,vx:0,vy:0,dir:1,ground,step:0,
    grace:0,buffer:0,glide:false,air:true,ladder:null,detach:0,falling:0,ready:false,atEnd:false};
}
function burst(L,x,y,count,colors,speed=60,star=false) {
  for(let i=0;i<count;i++) {
    L.particles.push({x,y,vx:(Math.random()*2-1)*speed,vy:-(.2+Math.random())*speed,
      col:colors[i%colors.length],size:1+Math.round(Math.random()*2),
      life:(star?.55:.23)*(.6+Math.random()),star});
  }
}
function particles(L,dt) {
  for(let i=L.particles.length-1;i>=0;i--) {
    const a=L.particles[i];
    a.x+=a.vx*dt; a.y+=a.vy*dt; a.vy+=dt*165;
    a.life-=dt;
    if(a.life<=0) L.particles.splice(i,1);
  }
}
function clamp(v,min,max) { return Math.max(min,Math.min(max,v)); }
function nearLadder(L,p,up) {
  return L.ladders.find(a=>Math.abs(p.x-a.x)<19&&
    (up?p.y>a.top+1&&p.y<=a.bottom+9:p.y>=a.top-7&&p.y<a.bottom-1));
}
function move(L,p,input,emit,dt) {
  const axis=Number(input.right)-Number(input.left);
  const vertical=(input.down?1:0)-(input.up?1:0);
  if(axis) p.dir=axis;
  p.detach=Math.max(0,p.detach-dt);
  if(!p.ladder&&vertical&&!p.detach&&!p.buffer) {
    p.ladder=nearLadder(L,p,vertical<0);
    if(p.ladder) {
      p.air=true; p.vy=p.vx=p.grace=0; p.ground=null; p.glide=false;
    }
  }
  if(p.ladder) {
    const {x,top,bottom}=p.ladder;
    if(p.buffer||axis&&!vertical) {
      p.ladder=null; p.detach=.23; p.grace=.1;
    } else {
      p.x=x;
      p.y=clamp(p.y+vertical*104*dt,top,bottom);
      p.step+=Math.abs(vertical)*dt*70;
      if(p.y===top||p.y===bottom) {
        p.ladder=null;
        p.ground=L.platforms.find(a=>a.y===p.y&&x>=a.x&&x<=a.x+a.w);
      }
      return;
    }
  }
  const accel=(axis?1340:1720)*dt;
  p.vx+=clamp(axis*SPEED-p.vx,-accel,accel);
  if(p.ground) p.grace=.12;
  else p.grace=Math.max(0,p.grace-dt);
  if(p.buffer>0&&(p.grace>0||p.air)) {
    const second=!p.grace;
    if(second) p.air=false;
    p.vy=Math.min(p.vy,second?-278:-290); p.buffer=p.grace=0; p.ground=null;
    if(second) burst(L,p.x,p.y,12,['#fffde6','#83fff1','#43c9da'],57,true);
    else burst(L,p.x,p.y,7,['#fffde6','#fcd889'],29);
    emit(second?'double':'jump');
  }
  p.buffer=Math.max(0,p.buffer-dt);
  const previousY=p.y, bound=L.mode==='tower'?L.width-11:L.goal-29;
  p.x=clamp(p.x+p.vx*dt,11,bound);
  if(p.x===bound) p.vx=0;
  const inWind=input.jump&&L.gusts.some(g=>p.x>g.x-4&&p.x<g.x+g.width+4&&p.y>g.y&&p.y<g.bottom+14);
  if(inWind) {
    if(p.vy> -178) p.vy=Math.max(-178,p.vy-1820*dt);
    p.grace=0;
  } else p.vy=Math.min(420,p.vy+780*dt);
  p.glide=input.jump&&!p.ground&&(inWind||p.vy>=25);
  if(p.glide) p.vy=Math.min(p.vy,58);
  p.y+=p.vy*dt;

  // All surfaces are one-way. Land on the first top crossed by our feet.
  let land=null;
  if(p.vy>=0) for(const a of L.platforms) {
    if(a.fade<0||p.x<a.x-5||p.x>a.x+a.w+5) continue;
    if(previousY<=a.y+1&&p.y>=a.y&&(!land||a.y<land.y)) land=a;
  }
  if(land) {
    if(!p.ground&&p.vy>105) burst(L,p.x,land.y,6,['#fffbde','#e9cfb0'],22);
    p.y=land.y; p.vy=0; p.glide=false; p.air=true;
    p.step+=Math.abs(p.vx)*dt;
    if(land.kind==='mist'&&!land.fade) land.fade=.82;
    if(land.kind==='flower'&&Math.abs(p.x-land.mark)<18) {
      land.bounce=.32; p.vy=-405; p.buffer=0; p.grace=0;
      burst(L,p.x,p.y-6,14,['#ffff8e','#ff7465','#ffcb47'],70,true);
      land=null; emit('spring');
    }
  }
  p.ground=land;
}
function advance(L,p,input,emit) {
  const dt=STEP;
  L.time+=dt;
  particles(L,dt);
  for(const a of L.platforms) {
    a.bounce=Math.max(0,a.bounce-dt);
    if(a.kind==='mist'&&a.fade!==0) {
      a.fade-=dt;
      if(a.fade< -1.6) a.fade=0;
      if(a.fade<0&&a.fade>=-dt) burst(L,a.mark,a.y,14,['#ddb7fa','#fff3ff']);
    }
    if(a.kind==='lift') {
      const phase=L.time*1.67+a.ox*.013;
      const x=a.ox+Math.round(a.dx*Math.sin(phase)),y=a.oy+Math.round(a.dy*Math.cos(phase));
      if(p.ground===a) { p.x+=x-a.x; p.y=y; }
      a.x=x; a.y=y;
    }
  }
  for(const e of L.storms) {
    e.x=e.ox+e.dx*Math.sin(L.time*1.9+e.ox);
    e.y=e.oy+e.dy*Math.sin(L.time*2.2+e.ox);
  }
  if(p.falling) {
    p.falling-=dt;
    if(p.falling<=0) {
      Object.assign(p,spawn(L));
      for(const a of L.platforms) a.fade=0;
      burst(L,p.x,p.y-12,10,['#fff3cc','#ffbc56'],42,true);
      emit('respawn');
    }
    return;
  }

  const previousY=p.y;
  move(L,p,input,emit,dt);
  if(L.mode==='tower') { climbTower(L,p,emit); return; }
  for(const a of L.posts) {
    if(a.index>L.checkpoint&&p.x>a.mark-13&&p.y<=a.y+3&&(L.k<4||p.ground===a)) {
      L.checkpoint=a.index;
      burst(L,a.mark,a.y-25,16,['#ffea8b','#61ffd0'],67,true);
      emit('save');
    }
  }
  for(const [i,s] of L.stamps.entries()) {
    if(!s.taken&&Math.abs(p.x-s.x)<18&&Math.abs(p.y-16-s.y)<26) {
      s.taken=true;
      burst(L,s.x,s.y,22,['#fff6ce','#ffbe4a','#fff190'],87,true);
      emit('stamp',i);
    }
  }
  for(const [i,b] of L.bells.entries()) {
    if(!b.taken&&Math.abs(p.x-b.x)<21&&Math.abs(p.y-16-b.y)<28) {
      b.taken=true;
      burst(L,b.x,b.y,24,['#ffffff','#ffdf6f','#f29938'],95,true);
      emit('bell',i);
    }
  }
  const f=L.feather;
  if(f&&!f.taken&&Math.abs(p.x-f.x)<20&&Math.abs(p.y-16-f.y)<25) {
    f.taken=true;
    burst(L,f.x,f.y,30,['#fff7ac','#ffad3d','#fd774c'],98,true);
    emit('feather');
  }
  let abyss=300;
  if(L.k>=4) {
    abyss=-Infinity;
    for(const a of L.platforms) if(p.x>=a.x-200&&p.x<=a.x+a.w+200) abyss=Math.max(abyss,a.y+118);
  }
  let hit=p.y>abyss;
  for(const e of L.storms) {
    if(e.dead||Math.abs(e.x-p.x)>19||p.y<e.y-12||p.y>e.y+34) continue;
    if(p.vy>=0&&previousY<=e.y+4) {
      e.dead=true; p.vy=-227; p.air=true; p.ladder=null; p.ground=null; p.grace=0; p.glide=false;
      burst(L,e.x,e.y,18,['#e5d8ff','#ffda6e','#8071a4'],70,true);
      emit('spark');
    } else hit=true;
  }
  if(hit) {
    burst(L,p.x,p.y-12,19,['#fef4cf','#ffaf70','#f3694e'],75,true);
    p.falling=.48; emit('puff');
  }
  p.atEnd=!hit&&p.ground?.kind==='end'&&L.goal-p.x<64;
  p.ready=p.atEnd&&L.bells.every(b=>b.taken);
}

// A race keeps only the last best trail, sampled ten times a second.
function makeRace(k,book,sky) {
  const L=makeLevel(k,book,sky,true);
  L.ticks=0; L.penalty=0; L.running=false; L.trail=[];
  L.ghost=book.races[k]?.trail||[];
  return L;
}
function raceTime(L) { return L.ticks*STEP+L.penalty; }
function raceStep(L,p,input,emit) {
  if(!L.running) {
    if(!(input.left||input.right||input.jump||input.down||p.buffer)) return;
    L.running=true;
  }
  L.ticks++;
  advance(L,p,input,emit);
  if(L.ticks%12===0&&L.ticks<=120*300) {
    L.trail.push(Math.round(p.x)*p.dir,Math.round(p.y));
  }
  if(p.ready) emit('finish');
}
function makeTower(sky,checkpoint) {
  const base=platform([49,210,222,'beam']);
  const L={mode:'tower',k:7,sky,time:0,width:320,checkpoint:0,platforms:[base],posts:[base],
    stamps:[],bells:[],storms:[],gusts:[],particles:[],stars:[],ladders:[],running:false,
    peak:210,fog:275,rows:0,score:0,gems:0,height:0,pattern:[],seed:Math.floor(Math.random()*4294967296)};
  if(checkpoint) Object.assign(L,structuredClone(checkpoint.world));
  else growTower(L);
  return L;
}
function towerCheckpoint(L,p) {
  const {time,platforms,ladders,stars,peak,fog,rows,score,gems,height,pattern,seed}=L;
  return {
    world:{time,platforms,ladders,stars,peak,fog,rows,score,gems,height,pattern,seed},
    player:{...p,ground:platforms.indexOf(p.ground),ladder:ladders.indexOf(p.ladder),buffer:0}
  };
}
function towerPlayer(L,checkpoint) {
  if(!checkpoint) return spawn(L);
  const p=checkpoint.player;
  return {...p,ground:L.platforms[p.ground]||null,ladder:L.ladders[p.ladder]||null};
}
function towerRoll(L) {
  L.seed=(Math.imul(L.seed,1664525)+1013904223)>>>0;
  return L.seed/4294967296;
}
function towerPick(L) {
  if(!L.pattern.length) {
    L.pattern=[0,1,2,3,4,6,7,8];
    for(let i=L.pattern.length-1;i>0;i--) {
      const j=Math.floor(towerRoll(L)*(i+1));
      [L.pattern[i],L.pattern[j]]=[L.pattern[j],L.pattern[i]];
    }
  }
  const pick=L.pattern.pop();
  if(pick===4)L.pattern.push(5); // A ladder always starts on a stable beam.
  return pick;
}
function growTower(L) {
  // Adjacent ledges always fit within the horizontal and vertical reach of two jumps.
  let a=L.platforms[L.platforms.length-1];
  while(a.y>L.peak-600) {
    const n=++L.rows, difficulty=Math.min(1,n/55);
    const pick=towerPick(L), ladder=pick===5;
    const w=Math.round(91-difficulty*26+towerRoll(L)*12);
    const dy=ladder?119:Math.round(39+towerRoll(L)*21+difficulty*12);
    const dx=ladder?0:Math.round(74+towerRoll(L)*42+difficulty*16);
    const side=a.mark-dx<55?1:a.mark+dx>265?-1:towerRoll(L)<.5?1:-1;
    const x=clamp(a.mark+dx*side,62,258);
    const kind=ladder||pick===4?'beam':pick===3||pick===8?'mist':pick===6||pick===1&&n>9?'lift':pick===7?'flower':'cloud';
    const next=platform([Math.round(x-w/2),a.y-dy,w,kind,kind==='lift'?15:0]);
    if(ladder) L.ladders.push({x,top:next.y,bottom:a.y});
    if(pick===2||pick===6||pick===0) L.stars.push({x,y:next.y-22});
    L.platforms.push(next); a=next;
  }
}
function climbTower(L,p,emit) {
  if(!L.running) return;
  L.peak=Math.min(p.y,L.peak);
  L.height=Math.floor((210-L.peak)/5);
  L.fog=Math.min(L.peak+145,L.fog-(17+Math.min(41,L.height*.055))*STEP);
  for(const s of L.stars) {
    if(!s.taken&&Math.abs(p.x-s.x)<20&&Math.abs(p.y-15-s.y)<23) {
      s.taken=true; L.gems++;
      burst(L,s.x,s.y,15,['#ffd245','#fff7d2'],63,true);
      emit('gem');
    }
  }
  L.score=L.height+L.gems*20;
  if(p.y>L.fog) { emit('lose'); return; }
  if(L.platforms[0].y>L.fog+140) {
    while(L.platforms.length>1&&L.platforms[0].y>L.fog+140) L.platforms.shift();
    L.stars=L.stars.filter(s=>s.y<L.fog&&!s.taken);
    L.ladders=L.ladders.filter(a=>a.top<L.fog);
  }
  growTower(L);
}
