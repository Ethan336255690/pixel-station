'use strict';

// Each post office has a supply crate and a broken link to a treasure island.
// Opening the chest on that island lowers a second bridge to the addressee.
const Isles=(()=>{
  const {box,oval,rect,line,shine,dice}=Art;
  const cx=656,cy=526,dx=418,dy=326,rx=166,ry=122;
  const sites=[
    [0,0,'风铃邮局',0], [0,-1,'麦香岛',0],[1,0,'赤帆港',1],[0,1,'月钟屿',2],[-1,0,'雪灯湾',3],
    [-1,-1,'松果洲',4],[1,-1,'萤石礁',5],[1,1,'黄铜滩',6],[-1,1,'星鲸湾',7]
  ].map(([u,v,name,k],id)=>({id,name,k,x:cx+u*dx,y:cy+v*dy}));
  const cargo=['绒线围巾','香草种子','铜船舵','水晶钟摆'];
  const names=['奶奶','麦麦','赤尾','阿梧'];
  const replies=['这条围巾，和我小时候戴的一样暖。','等明年春天，岛上就能闻到香草面包的味道啦！',
    '正好赶上潮水。扬帆，去接远方的朋友！','钟声回来了。听，连海浪都在跟着唱。'];
  const ink='#282643',cream='#fff4cd',gold='#ffc451';
  function bridge(from,to,i,kind) {
    const a=sites[from],b=sites[to], horizontal=a.x!==b.x;
    const u=Math.sign(b.x-a.x),v=Math.sign(b.y-a.y);
    return {from,to,i,kind,horizontal,u,v,x:a.x+u*(rx-20),y:a.y+v*(ry-19),
      length:horizontal?dx-2*(rx-20):dy-2*(ry-19)};
  }
  const bridges=[];
  for(let i=0;i<4;i++) bridges.push(bridge(0,i+1,i,''),bridge(i+1,i+5,i,'fixed'),bridge(i+5,(i+3)%4+1,i,'parcel'));
  function open(log,a) { return !a.kind||!!(log[a.kind]&(1<<a.i)); }
  const firstOrders=[0,1,2,3];
  function fresh(previous) {
    const orders=firstOrders.slice();
    if(previous) {
      for(let i=3;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [orders[i],orders[j]]=[orders[j],orders[i]];
      }
      const last=previous.orders||firstOrders;
      if(orders.every((n,i)=>n===last[i])) orders.push(orders.shift());
    }
    return {x:cx,y:cy+25,wood:0,fixed:0,parcel:0,sent:0,shells:0,done:false,orders};
  }
  function make(log) {
    // Each chest has a recipient. Bridges still open locally, every post is reachable from the hub.
    const L={mode:'isles',log,orders:log.orders||firstOrders,width:2*cx,height:2*cy,objects:[],particles:[],time:0,focus:-1};
    const add=(site,x,y,type,i=0,solid=false)=>{
      const o={x:site.x+x,y:site.y+y,type,i,solid};
      L.objects.push(o); return o;
    };
    for(const s of sites) {
      const i=(s.id-1)%4;
      const trees=s.id===0?[[-98,-51],[107,-57],[111,51],[-104,59]]:
        s.id<5?[[-104,-43],[-95,56],[116,44]]:[[-109,-52],[109,-48],[31,-67],[116,32]];
      for(const [x,y] of trees) add(s,x,y,'tree',s.k,true);
      if(s.id<5) add(s,56,-37,'house',i,true);
      else add(s,-62,-37,'landmark',i,true);
      if(!s.id) add(s,43,9,'office');
      else if(s.id<5) {
        add(s,-46,-16,'wood',i);
        add(s,54,18,'npc',L.orders.indexOf((i+1)%4));
      } else {
        add(s,31,16,'parcel',i);
        add(s,L.orders[i]===i?-88:77,55,'shells',i);
      }
    }
    for(const a of bridges) if(a.kind==='fixed')
      L.objects.push({type:'fixed',i:a.i,x:a.x-7*a.u,y:a.y-7*a.v});
    L.objects.sort((a,b)=>a.y-b.y);
    L.solids=L.objects.filter(a=>a.solid);
    L.items=L.objects.filter(a=>!a.solid);
    return L;
  }
  function spawn(log) {
    return {x:log.x,y:log.y,dir:1,ground:true,vx:0,vy:0,step:0,walk:false,ready:false};
  }
  function walkable(L,x,y) {
    const land=sites.some(s=>((x-s.x)/(rx-4))**2+((y-s.y)/(ry-3))**2<=1);
    if(!land&&!bridges.some(a=>{
      if(!open(L.log,a)) return false;
      const u=x-a.x,v=y-a.y,along=u*a.u+v*a.v;
      return along>=0&&along<=a.length&&Math.abs(a.horizontal?v:u)<18;
    })) return false;
    return !L.solids.some(o=>o.type==='tree'?Math.abs(x-o.x)<11&&Math.abs(y-o.y+3)<8:
      Math.abs(x-o.x)<27&&y>o.y-33&&y<o.y+3);
  }
  function used(log,a) {
    return a.type==='office'?log.done:!!(log[a.type==='npc'?'sent':a.type]&(1<<a.i));
  }
  function target(L,p) {
    const log=L.log;
    if(log.done&&log.shells!==15) return L.items.find(o=>o.type==='shells'&&!used(log,o));
    if(log.sent===15) return L.items.find(o=>o.type==='office');
    let choice,dist=Infinity;
    for(let i=0;i<4;i++) {
      const bit=1<<i;
      if(log.sent&bit) continue;
      const type=log.parcel&bit?'npc':log.fixed&bit?'parcel':log.wood&bit?'fixed':'wood';
      const obj=L.items.find(o=>o.type===type&&o.i===i);
      const d=(obj.x-p.x)**2+(obj.y-p.y)**2;
      if(i===L.focus) return obj;
      if(d<dist) { dist=d; choice=obj; }
    }
    return choice;
  }
  // Guide the player to a walkable bridge first instead of pointing across open water.
  function waypoint(L,p) {
    const dest=target(L,p);
    const nearest=o=>sites.reduce((a,b)=>Math.hypot(b.x-o.x,b.y-o.y)<Math.hypot(a.x-o.x,a.y-o.y)?b:a);
    const here=nearest(p),goal=nearest(dest);
    if(here===goal) return dest;
    const queue=[goal.id], visited=new Set(queue);
    for(const id of queue) {
      for(const a of bridges) {
        const neighbor=a.from===id?a.to:a.to===id?a.from:-1;
        if(neighbor===-1||!open(L.log,a)||visited.has(neighbor)) continue;
        if(neighbor===here.id) {
          const aim=sites[id],axis=aim.x===here.x?'x':'y';
          if(Math.abs(p[axis]-here[axis])>16) {
            const nudge={x:here.x,y:here.y},along=axis==='x'?'y':'x';
            nudge[along]+=Math.sign(aim[along]-here[along])*85;
            return nudge;
          }
          return aim;
        }
        visited.add(neighbor); queue.push(neighbor);
      }
    }
    return dest;
  }
  function guide(L,p) {
    const a=target(L,p), i=a.i;
    if(a.type==='shells') return '去'+sites[i+5].name+'，在花丛里寻找星贝';
    if(a.type==='office') return L.log.done?'星贝已集齐，回邮局结束旅程':'回到风铃邮局，向红邮筒报到';
    if(a.type==='wood') return '去'+sites[i+1].name+'，从木料箱取木板';
    if(a.type==='fixed') return '在'+sites[i+1].name+'桥头修复断桥';
    if(a.type==='parcel') return '去'+sites[i+5].name+'打开宝箱';
    const recipient=L.orders[i];
    return '给'+sites[(recipient+3)%4+1].name+'的'+names[recipient]+'送'+cargo[recipient];
  }
  function nearby(L,p) {
    let closest=null,d=33;
    for(const a of L.items) {
      if(a.type!=='office'&&used(L.log,a)) continue;
      const r=Math.hypot(a.x-p.x,a.y-p.y);
      if(r<d) { d=r; closest=a; }
    }
    return closest;
  }
  function action(L,p) {
    const a=nearby(L,p);
    if(!a) return '';
    if(a.type==='npc') return L.log.parcel&(1<<a.i)?'交给'+names[L.orders[a.i]]:'交谈';
    return {office:L.log.sent===15?'结束旅程':'查看委托',wood:'取木板',fixed:'修桥',parcel:'打开宝箱',shells:'拾贝壳'}[a.type];
  }
  function interact(L,p,emit) {
    const a=nearby(L,p), log=L.log;
    if(!a) return;
    const {type,i}=a, bit=1<<i, recipient=L.orders[i];
    if(type==='office') {
      if(log.sent!==15) return emit('hint',guide(L,p));
      log.done=true; emit('voyage'); return;
    }
    if(type==='fixed'&&!(log.wood&bit)) return emit('hint','先到岛上的木料箱取木板');
    if(type==='npc'&&!(log.parcel&bit)) {
      L.focus=i; return emit('hint',names[recipient]+'在等'+sites[i+5].name+'的'+cargo[recipient]);
    }
    if(type!=='shells') L.focus=type==='npc'?-1:i;
    log[type==='npc'?'sent':type]|=bit;
    burst(L,a.x,a.y-12,23,['#ffe565','#fffada','#fc9e41'],85,true);
    emit('found',{type,i,message:{
      wood:'拿到木板，去桥头修桥',fixed:'桥修好了！去'+sites[i+5].name+'寻宝',
      parcel:'获得'+cargo[recipient]+'，通往'+sites[(i+3)%4+1].name+'的桥已放下',
      npc:names[recipient]+'　'+replies[recipient],shells:log.shells===15?'四枚星贝已集齐，解锁海蓝围巾':'捡到一枚藏在花丛里的星贝'
    }[type]});
  }
  function step(L,p,input) {
    L.time+=STEP; particles(L,STEP);
    const h=Number(input.right)-Number(input.left),v=Number(input.down)-Number(input.up);
    const speed=140*STEP/(h&&v?Math.SQRT2:1);
    const x=p.x,y=p.y;
    if(h&&walkable(L,x+h*speed,y)) p.x+=h*speed;
    if(v&&walkable(L,p.x,y+v*speed)) p.y+=v*speed;
    p.walk=x!==p.x||y!==p.y;
    if(h) p.dir=h;
    if(h||v) p.back=v<0&&!h;
    if(p.walk) p.step+=speed;
    L.log.x=p.x; L.log.y=p.y;
  }
  function home(L,p) {
    p.x=L.log.x=cx; p.y=L.log.y=cy+25;
    p.back=false; p.walk=false;
  }

  function terrain(site) {
    const rand=dice(641+site.id*379),{grass:g,flower:f}=Art.palettes[site.k];
    const x=206,y=166;
    return Art.canvas(412,332,()=>{
      // Four-pixel terraces make the beaches irregular without changing the playable shoreline.
      for(const [expand,drop,color] of [[22,7,'#49c8ce'],[16,6,'#83e4d9'],[10,6,'#fffad1'],
        [7,8,'#387583'],[5,5,'#c98355'],[5,2,'#f2b861'],[3,0,'#ffe19a'],[-8,0,g[3]],[-11,-3,g[2]]]) {
        for(let v=-ry-expand;v<=ry+expand;v+=3) {
          const w=Math.round((rx+expand)*Math.sqrt(1-(v/(ry+expand))**2));
          const wobble=Math.round(3*Math.sin(v*.18)+2*Math.sin(v*.067+site.id));
          box(x-w+wobble,y+drop+v,2*w,3,color);
        }
      }
      for(let i=0;i<350;i++) {
        const u=rand(312)-156,v=rand(217)-110;
        if((u/151)**2+(v/105)**2>1) continue;
        const a=x+u,b=y+v;
        if(i%6===0) {
          line(a-4,b-4,a,b,g[3]); line(a+2,b-4,a,b,g[1],2); box(a-2,b-1,2,1,g[4]);
        } else oval(a,b,3+rand(9),1+rand(4),i%3?g[2]:g[1]+'88');
      }
      function path(x0,y0,x1,y1) {
        for(let w=15;w>=10;w-=5) {
          const col=w>10?'#d08e54':'#f6ca7b';
          const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0));
          for(let i=0;i<=n;i+=4) {
            const u=x0+(x1-x0)*i/n,v=y0+(y1-y0)*i/n;
            oval(u,v,w+rand(3),w+rand(3),col);
            if(w===10) { box(u-7+rand(14),v-7+rand(14),2+rand(4),2,rand(2)?'#efb265':'#ffe397'); }
          }
        }
      }
      for(const a of bridges) {
        const d=site.id===a.from?1:site.id===a.to?-1:0;
        if(d) path(x,y,x+a.u*d*(rx-15),y+a.v*d*(ry-14));
      }
      path(x,y,x+40,y+12);
      for(let i=0;i<90;i++) {
        const u=rand(317)-159,v=rand(235)-117;
        if((u/149)**2+(v/106)**2>1||Math.abs(u)<26||Math.abs(v)<23) continue;
        const a=x+u,b=y+v;
        if(i%3) {
          box(a,b,1,4,g[4]); shine(a,b,2,f[rand(3)]); box(a,b,1,1,'#ff9435');
        } else {
          oval(a,b,5,3,g[5]); oval(a-2,b-2,4,3,g[3]); box(a-4,b-4,5,2,g[1]);
        }
      }
      for(const [u,v] of [[-62,53],[41,55],[-69,-49],[84,-32]]) {
        for(let i=0;i<7;i++) {
          const a=x+u+rand(27),b=y+v+rand(13);
          if(site.k===5||site.k===2) {
            line(a,b,a+2,b-5-rand(9),g[5],3); line(a,b,a+2,b-6-rand(7),g[1],2);
            shine(a+2,b-9,1,cream);
          } else {
            box(a,b,1,4,g[4]); shine(a,b,2,f[rand(3)]); box(a,b,1,1,'#fa8346');
          }
        }
      }
      if(site.id<5) {
        Art.fence(x-82,y+42,48); Art.fence(x+30,y+63,58);
      } else {
        for(let j=0;j<12;j++) {
          const a=x+34+j*4,b=y-38+rand(10);
          oval(a,b,6,5,g[5]); oval(a,b-2,6,5,g[3]); box(a-2,b-6,5,2,g[1]); shine(a,b-4,1,f[j%3]);
        }
      }
    });
  }
  function postOffice(x,y) {
    // The central office has a terracotta roof and an envelope sign.
    rect(x-31,y-45,62,46,ink,3);
    box(x-29,y-44,58,42,'#bf7248'); box(x-27,y-40,54,36,'#ffe4a6');
    for(let i=0;i<20;i++) {
      const w=Math.round(36-i*.61);
      box(x-w,y-37-i,w*2,1,ink);
      if(i>0&&i<19) {
        box(x-w+2,y-37-i,w*2-4,1,i%5===1?'#9a3530':'#dc4132');
        for(let j=-w+5;j<w-4;j+=8) box(x+j,y-37-i,2,1,'#ff8b54');
      }
    }
    rect(x-15,y-63,31,24,ink,3); rect(x-13,y-61,27,20,'#166478',2);
    Art.mail(x-8,y-57);
    rect(x-8,y-28,17,27,ink,2); box(x-6,y-26,13,23,'#ae583c');
    box(x-5,y-25,11,21,'#74333b'); box(x-3,y-23,7,8,'#ffce72'); box(x+3,y-12,2,2,gold);
    for(const d of [-1,1]) {
      const u=x+19*d;
      rect(u-7,y-27,14,17,ink); box(u-6,y-26,12,15,'#247587'); box(u-5,y-24,9,11,'#8dded5');
      box(u-1,y-26,2,16,'#b16b44'); box(u-6,y-19,12,2,cream); box(u-9,y-11,18,4,'#87453a');
      for(let n=-1;n<=1;n++) { oval(u+n*5,y-13,3,2,'#477641'); shine(u+n*5,y-15,2,n?'#f04a39':'#ffbc3d'); }
    }
    for(let i=0;i<11;i++) {
      const u=x-27+i*5;
      box(u,y-35,5,6,i%2?'#cd3a37':cream); oval(u+2,y-29,2,2,i%2?'#ff6347':'#fff8ea');
    }
    box(x-11,y-3,23,3,'#e29d5c'); box(x-14,y-1,29,2,'#814030');
  }
  function landmark(x,y,i) {
    const g=Art.palettes[4+i].grass;
    for(const [r,v,color] of [[32,-4,ink],[30,-6,g[4]],[28,-8,g[1]],[24,-8,g[3]]]) oval(x,y+v,r,6,color);
    if(i===0) {
      for(const [u,v,w] of [[2,-9,19],[-17,-4,10],[20,-5,8]]) {
        const a=x+u,b=y+v;
        rect(a-w/2,b-w*1.4,w,w*1.4,ink,3); rect(a-w/2+2,b-w*1.4,w-4,w*1.4-2,cream,2);
        oval(a,b-w*1.5,w,Math.floor(w*.68),ink);
        oval(a,b-w*1.5,w-2,Math.floor(w*.68)-2,'#b33436');
        oval(a-2,b-w*1.7,w-4,Math.floor(w*.46),'#fa5942');
        oval(a-w*.32,b-w*1.8,Math.floor(w*.2),Math.floor(w*.15),cream);
        box(a+w*.37,b-w*1.62,3,3,'#ffdfad');
      }
    } else if(i===1) {
      for(const [a,v] of [[-19,25],[19,29],[0,47]]) {
        for(let j=0;j<v;j++) {
          const w=Math.min(9,v-j), u=x+a*(.48+.52*j/v), b=y-8-j;
          box(u-w,b,w*2+1,1,ink); box(u-w+1,b,w*2-1,1,g[3]);
          box(u-w+1,b,w,1,g[2]); box(u-w+1,b,Math.min(3,w),1,gold);
          if(j>v*.81) box(u-w+1,b,w,1,cream);
        }
      }
    } else if(i===2) {
      for(let j=0;j<10;j++) {
        const a=x+20*Math.cos(j*.628),b=y-27+20*Math.sin(j*.628);
        rect(a-4,b-4,9,9,ink); rect(a-3,b-3,7,7,'#a65c39');
      }
      for(const [r,col] of [[20,ink],[18,gold],[15,'#a35031'],[13,cream]]) oval(x,y-27,r,r,col);
      for(let j=0;j<12;j++) box(x-1+10*Math.cos(j*.524),y-28+10*Math.sin(j*.524),2,2,'#934d33');
      line(x-1,y-36,x-1,y-28,ink,2); line(x-1,y-28,x+6,y-24,ink,2); oval(x,y-27,2,2,'#dd5036');
    } else {
      for(const d of [-1,1]) {
        const u=x+18*d;
        rect(u-4,y-35,9,29,ink); box(u-3,y-34,7,26,'#5a477b'); box(u-2,y-29,2,20,'#eac697');
        rect(u-6,y-39,13,6,ink); box(u-5,y-38,11,4,gold);
        rect(u-4,y-46,9,8,ink); rect(u-3,y-45,7,7,'#fff89f');
      }
      line(x-18,y-33,x,y-26,ink); line(x+18,y-33,x,y-26,ink);
      for(let j=-10;j<=10;j++) {
        const a=Math.round(Math.sqrt(100-j*j));
        box(x-a,y-26+j,a+2,1,ink); box(x-a+1,y-26+j,Math.min(a,5),1,gold);
      }
      shine(x+4,y-26,6,cream);
    }
  }
  function prepare(L) {
    L.land=sites.map(terrain);
    for(const a of L.solids) {
      if(a.type==='tree') a.image=Art.canvas(116,126,()=>Art.tree(58,119,a.i,dice(a.x*2+a.y)));
      else if(a.type==='landmark') a.image=Art.canvas(130,137,()=>landmark(65,133,a.i));
      else if(a.i===-1) a.image=Art.canvas(130,137,()=>postOffice(65,133));
      else if(a.i!==0) a.image=Art.canvas(130,137,()=>Art.house(a.i,65,133,.15));
    }
  }
  function pier(a,log) {
    const enabled=open(log,a);
    const tile=(u,v,w,h,col)=>{
      const x=a.x+a.u*u+(a.horizontal?0:v),y=a.y+a.v*u+(a.horizontal?v:0);
      if(a.horizontal) box(x+(a.u<0?1-w:0),y,w,h,col);
      else box(x,y+(a.v<0?1-w:0),h,w,col);
    };
    for(let u=0;u<=a.length;u+=7) {
      if(!enabled&&u>9&&u<a.length-9) continue;
      tile(u,-21,7,44,'#47364a'); tile(u,-20,6,40,u%2?'#b26a3c':'#c17c43');
      tile(u,-17,6,33,u%2?'#edaf5d':'#f8bf71');
      tile(u,-16,1,30,'#ffdc8d'); tile(u+3,-14,1,12,'#d59458');
      for(const d of [-1,1]) {
        tile(u+2,15*d,2,2,'#7b4035');
        if(u%28===0||!u) {
          tile(u-2,20*d-3,8,7,ink); tile(u-1,20*d-2,6,5,'#a75836'); tile(u-1,20*d-2,5,3,'#ffce70');
        }
      }
    }
  }
  function chest(a,opened) {
    const {x,y,type}=a;
    const wood=type==='wood', side=wood?'#a8623e':'#b33539';
    rect(x-12,y-14,25,14,ink,2); rect(x-11,y-13,23,12,side);
    box(x-10,y-7,21,4,wood?'#dd934f':'#ef5634');
    if(opened) {
      rect(x-12,y-20,25,13,ink,2); rect(x-11,y-19,23,10,'#824235'); box(x-10,y-12,21,4,'#473043');
    } else if(wood) {
      for(let j=0;j<3;j++) {
        const u=x-9+j*6;
        rect(u,y-18+j%2*3,8,10,ink); box(u+1,y-17+j%2*3,6,8,'#e69b51'); box(u+1,y-17+j%2*3,4,3,'#ffe19d');
      }
      box(x-11,y-12,23,3,'#f8b559'); box(x-10,y-11,20,1,cream);
    } else {
      rect(x-12,y-17,25,10,ink,3); rect(x-11,y-16,23,7,'#e73732',2);
      box(x-9,y-15,19,2,'#ff9660'); box(x-10,y-10,21,2,gold);
      rect(x-3,y-11,7,8,ink); box(x-2,y-10,5,6,gold); box(x,y-8,1,3,ink);
    }
    for(const d of [-9,7]) box(x+d,y-13,3,11,wood?'#723d39':gold);
  }
  function object(a,L,p) {
    const {x,y,type,i}=a, t=L.time, log=L.log, inactive=used(log,a);
    if(a.solid) {
      const tree=type==='tree';
      if(p.y<y&&p.y>y-91&&Math.abs(p.x-x)<53) screen.globalAlpha=.35;
      oval(x,y,tree?20:33,5,'#15254345');
      if(a.image) screen.drawImage(a.image,x-(tree?58:65),y-(tree?119:133));
      else Art.house(0,x,y,t);
      screen.globalAlpha=1;
      if(type==='landmark') shine(x+16*Math.sin(t),y-45+6*Math.cos(t*1.8),2,cream);
      return;
    }
    let high=28;
    if(type==='fixed') {
      if(inactive) return;
      rect(x-2,y-19,5,20,ink); box(x-1,y-18,3,17,'#a65838');
      rect(x-11,y-23,23,14,ink); box(x-10,y-22,21,12,'#d47b35');
      for(let j=0;j<3;j++) line(x-10+j*6,y-13,x-7+j*6,y-21,cream,3);
      high=35;
    } else if(type==='office') {
      Art.post(x,y,true,t); high=50;
    } else if(type==='npc') {
      oval(x,y,12,3,'#142d503f'); Art.recipient((L.orders[i]+3)%4,x,y,t); high=49;
      if(inactive) { shine(x+11,y-31,3,cream); return; }
    } else if(type==='shells') {
      if(inactive) return;
      oval(x,y-4,6,4,ink); oval(x,y-5,5,4,'#ffb6ae');
      for(let j=-1;j<=1;j++) line(x,y-2,x+3*j,y-8,cream);
      if(Math.sin(t*4)>0) shine(x+6,y-10,2,cream);
      return;
    } else chest(a,inactive);
    if(inactive||Math.hypot(x-p.x,y-p.y)<19) return;
    high+=Math.round(Math.sin(t*3+x)*2);
    if(type==='npc'&&log.parcel&(1<<i)||type==='office'&&log.sent===15) Art.mail(x-8,y-high-5);
    else if(type!=='npc'&&type!=='office') {
      oval(x,y-high,6,7,ink); oval(x,y-high,5,6,gold);
      box(x-1,y-high-4,3,5,ink); box(x-1,y-high+2,3,2,ink);
    }
  }
  let screen;
  function draw(ctx,w,h,L,p,camX,camY,showGuide=true) {
    Art.setContext(ctx); screen=ctx;
    const t=L.time,left=Math.round(camX),top=Math.round(camY);
    box(0,0,w,h,'#218eb1'); ctx.save(); ctx.translate(-left,-top);
    for(let y=Math.floor((top-12)/14)*14;y<top+h+16;y+=14) {
      for(let j=Math.floor(left/58)-1;j<=(left+w)/58+1;j++) {
        const z=y*3+j*5643, x=58*j+29+Math.sin(z)*23+Math.sin(t+z)*5;
        const color=Math.sin(z+t*2)>.83?'#afeada':'#48bed0';
        box(x-7,y,11,1,color); box(x+4,y-1,6,1,color);
        box(x+13,y+6,16,2,'#2182a9');
        if(Math.sin(z+t)>.93) shine(x,y,2,'#aaf6ea');
      }
    }
    // Fish pass behind the shoreline and wooden piers.
    for(let i=0;i<20;i++) {
      const x=(i%4)*(dx-22)+66+Math.round(43*Math.sin(.43*t+i)), y=58+Math.floor(i/4)*234+14*Math.sin(t*.71+i);
      if(x<left-30||x>left+w+30||y<top-30||y>top+h+30) continue;
      const dir=Math.cos(.43*t+i)>0?1:-1;
      for(let j=0;j<3;j++) {
        const u=x-dir*j*10, v=y+j*7;
        oval(u,v,4,2,'#187f9f'); line(u-dir*3,v,u-dir*6,v-2,'#187f9f'); line(u-dir*3,v,u-dir*6,v+2,'#187f9f');
        box(u+dir*2,v-1,1,1,'#89d7de');
      }
    }
    for(const a of sites) if(a.x>left-210&&a.x<left+w+210&&a.y>top-170&&a.y<top+h+170)
      ctx.drawImage(L.land[a.id],a.x-206,a.y-166);
    for(const a of bridges) pier(a,L.log);
    function hero() {
      oval(p.x,p.y,11,3,'#142b4e65'); Art.bunny(p.step,t,p);
    }
    let drawn=false;
    for(const a of L.objects) {
      if(a.x<left-75||a.x>left+w+75||a.y<top-10||a.y>top+h+144) continue;
      if(!drawn&&a.y>p.y+1) { hero(); drawn=true; }
      object(a,L,p);
    }
    if(!drawn) hero();
    for(const a of L.particles) shine(a.x,a.y,Math.ceil(a.life*4),a.col);
    if(showGuide) {
      const dest=waypoint(L,p), X=dest.x-p.x,Y=dest.y-p.y,d=Math.hypot(X,Y);
      if(d>42) {
        const u=X/d,v=Y/d,a=p.x+u*37,b=p.y-15+v*37;
        for(const j of [-1,1]) {
          line(a-u*5+j*v*5,b-v*5-j*u*5,a+u*2,b+v*2,ink,4);
          line(a-u*5+j*v*5+1,b-v*5-j*u*5+1,a+u*2+1,b+v*2+1,gold,2);
        }
      }
    }
    ctx.restore();
  }
  function preview() {
    const log=fresh(),L=make(log),p=spawn(log);
    prepare(L);
    const canvas=document.createElement('canvas');
    canvas.width=380; canvas.height=144;
    draw(canvas.getContext('2d'),380,144,L,p,cx-190,cy-97,false);
    return canvas;
  }
  return {sites,bridges,open,fresh,make,prepare,spawn,home,step,guide,target,action,interact,draw,preview};
})();
