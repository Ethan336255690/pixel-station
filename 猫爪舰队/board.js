'use strict';

const Board=((B,V)=>{
  const W=1000,H=650,TW=110,TH=86,L=60,T=66;
  const mid=p=>[L+(B.x(p)+.5)*TW,T+(B.y(p)+.5)*TH];
  const navy='#121c34';
  const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
  function frame(c,x,y,w,h,size,color) {
    rect(c,x,y,w,size,color);rect(c,x,y+h-size,w,size,color);
    rect(c,x,y,size,h,color);rect(c,x+w-size,y,size,h,color);
  }
  function bars(c,x,y,w,layers) {
    for(const [height,color] of layers){ rect(c,x,y,w,height,color);y+=height; }
  }
  function label(c,s,x,y,size,color='#fff',edge=navy) {
    c.font=`900 ${size}px "Arial","Microsoft YaHei",sans-serif`;
    c.textAlign='center';c.textBaseline='middle';
    c.lineWidth=Math.ceil(size/4);c.lineJoin='round';c.strokeStyle=edge;
    c.strokeText(s,Math.round(x),Math.round(y)); c.fillStyle=color;c.fillText(s,Math.round(x),Math.round(y));
  }
  function line(c,x,y,a,b,width,color) {
    c.lineWidth=width;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
  }
  function glow(c,x,y,r,col) {
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,r*.30,0,0,Math.PI*2);c.fill();
  }
  function spark(c,x,y,r,color) {
    rect(c,x-1,y-r,2,r*2,color);rect(c,x-r,y-1,2*r,2,color);
    rect(c,x-r*.4,y-r*.4,r*.8,r*.8,color);
  }
  function corners(c,x,y,w,h,l,s,color) {
    for(let i=0;i<2;i++) for(let j=0;j<2;j++) {
      rect(c,x+i*(w-l),y+j*(h-s),l,s,color);
      rect(c,x+i*(w-s),y+j*(h-l),s,l,color);
    }
  }
  // 甲板木纹只在更换地图时绘制一次。
  let deck,deckStage;
  function planks(b) {
    deckStage=b.stage;
    deck=document.createElement('canvas');deck.width=W;deck.height=H;
    const c=deck.getContext('2d');
    let seed=989;
    const random=m=>{seed=seed*16807%2147483647;return Math.floor(seed/2147483647*m);};
    const right=L+TW*8,bot=T+TH*6;
    const shadow='#251e31',iron='#263552',brass='#efad51';
    const peg=(x,y)=>{
      rect(c,x-5,y-5,11,11,navy);
      rect(c,x-3,y-3,7,7,'#af6132');
      rect(c,x-3,y-3,6,4,'#ffe68b');
    };
    rect(c,L-14,T+12,TW*8+28,TH*6+49,'#0017477d');
    rect(c,L-22,T-18,TW*8+44,TH*6+70,navy);
    rect(c,L-17,T-13,TW*8+34,TH*6+59,'#8c4930');
    for(let i=0;i<16;i++) {
      const a=L+i*TW/2;
      bars(c,a,bot,TW/2-2,[[27,'#984f31'],[6,'#733628'],[6,'#492537'],[6,iron]]);
      rect(c,a,bot+22,3,14,'#743228');
      if(i%2===0) rect(c,a+10,bot+24,24,3,'#b86a39');
    }
    bars(c,L-18,bot+6,TW*8+36,[[6,'#fcbb66'],[9,'#b46235'],[4,'#5c3030']]);
    bars(c,L-18,T-15,TW*8+36,[[5,'#ffe296'],[7,'#d38443'],[4,'#743934']]);
    for(let i=0;i<=8;i++){
      const x=L+i*TW;
      for(const y of [T-17,bot+4]){
        const bottom=y>bot;
        rect(c,x-11,y,22,bottom?45:17,navy);
        rect(c,x-8,y+2,16,bottom?39:13,iron);
        rect(c,x-8,y+2,16,4,'#637794');
        if(bottom) {rect(c,x-8,y+20,16,3,'#0d182d');peg(x,y+31);}
        peg(x,y+9);
      }
    }
    for(const x of [L-20,right+2]){
      rect(c,x,T,16,TH*6,shadow);rect(c,x+3,T,11,TH*6,'#c0733a');
      rect(c,x+3,T,4,TH*6,'#ffc064');
      for(let j=0;j<6;j++){
        const y=T+j*TH;
        rect(c,x-1,y,19,4,'#6f362a');peg(x+7,y+43);
      }
    }
    for(const p of B.tiles) {
      const a=L+B.x(p)*TW,z=T+B.y(p)*TH;
      if(!B.dry(b,p)){
        c.clearRect(a,z,TW,TH);
        frame(c,a,z,TW,TH,5,'#192039');
        rect(c,a+5,z+4,TW-10,19,'#542c35');
        rect(c,a+6,z+6,TW-12,6,'#884330');
        rect(c,a+5,z+22,TW-10,5,'#172039');
        for(let j=0;j<9;j++){
          const x=a+6+j*11;
          rect(c,x,z,9,3+random(13),'#ac633c');
          rect(c,x,z+TH-5-random(7),9,6,'#8a4835');
        }
        continue;
      }
      const even=(B.x(p)+B.y(p))%2===0;
      const wood=even?['#cf864d','#d79052','#d68b53','#d68e52']:['#e79f5b','#e6a25e','#e49a56','#e79e5d'];
      rect(c,a,z,TW,TH,'#653637');
      for(let j=0;j<3;j++){
        const y=z+2+27*j;
        bars(c,a+2,y,TW-4,[[2,even?'#edaa68':'#fbc17b'],[23,wood[random(4)]],[2,even?'#bb7143':'#ce8045']]);
        for(let k=0;k<8;k++) {
          const x=a+6+random(84);
          rect(c,x,y+4+random(8)*2,Math.min(a+TW-6-x,6+2*random(14)),2,k%2?'#893a201c':'#ffe59238');
        }
      }
      rect(c,a+2,z+2,3,81,'#ffdd9250');
      rect(c,a+TW-5,z+2,3,82,'#7434264a');
      rect(c,a+2,z+TH-5,TW-4,3,'#9a5032');
      for(const x of [a+8,a+TW-13])for(const y of [z+8,z+TH-12]){
        rect(c,x,y,5,5,'#9a5239');rect(c,x,y,3,2,'#ffcc85');
      }
    }
    for(const a of [L-13,right+12]) {
      for(const z of [T-7,T+TH*3,bot+12]) {
        rect(c,a-18,z-15,36,51,navy);
        bars(c,a-14,z-13,28,[[16,'#f7b462'],[12,'#9c4e2d'],[14,iron],[4,'#472436']]);
        rect(c,a-9,z-10,18,10,'#b96c38');rect(c,a-6,z-7,10,5,'#ffce74');
        for(let k=0;k<3;k++) {
          const y=z+9+k*6;
          rect(c,a-19,y,38,6,shadow);rect(c,a-18,y,36,4,brass);
          for(let x=a-17;x<a+15;x+=8) rect(c,x+k*2,y,4,3,'#ffe7a7');
        }
      }
    }
    // 船腹中段的鎏金铭牌
    const x=W/2,z=bot+19;
    rect(c,x-39,z,78,31,navy); rect(c,x-31,z+24,62,11,navy);
    rect(c,x-35,z+3,70,23,brass);rect(c,x-26,z+25,52,6,brass);
    rect(c,x-31,z+5,62,19,iron);rect(c,x-23,z+20,46,8,iron);
    for(const d of [-1,1]) {
      rect(c,x+d*18-6,z+11,12,3,brass);rect(c,x+d*16-4,z+16,8,3,brass);
    }
    rect(c,x-6,z+14,12,8,'#ffe07a');
    for(let i=0;i<4;i++)rect(c,x-9+i*5,z+7+(i===0||i===3?3:0),4,5,'#ffe07a');
  }

  function warnings(c,b,v,t) {
    const pulse=(Math.sin(t*.005)+1)/2;
    const watching=B.byId(b,v.inspect);
    const zones=watching?.side==='foe'?B.zone(b,watching):null;
    for(const p of B.tiles) {
      const [x,y]=mid(p);
      if(!B.dry(b,p)) {
        for(let j=0;j<3;j++){
          const x0=x-36+(j*30+Math.floor(t/90))%67;
          rect(c,x0,y+4+j*10,12,3,'#b5f9ffb0');
          rect(c,x0-5,y+j*10,6,3,'#b5f9ff90');
        }
        continue;
      }
      const move=v.moves.includes(p);
      const threat=v.threat.get(p);
      const targeted=zones?zones.includes(p):threat;
      const shifted=v.prior&&threat?.some(id=>!v.prior.get(p)?.includes(id));
      const safe=v.prior?.has(p)&&!threat;
      const unit=B.at(b,p);
      const focus=v.focus===p;
      const canFire=v.targets.includes(p);
      const inArea=v.area.includes(p);
      const l=x-TW/2+3,top=y-TH/2+3,w=TW-6,h=TH-6;
      if(v.aiming&&!canFire) rect(c,l,top,w,h,'#16244764');
      if(move||(v.aiming&&canFire)) {
        rect(c,l,top,w,h,move?'#00b8bb98':'#ffb32f78');
        frame(c,l,top,w,h,3,move?'#a3fcf5':'#ffea7a');
        if(!targeted && move) {
          rect(c,x-5,y-5,10,10,'#1858707d');
          rect(c,x-4,y-5,8,8,'#c5fff2');
        }
      }
      if(targeted) {
        rect(c,l,top,w,h,zones||shifted?'#ed103dad':move?'#e8203998':'#ef263e76');
        frame(c,l,top,w,h,3,zones||shifted?'#fff1a6':'#ff6750');
        if(!unit) {
          // 刻意保留不依赖颜色的斜纹和准星。
          for(let j=0;j<5;j++) line(c,l+4+20*j,top+h-5,l+14+20*j,top+h-15,4,'#ffdb8960');
          const a=move?11:15;
          corners(c,x-a,y-a,2*a,2*a,9,3,'#ffdbb1');
          rect(c,x-3,y-3,6,6,'#fff5d5');
        }
        if(move) corners(c,l,top,w,h,15,4,'#78ffe5');
      } else if(threat && zones) {
        frame(c,l,top,w,h,2,'#e6523a');
      } else if(safe) {
        rect(c,l,top,w,h,'#4ee4a950');
        frame(c,l,top,w,h,3,'#94ffce');
      }
      if(v.aiming&&canFire&&!unit&&!targeted) {
        rect(c,x-3,y-9,6,18,'#fffad3');rect(c,x-9,y-3,18,6,'#fffad3');
      }
      if(canFire&&unit && unit.side!=='cat' && unit.type!=='$') {
        corners(c,l,top,w,h,20,6,'#842a26');
        corners(c,l,top,w,h,19,4,'#fff0a0');
      }
      if(inArea) {
        rect(c,l,top,w,h,'#fff99c5e');
        frame(c,l,top,w,h,4,'#fffba0');
      }
      if(unit?.id===v.hero) {
        rect(c,l,top,w,h,'#ffd33133');
        frame(c,l,top,w,h,4,'#fff395');
        corners(c,l-2,top-2,w+4,h+4,19,6,'#fff5b8');
        glow(c,x,y+22,43,'#ffd745');
        glow(c,x,y+22,36,'#fff29a');
      }
      if(focus) {
        const color=v.preview||unit?'#fffdfa':'#ffdac6';
        frame(c,l,top,w,h,4,color);
        corners(c,l-4,top-4,w+8,h+8,16,6,`rgba(255,255,255,${.75+.25*pulse})`);
        if(move) {
          const mover=B.byId(b,v.hero);
          const path=B.paths(b,mover).get(p);
          if(path) for(const q of path) {
            const [a,z]=mid(q);rect(c,a-5,z-5,10,10,'#05494e');rect(c,a-4,z-4,8,8,'#fffdcc');
          }
        }
      }
    }
  }

  function dangerNumbers(c,b,v) {
    const watch=B.byId(b,v.inspect);
    for(const [p,attackers] of v.threat){
      const ids=watch?.side==='foe'?attackers.filter(id=>id===v.inspect):attackers;
      if(!ids.length)continue;
      const [x,y]=mid(p);
      const tx=x-39,ty=y-29;
      const value=ids.reduce((sum,id)=>sum+B.hurtBy(b,B.byId(b,id)),0);
      const w=value>9?35:27;
      rect(c,tx-14,ty-13,w,26,'#831931');
      rect(c,tx-12,ty-11,w-4,22,'#d52c30');
      label(c,value,tx-14+w/2,ty+1,19,'#fff6dc','#a52227');
    }
    if(v.prior) for(const p of v.prior.keys()) {
      if(v.threat.has(p)) continue;
      const [x,y]=mid(p);
      rect(c,x-51,y-41,23,22,'#095f59');
      line(c,x-47,y-31,x-41,y-25,4,'#acffe6');
      line(c,x-42,y-25,x-32,y-36,4,'#acffe6');
    }
  }

  function arrow(c,x,y,angle,color,scale=1) {
    c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
    for(const [s,fill] of [[3,navy],[0,color]]) {
      for(let i=0;i<4;i++) rect(c,-11+3*i-s,-5+3*i-s,22-6*i+2*s,4+2*s,fill);
    }
    c.restore();
  }
  function health(c,u,x,y,after) {
    const w=u.type==='k'?92:75,h=17;
    const left=Math.round(x-w/2),top=Math.round(y-h/2);
    const color=u.side==='cat'?'#45e995':u.side==='foe'?'#ff5745':'#ffcc44';
    const num=u.max>=10?24:19;
    const len=w-num-6;
    rect(c,left,top,w,h,'#0d1429');
    rect(c,left+3,top+3,len,11,'#462b38');
    const now=Math.round(len*u.hp/u.max);
    const then=Math.round(len*(after?.hp??u.hp)/u.max);
    rect(c,left+3,top+3,now,11,color);
    rect(c,left+3,top+3,now,3,'#ffffff66');
    if(now!==then) rect(c,left+3+Math.min(now,then),top+3,Math.abs(now-then),11,'#ffffff');
    if(u.max<13)for(let i=1;i<u.max;i++) rect(c,left+3+Math.floor(len*i/u.max),top+3,1,11,'#12132a60');
    label(c,u.hp,left+w-num/2-1,top+9,17);
    if(u.shield>0) {
      rect(c,left-2,top-17,22,17,'#1254ac');label(c,'+'+u.shield,left+9,top-8,14,'#afffff');
    }
  }
  function drawUnit(c,u,x,y,t,v,b,moving=false) {
    const isCat=u.side==='cat',object=u.side==='item',boss=u.type==='k';
    const active=v.hero===u.id;
    const spent=isCat && u.acted;
    const bob=object?0:Math.floor((Math.sin(t*.004+u.pos)+(moving?0:1))*(active?2.5:1.55));
    const z=y+28-bob, art=V.units[u.type].art;
    const w=boss?111:object?70:96,h=boss?102:object?71:86;
    glow(c,x,y+22,object?32:38,'#371e2866');
    glow(c,x,y+22,object?25:30,'#2a152866');
    if(spent && !active) c.globalAlpha=.77;
    Art.sprite(c,art,x,z,w,h,u.type==='A');
    c.globalAlpha=1;
    const after=v.preview?.next&&B.byId(v.preview.next,u.id);
    if(!object||u.type==='$') health(c,u,x,y+33,after);
    if(active) arrow(c,x,z-102+Math.round(3*Math.sin(t*.007)),0,'#ffde38',1.13);
    if(u.marked) {
      rect(c,x+23,y-36,24,20,'#842c54');
      label(c,'+'+B.combo(b),x+35,y-25,15,'#fff28a');
    }
    if(u.elite) {
      rect(c,x-16,z-97,32,17,navy);
      rect(c,x-14,z-92,28,10,'#ffbd24');
      for(let i=0;i<3;i++) rect(c,x-14+i*11,z-99,6,11,'#fff189');
      rect(c,x-3,z-92,6,7,'#ff5646');
    }
    if(spent) {
      rect(c,x+21,y-35,22,22,navy);
      const col=u.guarding?'#61cbff':'#87f6bf';
      if(u.guarding) label(c,'盾',x+32,y-24,14,col);
      else {line(c,x+24,y-24,x+30,y-18,4,col);line(c,x+29,y-18,x+39,y-30,4,col);}
    }
    if(u.type==='*') {
      const a=Math.floor(t/130)%4;
      spark(c,x+7+a*2,z-69-a,4+a,a<2?'#ffffca':'#ff9a10');
    }
  }

  let animation=null,tail=[];
  function play(before,events,rate,sound,announce,done) {
    tail=[];
    let t=0;
    const steps=[];
    for(const ev of events) {
      const duration=({move:Math.min(330,ev.path?.length*97),cast:255,attack:448,slide:160,hit:64,fall:220,
        boom:120,spawn:115,guard:70,heal:30})[ev.kind];
      steps.push({...ev,t,duration});
      t+=duration;
    }
    animation={scene:before,steps,rate,sound,announce,start:performance.now(),length:t+175,done};
  }
  function finish() {
    if(!animation) return;
    const done=animation.done;
    animation=null;
    done();
  }
  function apply(a,e) {
    const u=B.byId(a.scene,e.id);
    switch(e.kind) {
      case 'move': a.sound('step'); break;
      case 'attack': a.announce(e);a.sound(['o','k','j'].includes(u.type)?'cannon':'blade');break;
      case 'cast': a.sound(e.mode==='ship'?'cannon':{A:'blade',G:'cannon',M:'tide'}[e.id]);break;
      case 'boom':a.sound('crash');break;
      case 'guard':u.shield+=3;u.guarding=true;u.acted=true;a.sound('select');break;
      case 'fall':a.sound('tide');break;
      case 'heal':u.hp=e.hp;u.shield++;break;
      case 'hit':
        u.hp=e.hp;
        if(e.blocked) u.shield-=e.blocked;
        if(e.tag==='碰撞'||u.type==='#') a.sound('crash');
        break;
      case 'spawn':a.scene.units.push(e.unit);break;
    }
  }
  function mix(a,b,f) {return a+(b-a)*f;}
  function moving(poses,e,f) {
    if(e.kind==='fall'){
      const [x,y]=mid(e.from);
      poses.set(e.id,[x+e.dx*f*TW*.84,y+e.dy*f*TH*.84-34*Math.sin(f*Math.PI)]);
    } else {
      const i=Math.min(e.path.length-1,Math.floor(f*e.path.length));
      const a=mid(i===0?e.from:e.path[i-1]),b=mid(e.path[i]);
      const t=f*e.path.length-i;
      poses.set(e.id,[mix(a[0],b[0],t),mix(a[1],b[1],t)-Math.sin(t*Math.PI)*10]);
    }
  }
  function tick(a,t) {
    const now=(t-a.start)*a.rate;
    if(now>a.length) {
      if(a.rate===1)tail=a.steps.filter(e=>e.started&&now-e.t<650).map(e=>({e,at:a.start+e.t}));
      finish();return null;
    }
    const poses=new Map(),fx=[];
    for(const e of a.steps){
      if(now<e.t) break;
      const age=now-e.t, progress=Math.min(1,age/e.duration);
      if(!e.started){e.started=true;apply(a,e);}
      if(['fall','move','slide'].includes(e.kind)) {
        if(progress<1) moving(poses,e,progress);
        else if(e.kind!=='fall') B.byId(a.scene,e.id).pos=e.pos;
      } else if(e.kind==='cast'||e.kind==='attack'){
        if(progress<1 && e.mode!=='ship') {
          const [x,y]=mid(e.from),dx=Math.sign(B.x(e.pos)-B.x(e.from)),dy=Math.sign(B.y(e.pos)-B.y(e.from));
          const l=Math.sin(progress*Math.PI);
          poses.set(e.id,[x+dx*l*16,y+dy*l*13-11*l]);
        }
      }
      if(age<650) fx.push({e,age,progress});
    }
    return {poses,fx};
  }
  function burst(c,x,y,age,col) {
    const f=age/365;
    if(f>=1)return;
    c.save();c.globalAlpha=1-f;
    for(let j=0;j<16;j++){
      const d=6+f*(45+(j*7)%29);
      const a=j*Math.PI/8;
      const k=14-(j%4)*2;
      rect(c,x+Math.cos(a)*d-k/2,y+Math.sin(a)*d*.82+f*f*24-k/2,k,k,col[j%col.length]);
    }
    c.restore();
  }
  function effect(c,{e,age,progress:f}) {
    if(e.pos===undefined) return;
    const [x,y]=mid(e.pos);
    if(e.kind==='cast'||e.kind==='attack'){
      const hostile=e.kind==='attack', aqua=e.id==='M'&&!hostile;
      const magic=aqua?['#66fff6','#5abbff','#ffffff']:['#ffca32','#ff7642','#ffee9b','#fff'];
      if(f<1){
        for(const q of e.cells) {
          const [tx,ty]=mid(q);
          rect(c,tx-TW/2+2,ty-TH/2+2,TW-4,TH-4,hostile?'#ff473485':'#ffdf5f85');
          frame(c,tx-TW/2+3,ty-TH/2+3,TW-6,TH-6,4,hostile?'#ff7d62':'#fffc8d');
        }
        if(e.type==='p') {
          for(const p of e.cells){
            const [tx,ty]=mid(p);
            const sx=mix(x,tx,f),sy=mix(y,ty,f);
            line(c,sx,sy,sx+(tx-x)*.17,sy+(ty-y)*.17,10,'#4a322f');
            line(c,sx,sy,sx+(tx-x)*.17,sy+(ty-y)*.17,5,'#fff9aa');
          }
        } else if(e.type==='j'||e.type==='k'){
          for(const p of e.cells){
            const [a,z]=mid(p);
            if(e.type==='j') {
              const blink=Math.floor(age/65)%2?1:-1;
              for(const [width,color] of [[12,'#c13ae9'],[5,'#fff9db']]){
                line(c,a-7*blink,z-57,a+14*blink,z-29,width,color);
                line(c,a+14*blink,z-29,a-10*blink,z-14,width,color);
                line(c,a-10*blink,z-14,a+10*blink,z+14,width,color);
              }
            } else {
              const high=1-Math.pow(1-f,2);
              for(let i=0;i<12*high;i++) {
                const w=16-i;
                const xx=a+Math.round(Math.sin(i*.4+f*3)*12);
                rect(c,xx-w-3,z+26-i*6,2*w+6,9,'#1a173b');
                rect(c,xx-w,z+28-i*6,2*w,7,i%2?'#882ca0':'#a445bd');
                if(i%2===0)rect(c,xx+w-5,z+28-i*6,6,5,'#ffb2e1');
              }
            }
          }
        } else if((e.id==='A' && e.mode!=='ship')||e.type==='c') {
          c.lineCap='square';c.lineWidth=11;c.strokeStyle='#ffb21d';
          const r=e.mode==='special'?103:48;
          const angle=Math.PI*2*f;
          c.beginPath();c.ellipse(x,y,r,r*.77,0,angle-2.3,angle);c.stroke();
          c.lineWidth=6;c.strokeStyle='#fff';c.stroke();
        } else if(e.id==='M'&&e.mode==='special') {
          for(const q of e.cells)burst(c,...mid(q),age,['#6ef7b8','#aeffff','#fff']);
        } else if(e.from!==e.pos || e.mode==='ship') {
          const [a,z]=e.mode==='ship'?[x-130,-90]:mid(e.from);
          const arc=e.mode==='ship'||e.type==='s'?0:85;
          if(e.type==='s')line(c,a,z,mix(a,x,f),mix(z,y,f),8,'#222948');
          for(let j=4;j>=0;j--){
            const g=Math.max(0,f-j*.045);
            const cx=mix(a,x,g),cy=mix(z,y,g)-arc*Math.sin(Math.PI*g);
            if(!j) {rect(c,cx-12,cy-12,24,24,navy);rect(c,cx-7,cy-8,10,6,'#aacef9');}
            else rect(c,cx-6,cy-6,14,14,magic[j%3]);
          }
        }
      }
      if(f>=1) for(const p of e.cells) burst(c,...mid(p),age-e.duration,magic);
    }
    if(e.kind==='boom') burst(c,x,y,age,['#ff532a','#ffbb22','#fff59f']);
    if(e.kind==='spawn') burst(c,x,y,age,['#80ebff','#fff']);
    if(e.kind==='fall') burst(c,x+e.dx*TW*.75,y+e.dy*TH*.75,age,['#91e6ff','#fff']);
    if(e.kind==='hit'||e.kind==='heal'||e.kind==='guard') {
      const damage=e.kind==='hit';
      const s=damage?(e.tag==='落海'?'落海':(e.n>0?(e.tag?e.tag+' ':'')+'−'+e.n:'格挡')):e.kind==='heal'?`+${e.n}`:'格挡';
      const color=damage?(e.n>0?'#fff3a1':'#77efff'):e.kind==='heal'?'#64ffb5':'#95ecff';
      c.save(); c.globalAlpha=Math.min(1,(650-age)/190);
      const n=['碰撞','反击','爆炸','落海'].includes(e.tag)?1:0;
      const z=y-32-64*age/650+n*27;
      if(age<100&&damage) glow(c,x,y,36,'#ffe9a7dd');
      label(c,s,x,z,age<120?33:27,color,damage&&e.n?'#871e38':navy);
      c.restore();
    }
  }

  function prediction(c,b,v){
    const pre=v.preview;
    if(!pre) return;
    for(const u of b.units){
      if(!u.hp) continue;
      const next=B.byId(pre.next,u.id);
      const [x,y]=mid(u.pos);
      const fall=pre.events.find(e=>e.kind==='fall'&&e.id===u.id);
      if(!v.endForecast&&(next.pos!==u.pos||fall)&&u.id!==v.hero) {
        const [l,h]=mid(next.pos);
        const a=l+(fall?fall.dx*78:0),z=h+(fall?fall.dy*66:0);
        line(c,x,y+5,a,z+5,9,navy);line(c,x,y+5,a,z+5,5,'#ffeb5d');
        arrow(c,a,z+5,Math.atan2(z-y,a-x)-Math.PI/2,'#ffe049');
      }
      if(next.hp!==u.hp) {
        const n=next.hp-u.hp;
        const s=fall?'落海':n>0?'+'+n:next.hp===0?'击破':String(n);
        label(c,s,x,y-35,21,n>0?'#80ffab':'#fff5c5',n>0?'#125b61':'#98203a');
      }
    }
  }
  function draw(canvas,b,v,t) {
    if(!canvas||!b||!v)return;
    const c=canvas.getContext('2d');
    let motion;
    if(animation) {
      b=animation.scene;
      motion=tick(animation,t);
      if(!motion) return;
      v={hero:null,threat:new Map(),moves:[],targets:[],area:[]};
    }
    if(deckStage!==b.stage) planks(b);
    c.clearRect(0,0,W,H);c.save();c.imageSmoothingEnabled=false;
    const boom=motion?.fx.find(f=>f.e.kind==='boom'&&f.age<140);
    if(boom)c.translate(Math.round(5*Math.sin(t/13)),Math.round(5*Math.cos(t/11)));
    for(let j=0;j<45;j++){
      const x=24+(j*97+Math.floor(t/65))%936;
      const y=628+Math.round(8*Math.sin(x*.05+t*.002))+j%7;
      rect(c,x,y,5+j%17,3,'#bdfffdaf');
    }
    c.drawImage(deck,0,0);
    warnings(c,b,v,t);
    const visible=b.units.filter(u=>u.hp>0).sort((a,d)=>a.pos-d.pos);
    for(const u of visible){
      const pos=motion?.poses.get(u.id);
      const [a,z]=pos||mid(u.pos);
      drawUnit(c,u,a,z,t,v,b,!!pos);
    }
    if(motion) for(const f of motion.fx) effect(c,f);
    else {
      dangerNumbers(c,b,v);prediction(c,b,v);
      if(tail.length) {
        tail=tail.filter(item=>t-item.at<650);
        if(!v.preview) for(const item of tail)effect(c,{e:item.e,age:t-item.at,progress:1});
      }
    }
    c.restore();
  }
  function locate(canvas,event) {
    const r=canvas.getBoundingClientRect();
    const x=(event.clientX-r.left)*W/r.width;
    const y=(event.clientY-r.top)*H/r.height;
    if(x<L||x>=L+8*TW||y<T||y>=T+6*TH) return -1;
    return Math.floor((x-L)/TW)+8*Math.floor((y-T)/TH);
  }
  return {draw,locate,play,finish};
})(Battle,Voyage);
