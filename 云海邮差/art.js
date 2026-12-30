'use strict';

// All sprite coordinates are on the same pixel grid as the platforms.
const Art = (() => {
  const ink = '#29243e', cream = '#fff4ce', white = '#fffef0', gold = '#ffce4e';
  const red = '#df3936', brown = '#804238', aqua = '#49b5c5';
  let c, scarf=0;
  const scarves=[
    ['#bc2433',red,'#ff7840'],['#175c78','#15bcae','#80ffcc'],['#7e368f','#bd5fdd','#ffb6f4'],
    ['#a72b63','#ef5c94','#ffceca'],['#204289','#447ee9','#87f8ff'],['#b65329','#ffb627','#fffaa5']
  ];
  function canvas(w,h,paint) {
    const el = document.createElement('canvas');
    el.width=w; el.height=h;
    const prev=c;
    c=el.getContext('2d');
    c.imageSmoothingEnabled=false;
    paint();
    c=prev;
    return el;
  }
  function box(x,y,w,h,col) {
    c.fillStyle=col;
    c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function line(x,y,xx,yy,col,w=1) {
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(xx-x),Math.abs(yy-y))));
    for(let i=0;i<=n;i++) box(x+(xx-x)*i/n,y+(yy-y)*i/n,w,w,col);
  }
  function oval(x,y,rx,ry,col) {
    for(let t=-ry;t<=ry;t++) {
      const k=Math.round(rx*Math.sqrt(1-(t/(ry+.22))**2));
      box(x-k,y+t,k*2+1,1,col);
    }
  }
  function rect(x,y,w,h,col,r=1) {
    box(x+r,y,w-2*r,h,col);
    box(x,y+r,w,h-2*r,col);
    if(r>1) box(x+1,y+1,w-2,h-2,col);
  }
  function flip(x,y,dir,draw) {
    c.save(); c.translate(Math.round(x),Math.round(y)); c.scale(dir,1); draw(); c.restore();
  }
  function shine(x,y,r,col=white) {
    box(x-r,y,r*2+1,1,col); box(x,y-r,1,r*2+1,col);
    if(r>=3) box(x-1,y-1,3,3,col);
  }
  function mail(x,y) {
    rect(x,y,16,12,ink); box(x+1,y+1,14,10,'#ecaa64');
    box(x+1,y+1,14,8,cream); box(x+2,y+1,12,3,white);
    for(const s of [1,-1]) flip(x+8,y,s,()=>{
      line(-7,2,-2,6,'#ae6543'); line(-6,9,-3,7,'#d78853');
    });
    rect(x+6,y+5,5,5,'#942934');
    box(x+7,y+5,3,4,red); box(x+7,y+6,2,1,'#ff9e6e');
  }
  function icon(name) {
    return canvas(18,18,()=>{
      if(name==='mail') return mail(1,3);
      if(name==='feather') return plume(9,9);
      if(name==='bell') return bell(9,10,false);
      if(name==='wing') {
        for(let i=0;i<3;i++) {
          line(2+i,9+i*2,13-i*2,2+i*5,ink,4);
          line(3+i,10+i*2,14-i*2,3+i*5,'#b7ffff',2);
        }
        return;
      }
      if(name==='map') {
        for(let x=0;x<16;x++) {
          const y=2+Math.round(Math.abs(x%10-5)*.45);
          box(x+1,y,1,13,ink);
          if(x&&x<15) box(x+1,y+1,1,11,x<6?cream:x<11?'#e4aa62':'#ffe68e');
        }
        line(4,12,12,6,'#358d80',2); box(10,5,5,5,red); box(11,6,2,2,white); return;
      }
      if(name==='scarf') {
        const [a,b,d]=scarves[scarf];
        rect(1,2,16,8,ink,2); rect(2,3,14,6,a); box(3,4,12,3,b);
        box(4,3,9,1,d); rect(8,6,7,11,ink); box(9,7,5,9,a);
        box(10,7,3,7,b); box(9,12,5,2,gold); return;
      }
      if(name==='book') {
        rect(2,1,14,16,ink); rect(3,2,12,14,'#9b4f42');
        box(5,1,9,13,ink); box(5,2,9,10,'#e36742'); box(6,2,8,1,'#ffd17a');
        box(4,13,11,2,cream); box(6,13,2,4,red);
        box(6,4,7,6,'#b43332'); box(7,5,5,4,'#edaa53'); shine(9,7,2,cream);
      } else if(name==='pad') {
        rect(1,4,16,10,ink,2); rect(0,8,6,8,ink,2); rect(12,8,6,8,ink,2);
        rect(2,5,14,8,'#8990ae'); rect(1,8,4,7,'#aeb9d1'); rect(13,8,4,7,'#aeb9d1');
        rect(2,5,14,7,'#d7e3ec'); box(4,5,10,1,white); box(4,7,2,5,ink); box(2,9,6,1,ink);
        box(11,9,2,2,'#3670aa'); box(13,7,2,2,red);
      } else if(name==='play'||name==='cursor') {
        for(let y=0;y<16;y++) {
          const d=Math.min(y,15-y);
          box(3,y+1,2+Math.ceil(d*1.54),1,ink);
          if(d>0) box(5,y+1,Math.ceil(d*1.54)-1,1,name==='play'?(y<10?'#eb5537':'#c03238'):gold);
        }
        box(5,4,1,6,'#ffe3a7');
      } else if(name==='sound'||name==='mute') {
        box(1,7,4,5,ink);
        for(let i=0;i<5;i++) box(4+i,6-i,1,7+i*2,ink);
        if(name==='sound') {
          box(11,7,2,5,ink); box(15,6,2,7,ink);
          box(14,4,2,2,ink); box(14,13,2,2,ink);
        } else { line(11,6,16,11,red,2); line(11,11,16,6,red,2); }
      } else if(name==='expand'||name==='shrink') {
        for(const a of [0,1]) for(const b of [0,1]) {
          const x=2+a*8,y=2+b*8,k=name==='expand'?a:1-a,l=name==='expand'?b:1-b;
          box(x+k*4,y,2,6,ink); box(x,y+l*4,6,2,ink);
        }
      } else if(name==='pause') { box(3,2,4,14,ink); box(11,2,4,14,ink); }
      else if(name==='close') { line(3,3,12,12,ink,3); line(3,12,12,3,ink,3); }
      else if(name==='star') { shine(9,9,8,'#b86734'); shine(9,9,6,'#f59a29'); box(7,7,5,5,gold); }
      else if(name==='return') {
        for(let i=0;i<6;i++) box(1+i,8-i,1,1+2*i,ink);
        box(6,6,8,5,ink); box(12,9,4,6,ink);
      } else if(name==='reset') {
        oval(9,9,7,7,ink); oval(9,9,4,4,cream); box(0,6,7,5,cream);
        for(let i=0;i<7;i++) box(i+1,i+2,1,7-i,ink);
      } else {
        if(name==='down') { c.translate(0,18); c.scale(1,-1); name='up'; }
        for(let i=0;i<8;i++) {
          if(name==='up') box(8-i,4+i,2+2*i,1,cream);
          else box(name==='left'?4+i:13-i,8-i,1,2+2*i,cream);
        }
        if(name==='up') box(6,11,6,5,cream);
      }
    });
  }

  // Four hand-lettered glyphs with a stepped bevel and a dark extrusion.
  function logo(el) {
    const mask=canvas(220,91,()=>{
      const h=(x,y,w,d=5)=>box(x,y,w,d,white);
      const s=(x,y,u,v,d=5)=>line(x,y,u,v,white,d);
      flip(15,24,1,()=>{
        h(4,3,32,6); h(0,14,40,6); s(15,17,4,31,6);
        h(3,32,18); h(18,31,14); s(26,23,34,33,6);
      });
      flip(63,24,1,()=>{
        s(2,1,6,4); s(0,12,5,15); s(6,24,1,33);
        s(17,0,12,8); h(18,3,22,4);
        h(16,10,21,4); s(15,11,12,27,4); s(33,11,31,34,5);
        h(10,19,31,4); h(12,28,28,4); h(25,35,10,4);
        h(22,15,5,3); h(21,24,5,3);
      });
      flip(112,24,1,()=>{
        h(0,7,22,5); h(0,10,5,27); h(17,9,5,27); h(8,0,6,34);
        h(2,19,18); h(1,31,20);
        h(25,2,14); h(25,2,5,37); s(35,3,31,14);
        s(31,14,36,21); h(36,21,5,7); s(35,26,33,28); h(31,28,6);
      });
      flip(160,24,1,()=>{
        s(8,0,11,4); s(28,0,25,4); h(3,5,34,4);
        h(5,12,30,4); h(0,19,40,4); s(18,6,16,18,5);
        s(13,20,7,29); s(7,29,0,34); h(15,26,21,4);
        h(22,27,6,9); h(10,34,30,5);
      });
    });
    const mark=canvas(220,91,()=>{
      const pixels=mask.getContext('2d').getImageData(0,0,220,91).data;
      const inside=(x,y)=>pixels[(x+y*220)*4+3];
      for(let y=0;y<91;y++) for(let x=0;x<220;x++) if(inside(x,y)) {
        rect(x-3,y-3,7,11,'#183353',2);
      }
      for(let y=0;y<91;y++) for(let x=0;x<220;x++) if(inside(x,y)) {
        box(x-1,y-1,3,6,'#8f4131');
        box(x,y,1,4,'#d6672e');
      }
      for(let y=0;y<91;y++) for(let x=0;x<220;x++) if(inside(x,y)) {
        const color=!inside(x,y-1)?white:!inside(x,y+1)?'#ef9c32':
          !inside(x,y+2)?'#ffce58':y>54?'#ffdf72':y>44?'#ffef9a':y>34?'#fff6bd':'#fffde8';
        box(x,y,1,1,color);
      }
      for(const s of [-1,1]) flip(110,0,s,()=>{
        for(let i=0;i<3;i++) {
          const x=11+i*3,y=15-i*5;
          line(10,y+3,x+10,y,'#193758',4);
          line(11,y+3,x+9,y+1,'#9fd3e1',3);
          line(11,y+3,x+9,y+1,white,2);
        }
        shine(39,11,3,'#ffdf64'); shine(51,16,1,white);
        box(75,80,18,2,'#215a84'); box(73,79,19,1,white); shine(69,79,2,gold);
      });
      c.save(); c.translate(98,3); c.scale(1.5,1.5); mail(0,0); c.restore();
      const letters={
        S:[15,16,16,14,1,1,30],K:[17,18,20,24,20,18,17],Y:[17,17,10,4,4,4,4],
        B:[30,17,17,30,17,17,30],O:[14,17,17,17,17,17,14],U:[17,17,17,17,17,17,14],
        N:[17,25,25,21,19,19,17],D:[30,17,17,17,17,17,30],P:[30,17,17,30,16,16,16],
        T:[31,4,4,4,4,4,4]
      };
      const subtitle=(col,d,w)=>{
        let x=49;
        for(const ch of 'SKYBOUND POST') {
          if(ch===' ') { x+=9; continue; }
          letters[ch].forEach((bits,r)=>{
            for(let j=0;j<5;j++) if(bits&(16>>j)) box(x+j-w,76+r+d-w,2+w*2,1+w*2,col);
          });
          x+=10;
        }
      };
      subtitle('#164a73',1,1); subtitle('#164a73',0,1); subtitle(white,0,0);
      shine(13,23,3,white); shine(205,51,3,cream);
    });
    el.getContext('2d').drawImage(mark,0,0);
  }

  function bunny(foot,time,p) {
    const {x,y,dir,vx,vy,ground,glide}=p;
    const [dark,cloth,lit]=scarves[scarf];
    if(p.ladder||p.back) {
      const stride=Math.round(3*Math.sin(foot*.21));
      flip(x,y,dir,()=>{
        for(const d of [-1,1]) {
          const a=d*5,b=d*stride;
          rect(a-4,-7+b,8,6,ink); rect(a-3,-6+b,6,4,brown);
          rect(a*2-3,-16-b-(p.ladder?6:0),6,7,ink); rect(a*2-2,-15-b-(p.ladder?6:0),4,5,cream);
          rect(a-2,-39+b,6,15,ink,2); rect(a-1,-38+b,4,14,white);
        }
        rect(-9,-17,18,13,ink,2); box(-8,-16,16,10,aqua);
        rect(-10,-29,21,16,ink,3); rect(-9,-28,19,14,'#e4d4e1',3);
        rect(-8,-28,17,12,white,3);
        rect(-10,-16,20,6,ink); box(-9,-15,18,4,cloth); box(-8,-15,15,1,lit);
        rect(-7,-13,15,10,ink,2); rect(-6,-12,13,8,'#b65a2c'); box(-5,-12,11,4,'#ffb047');
        box(-2,-9,5,3,brown); box(-1,-9,3,2,gold);
        oval(0,-4,3,3,ink); oval(0,-4,2,2,white);
      });
      return;
    }
    const running=ground&&(Math.abs(vx)>10||p.walk);
    const frame=Math.floor(foot/6)%6, step=running?[0,2,4,2,0,-2][frame]:0;
    const bob=running?[1,0,0,1,0,0][frame]:ground&&Math.sin(time*3)>0?1:0;
    const wave=Math.sin(time*(running?19:10));
    flip(x,y,dir,()=>{
      if(glide) {
        for(const i of [-1,1]) line(i*7,-15,i*17,-46,brown);
        // Folded airmail glider.
        c.save(); c.translate(0,-7);
        for(let k=0;k<15;k++) {
          const a=-27+Math.round(k*1.6), w=Math.round(57-3.3*k);
          box(a,-48+k,w,1,ink);
          if(k>0&&k<14) box(a+2,-48+k,w-6,1,k<7?cream:'#e99c58');
        }
        line(-23,-47,20,-47,white); line(-17,-43,20,-47,'#b85139');
        line(-15,-42,19,-46,'#fa795a'); line(-3,-36,19,-46,'#fff9dc');
        line(-4,-37,14,-45,'#b16c49');
        box(-19,-47,5,2,red); box(-12,-47,4,2,aqua);
        rect(-5,-44,7,6,'#903338',2); rect(-4,-44,5,5,red);
        box(-3,-43,2,1,'#ffd38a');
        for(let i=0;i<2;i++) box(-31-(time*58+i*11)%14,-45+i*4,9-i*3,1,white);
        c.restore();
      }
      for(const s of [-1,1]) {
        const offset=ground?(running?step*s:0):(s===1?1:-2);
        const z=ground?(running&&[0,1,4,5].includes(frame)&&s===(frame<3?1:-1)?-2:0):(s===1?-1:-3);
        const a=s*4-3+offset;
        rect(a,-6+z,8,6,ink); box(a+1,-5+z,5,3,'#b45b36');
        box(a+1,-3+z,6,2,'#78363a'); box(a+1,-5+z,4,1,'#ffc15b');
      }
      c.save(); c.translate(0,bob);
      oval(-8,-8,4,4,ink); oval(-8,-8,3,3,'#dfd5db'); oval(-8,-9,2,2,cream);
      rect(-7,-16,15,12,ink,2); rect(-6,-15,13,10,'#18577b');
      box(-3,-13,9,6,'#2185a0'); box(0,-14,5,5,'#4bbbc3'); box(4,-11,1,6,cream);
      box(-5,-6,11,1,'#eaa64c'); box(2,-11,1,1,'#ffe588'); box(2,-9,1,1,gold);
      rect(-11,-15,9,10,ink); rect(-10,-14,7,8,'#a15132'); box(-9,-13,5,5,'#e98c3e');
      box(-10,-11,7,1,brown); box(-8,-11,3,2,gold); box(-9,-14,4,1,'#ffdb7f');
      const arm=glide?-18:running?-11+Math.round(step*.55):-11;
      rect(-4,arm-1,6,6,ink,2); rect(-3,arm,4,4,cream); box(-3,arm-2,3,3,aqua);
      // A two-tone scarf, with its tip following the stride.
      for(let i=0;i<19;i++) {
        const z=-17+Math.round(Math.sin(i*.42+time*11)*i*.101)+Math.round(i*(ground&&!running?.33:glide?.12:-.065));
        box(-3-i,z,1,5,ink); box(-3-i,z+1,1,3,i>15?dark:cloth);
        box(-3-i,z+1,1,1,i===15||i===16?gold:lit);
        if(i===15||i===16) box(-3-i,z+1,1,3,'#ffbb4d');
      }
      rect(-8,-18,17,6,ink,2); rect(-7,-17,15,4,dark);
      box(-6,-15,12,2,cloth); box(1,-15,5,1,lit);
      for(let j=0;j<2;j++) {
        const a=j?3:-5, lean=running?-5:glide?-3:j?1:-2;
        const top=(j?-39:-37)+Math.round(wave)+(glide?1:running?2:0);
        const ex=a+lean;
        line(a,-30,ex,top+1,ink,6);
        box(ex+1,top,4,2,ink); line(a+1,-29,ex+1,top+1,white,4);
        line(a+2,-28,ex+2,top+3,'#f59898',2);
      }
      rect(-7,-29,17,14,ink,3); rect(-9,-26,21,10,ink,3);
      box(-5,-30,13,3,ink);
      rect(-6,-28,15,12,'#dfd4e1',2); rect(-8,-25,19,8,'#dfd4e1',2);
      box(-4,-29,11,3,white); rect(-5,-28,14,12,white,3);
      rect(-7,-25,17,8,white,2); rect(5,-23,6,6,cream,2);
      box(-8,-20,2,2,cream); box(-7,-25,3,3,'#f9eddd');
      if(glide) {
        for(const s of [-1,1]) {
          oval(11*s,-19,2,2,ink); oval(11*s,-19,1,1,white);
          box(s*10,-17,2,2,aqua);
        }
      }
      const blink=time%3.3>3.16;
      for(const a of [-1,7]) {
        if(blink) box(a,-21,2,1,ink);
        else { box(a,-24,2,4,ink); box(a,-24,1,1,'#6e5669'); }
      }
      box(-4,-20,4,2,'#ffb4a8'); box(9,-20,2,1,'#f4a59e');
      box(4,-21,2,1,brown); box(5,-20,1,1,brown);
      if(!ground&&vy>100) box(4,-18,2,1,ink);
      c.restore();
    });
  }

  function recipient(k,x,y,time) {
    const fur=['#b96231','#ec7031','#72517c','#c6bdcc'][k];
    const light=['#e09348','#ffad4b','#a17baa','#f4efe3'][k];
    const coat=['#dc7140','#3195a2','#503784','#488683'][k];
    flip(x,y,-1,()=>{
      box(-9,-4,8,4,ink); box(2,-4,8,4,ink);
      box(-7,-3,5,2,brown); box(3,-3,5,2,brown);
      c.translate(0,Math.round(Math.cos(time*3)*.75));
      if(k===1) {
        line(-9,-9,-17,-16,ink,7); line(-8,-8,-17,-15,light,5);
        line(-17,-15,-17,-13,white,4);
      }
      rect(-10,-16,21,14,ink,3); rect(-9,-15,19,12,coat,3);
      box(-4,-10,9,7,k===0?cream:fur); box(1,-12,2,9,gold);
      if(k===0) box(-5,-10,12,7,white);
      for(const s of [-1,1]) {
        let a=s*8;
        if(k===0) { oval(a,-26,4,4,ink); oval(a,-26,3,3,fur); oval(a,-26,2,2,brown); }
        if(k===1||k===2) for(let j=0;j<9;j++) {
          box(a-s*2-Math.floor(j/2),-32+j,j+1,1,ink);
          if(j>1) box(a-s*2-Math.floor(j/2)+1,-32+j,j-1,1,fur);
        }
        if(k===3) {
          line(s*4-2,-27,s*6-2,-39,ink,6); line(s*4-1,-27,s*6-1,-38,light,4);
          box(s*6,-36,2,11,'#eda5a4');
        }
      }
      rect(-11,-28,24,17,ink,4); rect(-10,-27,22,15,fur,4); rect(-9,-26,19,11,light,3);
      if(k===2) {
        oval(-4,-20,5,5,cream); oval(6,-20,5,5,cream); box(0,-18,3,3,gold); box(1,-15,1,1,gold);
      } else {
        oval(3,-16,6,3,cream); box(3,-19,3,2,ink);
        box(-8,-17,3,2,'#ef886d');
      }
      for(const a of [-4,6]) {
        if(k===3||k===2) {
          rect(a-3,-23,8,7,brown,2); rect(a-2,-22,6,5,cream,2);
        }
        box(a,-21,2,time%4>3.8?1:3,ink);
      }
      if(k===0) {
        rect(-7,-32,15,7,ink,2); box(-6,-31,13,5,cream);
        for(let i=0;i<3;i++) { oval(i*5-5,-32,4,4,ink); oval(i*5-5,-32,3,3,white); }
        box(-6,-32,12,4,white);
      }
      if(k===1) {
        rect(-6,-32,14,7,ink,2); box(-5,-31,12,5,'#2d567f'); box(-5,-27,16,2,ink); box(0,-30,2,3,gold);
      }
      box(-8,-13,18,2,k===3?red:gold);
      oval(-7,-9,3,3,ink); oval(-7,-9,2,2,light);
      if(k===2) { box(10,-23,2,22,brown); shine(11,-24,3,gold); }
    });
  }
  function portrait(k) {
    return canvas(48,48,()=>{
      rect(1,1,46,46,ink,3); rect(2,2,44,44,'#fac476',3);
      rect(4,4,40,40,['#86cebd','#f79d70','#a69fd7','#96cbe7'][k],2);
      recipient(k,24,43,0);
    });
  }

  function stamp(k,n,owned=true) {
    return canvas(24,28,()=>{
      const edge=owned?ink:'#50475b', sheet=owned?'#ffefb5':'#ddd1b6';
      box(1,1,22,26,edge);
      for(let s=0;s<2;s++) {
        for(let i=2;i<24;i+=4) box(i,25*s,3,3,edge);
        for(let i=2;i<26;i+=4) box(21*s,i,3,3,edge);
      }
      box(2,2,20,24,sheet);
      for(let s=0;s<2;s++) {
        for(let i=3;i<24;i+=4) box(i,25*s+1,1,1,sheet);
        for(let i=3;i<26;i+=4) box(21*s+1,i,1,1,sheet);
      }
      box(4,4,16,20,owned?brown:'#938072');
      box(5,5,14,18,owned?['#44b7cf','#ee7360','#755bad','#235987','#298775','#3b498f','#a54140','#5550a5'][k]:'#746273');
      if(!owned) {
        for(let s=0;s<2;s++) for(let i=7;i<21;i+=4) box(7+s*9,i,1,2,'#aa988a');
        shine(11,14,2,'#d3c8b1'); return;
      }
      for(let s=0;s<3;s++) box(5,20+s,14,1,['#40918a','#c35f4d','#b895de'][s]);
      const id=k*3+n;
      if(id===12) {
        oval(12,13,5,5,'#94de4b'); box(15,8,3,4,'#c1ef55'); line(7,19,16,9,'#267451',2);
        line(8,17,16,9,cream);
      } else if(id===13) {
        rect(10,13,5,8,cream); oval(12,13,6,4,red); rect(9,9,7,5,'#f75236');
        box(9,12,2,2,white); box(13,10,2,2,white); box(15,14,2,2,white);
      } else if(id===14) {
        oval(12,15,5,5,'#ffb246'); rect(6,10,12,5,brown); box(8,11,9,2,'#db783b');
        box(11,8,2,3,brown); box(9,15,2,3,cream);
      } else if(id===15) {
        for(const i of [-1,0,1]) {
          const x=11+i*4,v=i?12:8;
          line(x,19,x+i,v,'#27cbc7',3); line(x,18,x+i,v,white);
          box(x+1+i,v-1,1,2,'#9dfffb');
        }
      } else if(id===16) {
        rect(8,7,8,7,gold); box(9,8,6,6,'#3b498f'); rect(7,11,10,9,'#f08034',2);
        rect(9,12,6,6,gold); oval(12,15,2,2,cream); box(7,19,10,2,brown);
      } else if(id===17) {
        oval(9,12,3,3,'#9deae6'); oval(15,12,3,3,'#98cfec');
        rect(10,9,5,9,ink); oval(12,16,2,3,gold); shine(12,17,3,cream); shine(16,8,1,white);
      } else if(id===18) {
        oval(12,14,6,6,gold); oval(12,14,5,5,cream); line(12,10,12,14,brown);
        line(12,14,15,16,brown); box(11,7,3,2,gold);
      } else if(id===19) {
        for(let i=0;i<8;i++) box(11+Math.cos(i*.785)*5,13+Math.sin(i*.785)*5,3,3,cream);
        oval(12,14,5,5,gold); oval(12,14,2,2,brown);
      } else if(id===20) {
        for(let i=0;i<3;i++) line(11,13,11+Math.cos(i*2.095)*5,13+Math.sin(i*2.095)*6,cream,3);
        oval(12,14,2,2,'#ee7938');
      } else if(id===21) {
        for(const d of [-1,1]) {
          line(11,19,11+5*d,14,'#fc7476',2); box(11+5*d,12,2,4,'#ffbc98');
        }
        box(11,8,2,12,'#ff9181'); box(11,8,2,3,cream);
      } else if(id===22) {
        oval(11,15,5,4,'#70dded'); box(7,16,8,2,white); box(8,14,1,2,ink);
        line(14,16,17,11,'#70dded',2); box(14,10,3,2,white); shine(9,8,2,gold);
      } else if(id===23) {
        for(const [x,y] of [[7,14],[12,18],[13,11]]) {
          line(x,y,x+4,y-4,'#ffa172'); shine(x,y,2,cream);
        }
      } else if(id===0||id===8) {
        box(11,12,2,10,'#317c54');
        for(let i=0;i<8;i++) oval(12+Math.round(4*Math.cos(i*.785)),13+Math.round(4*Math.sin(i*.785)),2,2,id? '#faa4df':white);
        oval(12,13,2,2,gold);
      } else if(id===1||id===4) {
        box(9,13,6,9,cream); box(11,19,2,3,brown); box(9,11,6,3,red);
        if(id===1) { line(7,8,16,17,white,2); line(7,17,16,8,white,2); box(11,12,2,2,brown); }
        else { box(11,7,2,5,gold); oval(12,14,2,2,white); box(11,13,2,2,brown); }
      } else if(id===2||id===3) {
        oval(12,13,6,5,brown); oval(12,12,6,5,'#ffaa41');
        if(id===2) { for(let i=0;i<3;i++) line(8+i*3,10,9+i*3,12,cream); }
        else { oval(12,12,3,5,cream); box(11,7,2,11,red); box(10,18,5,3,brown); }
      } else if(id===5||id===6) {
        oval(12,13,6,6,gold); if(id===6) oval(15,11,5,5,'#755bad');
        else oval(12,13,4,4,cream);
      } else if(id===7) {
        rect(8,10,9,7,gold,2); box(7,17,11,2,cream); box(11,19,3,2,gold); box(11,8,2,2,gold);
      } else if(id===9) {
        line(7,8,16,17,white); line(7,17,16,8,white); shine(12,13,6,white);
      } else if(id===10) {
        for(let j=0;j<5;j++) box(6+j,17-j,12-j*2,5,'#7696c8');
        for(let j=0;j<5;j++) box(10-j,10+j,3+j*2,1,white);
        shine(16,8,1,gold);
      } else { shine(12,13,6,gold); shine(12,13,3,cream); }
      box(6,6,2,1,cream); box(16,21,2,1,cream);
    });
  }

  const palettes=[
    {grass:['#fff399','#c3df46','#76bf3b','#379540','#236f46','#194b40','#142f39'],rock:['#262438','#42344a','#584052','#77504e','#ab6852','#cf8b61'],flower:['#fff9c4','#ffac2c','#fe6671']},
    {grass:['#fff0a0','#ffc057','#f78037','#cc4433','#a33538','#772b40','#512039'],rock:['#301f3c','#4a2646','#6c3551','#934353','#c06348','#e49461'],flower:['#ffeabb','#ff897a','#ffcf36']},
    {grass:['#ffdaea','#f99ad4','#b36cc1','#7054ae','#464185','#39336b','#27254e'],rock:['#1a1c3f','#2c2c56','#353863','#454974','#656899','#9997be'],flower:['#ffc1eb','#96f6ed','#f3edff']},
    {grass:['#fffefc','#d7f6ff','#93dbf5','#549ecd','#36639e','#294577','#1a2d51'],rock:['#131b30','#192848','#243256','#2c476f','#3a5b86','#82a4bd'],flower:['#fff8cb','#99fcff','#77c9eb']},
    {grass:['#fff68a','#a8ed56','#4bad48','#278452','#16604b','#173e3a','#182f3c'],rock:['#232037','#372942','#4b3544','#80513b','#a56e45','#c29960'],flower:['#fff9be','#ff8f37','#ff706d']},
    {grass:['#d3ffff','#6ffff2','#3fccdc','#477fc4','#415394','#2d3870','#2d2157'],rock:['#120f35','#211c46','#312655','#423360','#585589','#866eb5'],flower:['#4bffff','#9beaf6','#ffa3ea']},
    {grass:['#fff297','#ffbd4a','#da8430','#a44927','#71302c','#55222b','#3f192a'],rock:['#271a31','#37233b','#563343','#804139','#b4633a','#e5994b'],flower:['#fffa8a','#ff6e38','#7dfce6']},
    {grass:['#fff3fc','#ffb3e5','#e38dd5','#b660ad','#733e92','#4b337d','#392555'],rock:['#1a1935','#282340','#393165','#554073','#7969a3','#b598dc'],flower:['#fff6cb','#fffcee','#7bfffd']}
  ];
  function dice(seed) {
    return limit=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return Math.floor(seed/4294967296*limit);
    };
  }

  function tuft(x,y,r,g,rand) {
    oval(x,y,r,Math.max(1,r-2),g[5]);
    for(let i=0;i<r;i++) {
      const dx=rand(r*2)-r, dy=rand(r)-r, z=2+rand(4);
      const a=1+Math.min(3,Math.floor(3*(dy+r)/r));
      oval(x+dx,y+dy,z,z-1,g[a+1]);
      box(x+dx-z+1,y+dy-z+1,z+1,2,g[a]);
      box(x+dx-z+2,y+dy-z,z-1,1,g[a-1]);
    }
  }
  function tree(x,y,k,rand) {
    const g=palettes[k].grass;
    const h=34+rand(21);
    if(k===3) {
      box(x-3,y-h,7,h,ink); box(x-1,y-h,3,h,brown);
      for(let i=0;i<5;i++) {
        const r=21-i*3, base=y-8-i*13;
        for(let j=0;j<r+6;j++) {
          const a=Math.max(1,Math.floor(r*(1-j/(r+6)))+rand(4));
          box(x-a,base-j,a*2,1,j<6?g[6]:g[4]);
          if(j>5) { box(x-a,base-j,Math.ceil(1.65*a),1,g[j>10?1:2]); box(x-a+1,base-j,rand(5),1,g[0]); }
        }
      }
      return;
    }
    const wood=['#382238','#6d3631','#924533','#c6773d'];
    for(let i=0;i<h;i++) {
      const a=Math.round(Math.sin(i/9)*2), w=i>10?5:9-Math.floor(i/2);
      box(x+a-w,y-i,2*w+2,1,wood[0]); box(x+a-w+2,y-i,w,1,wood[1]);
      box(x+a-w+2,y-i,2+rand(2),1,wood[2]); box(x+a-w+1,y-i,1,1,wood[3]);
    }
    for(const d of [-1,1]) {
      line(x-2,y-19,x+d*19,y-h+2,wood[0],5);
      line(x-3,y-19,x+d*19,y-h+2,wood[2],2);
      line(x,y-7,x+d*13,y-3,wood[0],3);
    }
    for(const [a,b,r] of [[0,1,24],[-20,3,15],[20,3,16],[-33,0,10],[32,-6,10],[-13,-14,20],[17,-14,16],[0,-24,14]]) {
      const px=x+a,py=y-h+b;
      oval(px,py,r,r-3,g[5]);
      oval(px-2,py-4,r-1,r-4,g[4]);
      for(let i=0;i<r*2;i++) {
        const u=rand(2*r)-r, v=rand(2*r)-r, z=3+rand(4);
        if(u*u+v*v>r*r) continue;
        const col=Math.max(1,Math.min(5,Math.floor(3+v/r*2+u/r+rand(3)-1)));
        oval(px+u,py+v,z,z-2,g[col]);
        box(px+u-z+1,py+v-z+2,z+2,2,g[col-1]);
      }
      if(k===2) for(let i=0;i<6;i++) {
        const u=px-r+rand(r*2), v=py+rand(15);
        line(u,py,u,v+10,g[3]); box(u,v+5,1,6,g[1]);
      }
    }
  }
  function fence(x,y,w) {
    for(let i=0;i<2;i++) {
      box(x,y-15+i*7,w,5,'#623436');
      box(x,y-15+i*7,w,3,'#cb7643');
      box(x,y-15+i*7,w,1,'#ffce7e');
    }
    for(let i=0;i<=w;i+=23) {
      rect(x+i-2,y-20,7,21,ink);
      box(x+i-1,y-19,5,19,'#a95632'); box(x+i-1,y-19,2,19,'#e69658');
      box(x+i-1,y-19,4,2,'#ffe3a3');
      box(x+i,y-14,2,2,'#5e363a'); box(x+i,y-14,1,1,cream);
    }
  }

  // Bake the static rock strata, moss, flowers and trees once per island.
  function island(p,k) {
    const {grass:g,rock:r,flower:f}=palettes[k], rand=dice(p.x*71+8);
    const w=p.w, h=Math.min(122,Math.floor(w*.53)+12);
    return canvas(w+128,132+h+32,()=>{
      c.translate(64,132);
      for(let y=0;y<h;y+=2) {
        const shrink=.5*(1-Math.pow(1-y/h,.58));
        const l=Math.floor(w*shrink)+rand(3), end=w-l-rand(3);
        box(l,y,end-l,2,r[0]);
      }
      c.globalCompositeOperation='source-atop';
      for(let i=0;i<2;i++) {
        let x=1;
        while(x<w) {
          const bw=6+rand(18), h0=rand(20)+i*21, h1=12+rand(h)-i*8;
          const v=1+rand(3);
          box(x,h0,bw,h1,r[v]); box(x,h0,3,h1*.78,r[v+1]);
          box(x+bw-3,h0+5,4,h1,r[v-1]); box(x+1,h0,1,h1*.55,r[v+2]);
          for(let j=0;j<7;j++) {
            const u=x+rand(bw), t=h0+rand(h1);
            box(u,t,1+rand(5),2+rand(6),r[Math.max(0,v+rand(3)-1)]);
          }
          for(let j=0;j<3;j++) box(x+j*3,h0+h1-7+j*2,3,14,r[0]);
          x+=bw;
        }
      }
      for(let i=0;i<w/4;i++) {
        const a=rand(w), y=14+rand(34);
        box(a,y,6,2,r[2]); box(a+1,y,3,1,r[4]);
      }
      c.globalCompositeOperation='source-over';
      if(p.tree!==undefined) tree(p.tree,0,k,rand);
      if(w>=120) {
        const rail=Math.floor((w*.48)/23)*23;
        fence(11+rand(Math.max(1,w-rail-24)),0,rail);
        for(let j=0;j<4;j++) tuft(6+rand(w-12),-4,6+rand(6),g,rand);
      }
      // Break up the rim with shadowed moss and a few hanging vines.
      for(let x=0;x<w;x+=6+rand(12)) {
        const size=3+rand(11);
        oval(x,10,6+rand(7),size,g[6]);
        oval(x,8,6,size-1,g[5]);
        if(rand(4)===0||x===0) {
          const len=13+rand(Math.min(h,47));
          for(let i=0;i<len;i++) {
            const u=x+Math.round(Math.sin(i*.23)*1.6);
            box(u,10+i,2,1,g[5]); box(u,10+i,1,1,g[3]);
            if(i%5===0) {
              const side=i%2===0?-3:1;
              box(u+side,10+i,4,4,g[4]); box(u+side,10+i,3,2,g[2]); box(u+side+1,11+i,2,1,g[1]);
            }
          }
        }
      }
      box(-1,1,w+2,10,g[4]); box(0,0,w,7,g[2]);
      for(let x=-2;x<w;x+=3) {
        const j=3+rand(8);
        box(x,3,4,j,g[3]); box(x,2,4,rand(j),g[2]); box(x,0,5,3+rand(3),g[1]);
        if(rand(4)===0) box(x,-1,rand(5)+1,4,g[0]);
        box(x+1,j+2,2,1,g[2]);
      }
      box(0,0,w,1,g[0]);
      for(let x=1;x<w-1;x+=1+rand(4)) {
        const tall=rand(6)+1;
        line(x,0,x-1+rand(4),-tall,g[1+rand(3)]); box(x,-tall+1,1,2,g[1]);
        if(rand(5)===0) {
          const stem=-tall-rand(5);
          line(x,0,x+1,stem,g[4]); box(x-2,stem+3,3,1,g[2]);
          shine(x+1,stem,1,f[rand(3)]); box(x+1,stem,1,1,'#f59030');
        }
      }
    });
  }

  function propeller(x,y,r,phase) {
    for(let j=0;j<4;j++) {
      const a=phase+j*Math.PI*.5, u=Math.cos(a),v=Math.sin(a);
      line(x,y,x+r*u,y+r*v,brown,2);
      for(let i=0;i<r*.19;i++) {
        const col=i===0||i>r*.19-1?'#934332':i===2?'#eb9b5d':cream;
        line(x+u*r*.37-i*v,y+v*r*.37+i*u,x+u*r-i*v,y+v*r+i*u,col,2);
      }
    }
    oval(x,y,4,4,ink); oval(x,y,3,3,brown); box(x-1,y-1,3,3,gold);
  }
  function house(k,x,y,time) {
    flip(x,y,1,()=>{
      const roof=['#b43e32','#954034','#3e4172','#316c99'][k];
      if(k===0) {
        for(let j=0;j<74;j++) {
          const w=16+Math.floor(j/9);
          box(-w,j-74,2*w,1,brown); box(-w+2,j-74,2*w-4,1,'#dfac78');
          box(-w+3,j-74,w+4,1,'#fff1bd');
        }
        for(let j=0;j<22;j++) {
          box(-j-2,j-96,j*2+5,2,brown); box(-j,j-96,j*2+1,1,roof); box(-j,j-96,j,1,'#ff7541');
        }
        for(let j=0;j<13;j++) {
          const a=(j*17%32)-17,b=-70+5*j;
          box(a,b,5,2,a>2?'#cf8f62':'#f6d496'); box(a+4,b-2,2,1,'#edbd8d');
        }
        rect(-4,-51,9,15,brown,3);
        rect(-2,-49,5,12,'#34728a'); box(-1,-48,1,10,'#57afbb'); box(-1,-47,2,3,cream);
        box(-26,-33,52,5,brown); fence(-23,-34,46);
        for(const a of [-23,-9,8,21]) line(a,-32,a*.75,-26,brown,2);
      } else if(k===2) {
        for(let j=0;j<4;j++) {
          const a=j*20-35;
          box(a,-68,11,68,'#484570'); box(a+2,-65,6,64,'#a89abc');
          box(a+2,-55,2,46,'#e8cada'); box(a-2,-69,15,9,'#766a9a');
          box(a-3,-9,17,9,'#65587c'); box(a-3,-8,17,2,'#c5b6ca');
        }
        for(let j=0;j<25;j++) box(-j*2,-92+j,j*4,2,j%5===0?'#b4accf':roof);
        box(-46,-69,92,4,'#363969'); box(-42,-73,84,4,'#e3beed');
        for(let j=0;j<17;j++) {
          const a=-40+j*5;
          box(a,-65,2,5+(j*27)%19,'#825095'); box(a,-64,1,3+(j*27)%19,'#fa95d2');
        }
        for(let i=0;i<3;i++) {
          const a=-24+20*i;
          box(a,-58,2,6+i*2,'#704c71'); rect(a-2,-52+i*2,6,10,'#433668');
          box(a-1,-50+i*2,4,6,'#33c8d8'); box(a,-50+i*2,2,5,cream);
        }
        shine(0,-83,4,'#65fff7');
      } else {
        rect(-34,-61,70,62,ink,2); box(-32,-60,66,60,'#d58956');
        for(let j=0;j<6;j++) box(-30,-57+j*10,57,8,k===3?'#c17356':'#ffe1a4');
        for(let j=0;j<3;j++) box(-32+j*30,-62,5,61,'#7f403d');
        if(k===1) {
          box(14,-86,10,37,brown); box(12,-86,14,5,ink);
          for(let j=0;j<28;j++) {
            const w=19+j;
            box(-w,-82+j,w*2,2,ink); box(-w+2,-82+j,w*2-4,2,j%6===0?'#e08b56':roof);
          }
          box(-45,-55,91,4,brown); oval(0,-69,11,11,ink); oval(0,-69,9,9,cream);
          line(0,-69,0,-76,brown,2); line(0,-69,5,-67,brown,2);
        } else {
          oval(0,-62,34,31,ink); oval(0,-62,32,29,roof); oval(-3,-65,25,25,'#479fb4');
          oval(-7,-67,15,23,'#76c4ca'); box(-35,-61,70,36,brown);
          for(let j=0;j<4;j++) {
            const u=-34+((j%2)*7);
            for(let i=0;i<5;i++) box(u+13*i,-58+j*7,11,6,j%2===0?'#af6b52':'#985342');
          }
          for(let j=0;j<6;j++) { box(-31+j*12,-56,3,8,ink); box(-31+j*12,-55,1,6,'#cc875d'); }
          box(-38,-62,76,8,ink); box(-36,-62,72,4,white);
          rect(-8,-44,16,12,ink,2); box(-6,-42,12,8,'#356e80'); shine(0,-38,4,gold);
          line(-13,-80,-29,-91,ink,11); line(-12,-79,-28,-90,'#dc8d45',9);
          line(-11,-79,-27,-90,'#ffd783',3); oval(-25,-86,6,7,ink);
          oval(-25,-86,5,6,'#e89847'); oval(-26,-86,4,5,'#14405d'); box(-28,-89,3,1,white);
          box(-2,-105,3,20,gold); shine(-1,-105,5,cream);
        }
      }
      if(k!==2) {
        for(const a of [-16,16]) {
          rect(a-6,-31,12,15,ink,2); box(a-4,-29,8,11,'#ffcb56');
          box(a-3,-28,5,6,cream); box(a-1,-29,2,12,brown); box(a-5,-24,10,2,brown);
        }
        rect(-8,-24,17,25,ink,3); rect(-6,-22,13,22,brown,2);
        box(-5,-20,5,20,'#a3553c'); box(3,-12,2,2,gold);
        for(const s of [-1,1]) {
          const a=s*16;
          box(a-6,-16,13,3,brown); box(a-6,-16,13,1,'#e39664');
          if(k===3) box(a-6,-17,13,2,white);
          else for(let j=0;j<4;j++) {
            box(a-5+j*3,-18,3,3,'#2d7752');
            shine(a-5+j*3,-19-j%2,1,j%2?red:gold);
          }
        }
        box(-11,-3,22,3,'#6f4842'); box(-10,-4,20,2,'#d6a176');
      }
      if(k===0) propeller(0,-69,47,time*.52);
    });
  }

  function cloud(p,t) {
    let {x,y,w,kind,fade}=p;
    if(fade<0) return;
    if(fade>0) {
      x+=Math.sin(85*t)*2;
      c.globalAlpha=.35+fade*.7;
    }
    if(kind==='lift') {
      for(let i=0;i<2;i++) {
        const u=x+11+i*(w-23);
        box(u-2,y+7,5,10,ink); box(u-1,y+11,3,6,'#cd6d35');
        oval(u,y+18,Math.round(12*Math.cos(t*21))**2/12,1,ink);
        box(u-2,y+15,5,5,gold);
      }
      rect(x,y,w,12,ink,2); box(x+1,y+1,w-2,7,'#b35a37');
      for(let i=2;i<w-7;i+=9) box(x+i,y+2,8,4,'#f59543');
      box(x+2,y+1,w-5,2,'#ffe883'); box(x+4,y+9,w-8,1,'#558b94');
      for(let i=0;i<2;i++) box(x+6+i*(w-16),y+1,5,8,'#44445b');
    } else {
      const col=kind==='mist'?'#b186de':'#a4d9f5';
      for(let i=0;i<2;i++) {
        const a=i?(kind==='mist'?'#f7d3ff':white):'#524975';
        for(let j=0;j<w-10;j+=9) oval(x+7+j,y+6+(j%4),8-i,7-i,a);
        rect(x+i,y+i,w-i*2,12-i*2,a,3);
      }
      for(let i=5;i<w-5;i+=3) box(x+i,y+8+Math.round(Math.sin(i*.35)*2),4,3,col);
      if(kind==='mist') {
        for(let i=0;i<3;i++) {
          const a=x+12+i*((w-24)/2);
          line(a-2,y,a+1,y+3,'#90539a'); line(a+1,y+3,a-1,y+5,'#90539a');
          line(a-1,y+5,a+2,y+8,'#90539a');
          shine(a,y+16+(i*7+t*10)%8,1,cream);
        }
      }
    }
    c.globalAlpha=1;
  }

  function post(x,y,lit,t) {
    rect(x-8,y-32,17,32,ink,2); box(x-7,y-30,15,28,'#982c3d');
    box(x-6,y-30,10,27,red); box(x-6,y-30,3,23,'#f96340');
    rect(x-10,y-30,21,5,ink); box(x-9,y-29,19,2,'#ff6848');
    rect(x-7,y-35,15,6,ink,2); box(x-6,y-33,13,3,red);
    box(x-3,y-34,7,1,'#ffa55f'); box(x-5,y-23,11,4,'#501b32');
    box(x-5,y-24,11,1,'#ffc371'); box(x-4,y-14,9,6,gold);
    line(x-4,y-14,x,y-11,brown); line(x+4,y-14,x,y-11,brown);
    box(x-9,y-4,19,4,ink); box(x-8,y-5,17,2,'#a94336');
    if(lit) {
      box(x+5,y-48,2,17,ink); box(x+7,y-47,10,7,'#135760'); box(x+7,y-47,8,5,'#43ddb0');
      box(x+7,y-47,8,1,cream); box(x+14,y-46,4,6,'#32b490');
      shine(x-2,y-40,Math.floor(2+Math.sin(t*4)),gold);
    }
  }
  function spring(x,y,t,bounce) {
    const a=y-8+Math.round(Math.sin(t*4))+(bounce?Math.round(Math.sin(bounce*24)*3):0);
    for(const s of [1,-1]) {
      oval(x+s*9,y-3,6,3,'#17635a'); box(x+s*9-4,y-5,9,2,'#52b968');
      oval(x+s*8,a,8,6,ink); oval(x+s*8,a,7,5,'#cf3141'); oval(x+s*8,a-2,6,3,'#ff7660');
      box(x+s*9-1,a-5,4,1,cream);
    }
    oval(x,a-1,8,7,brown); oval(x,a-1,7,6,'#ffa537'); oval(x,a-3,6,4,gold);
    line(x-4,a-2,x-1,a-5,white,2); line(x,a-5,x+3,a-2,white,2);
  }
  function wind(w,t) {
    const {x,y,width,bottom}=w;
    const grad=c.createLinearGradient(x,0,x+width,0);
    grad.addColorStop(0,'#70ffee00'); grad.addColorStop(.26,'#20eeda42');
    grad.addColorStop(.48,'#7cfff779'); grad.addColorStop(.78,'#2cf2fc5a'); grad.addColorStop(1,'#7fffea00');
    for(let z=y;z<bottom;z+=3) {
      c.globalAlpha=Math.min(1,(z-y)/35,(bottom-z)/23);
      box(x,z,width,3,grad);
    }
    for(let i=0;i<22;i++) {
      const z=bottom-((i*.127+t*(.56+(i%5)/12))%1)*(bottom-y);
      const a=x+(i*23.5)%width+Math.sin(z*.03+t)*3;
      c.globalAlpha=Math.min(1,(z-y)*.06,(bottom-z)*.07);
      line(a,z,a+Math.sin(z*.1+t)*2,z+7+i%13,i%3===1?'#36d7ec':white);
      if(i%3===1) shine(a,z+2,2,white);
    }
    c.globalAlpha=1;
    for(let j=0;j<3;j++) {
      const z=bottom-32-((t*.54+j/3)%1)*(bottom-y-39);
      const a=x+Math.floor(width/2);
      line(a-8,z+6,a,z,'#239ba9',3); line(a+8,z+6,a,z,'#239ba9',3);
      line(a-8,z+5,a,z-1,white,2); line(a+8,z+5,a,z-1,white,2);
    }
  }
  function storm(e,t) {
    const {x,y}=e;
    for(let j=1;j>=0;j--) {
      const color=j?ink:'#575281';
      oval(x-10,y+1,6+j,6+j,color); oval(x+9,y+1,7+j,6+j,color); oval(x,y-4,9+j,8+j,color);
      rect(x-12-j,y-3-j,24+j*2,13+j,color,3);
    }
    oval(x,y+4,12,6,'#3c365f'); oval(x-3,y-7,5,4,'#8375a5'); box(x-4,y-11,5,1,'#c6add9');
    for(const s of [-1,1]) {
      box(x+s*6-1,y,3,4,'#ff935a'); box(x+s*6,y,2,3,'#ffec75');
      line(x+s*9,y-4,x+s*3,y-1,ink,2);
    }
    box(x-2,y+6,5,1,ink);
    const a=Math.floor(t*4)%2;
    line(x+a,y+10,x-3,y+14,'#e58035',3);
    box(x-2,y+14,6,2,gold); line(x+2,y+14,x-1+a,y+19,gold,2);
  }
  function sign(x,y) {
    box(x-2,y-25,5,25,brown); box(x-1,y-24,2,24,'#cb8149');
    for(let i=0;i<7;i++) {
      box(x-11,y-25+i,19+i,13-i*2,ink);
      if(i>0) box(x-10,y-25+i,17+i,13-i*2,'#c17138');
    }
    box(x-9,y-24,15,2,'#ffb44d'); box(x-6,y-20,13,3,cream);
    line(x+2,y-23,x+6,y-19,cream,2); line(x+2,y-16,x+6,y-20,cream,2);
  }

  function skyLife(w,h,t,k,cam) {
    if(k===0||k===1) {
      for(let i=0;i<5;i++) {
        const x=w+20-((t*11+cam*.12+i*19+95)%(w+100)),y=51+Math.round(Math.sin(i*5)*9+Math.sin(t*.8+i)*4);
        const fl=Math.round(Math.sin(t*5+i)*2);
        line(x-4,y-fl,x,y,'#53527d'); line(x,y,x+4,y-fl,'#53527d');
      }
    }
    for(let i=0;i<48;i++) {
      const x=(w+22)-((i*197+t*(5+i%13)+cam*(.12+i%7*.08))%(w+28));
      const y=(i*137+(k===3?t*(9+i%7):Math.sin(t*.75+i)*13)+h)%h;
      const r=Math.sin(t*2+i*57);
      c.globalAlpha=.45+.43*r;
      if(i%6===0&&k!==3) shine(x,y,r>.3?2:1,i%4===0?'#fff176':white);
      else box(x,y,1+(i%5===0?1:0),1,k===1?'#fff5bf':k===2?'#78fffc':white);
    }
    c.globalAlpha=1;
  }
  function plume(x,y) {
    for(let i=0;i<11;i++) {
      const n=Math.min(4,1+i,12-i);
      const a=x+6-i, b=y-7+i;
      box(a-n,b,2*n+1,2,ink);
      box(a-n+1,b,2*n-1,1,i===4||i===8?'#d47729':gold);
    }
    line(x-7,y+6,x+3,y-4,ink,2); line(x-6,y+6,x+4,y-5,cream);
    box(x+3,y-6,3,2,white);
  }
  function bell(x,y,taken) {
    const lit=taken?'#83d4c6':'#fff2a5', shade=taken?'#258a81':'#ee8735';
    rect(x-2,y-9,5,5,ink); box(x-1,y-8,3,2,shade);
    rect(x-5,y-6,11,10,ink,3); rect(x-4,y-5,9,9,shade,2);
    rect(x-3,y-5,6,8,taken?'#48b3a3':gold,2); box(x-2,y-4,2,5,lit);
    rect(x-2,y+4,5,4,ink); box(x-1,y+5,3,2,shade);
    rect(x-7,y+1,15,5,ink); box(x-6,y+2,13,2,lit);
    if(taken) { line(x-2,y-2,x,y,white); line(x,y,x+4,y-4,white); }
  }
  function ladder({x,top,bottom}) {
    for(let i=bottom-7;i>top;i-=9) {
      rect(x-8,i-1,17,5,ink); box(x-7,i,15,3,'#b16d39'); box(x-7,i,15,1,'#ffe394');
    }
    for(const d of [-1,1]) {
      const a=x+d*8;
      box(a-2,top-6,5,bottom-top+7,ink);
      box(a-1,top-5,3,bottom-top+5,'#228157');
      box(a-1,top-4,1,bottom-top+4,'#acf267');
      for(let i=top+6;i<bottom;i+=19) {
        line(a+d*3,i,a+d*5,i-3,'#174f42',3); line(a+d*3,i-1,a+d*5,i-4,'#83cc47',2);
        box(a-1,i,3,2,'#ffcb5f');
      }
      rect(a-3,top-6,7,8,ink); box(a-2,top-5,5,6,'#e7823e'); box(a-2,top-4,5,2,gold);
    }
  }
  function beam({x,y,w}) {
    rect(x,y,w,10,ink); box(x+1,y+1,w-2,6,'#9a4c38');
    box(x+2,y+2,w-4,3,'#f5a745'); box(x+2,y+1,w-4,1,'#fffabb');
    for(let a=x+6;a<x+w-4;a+=15) {
      box(a,y+1,1,6,'#743738'); box(a+2,y+2,2,1,'#fff5a5');
    }
    for(const a of [x+4,x+w-12]) {
      rect(a,y-1,8,14,ink); rect(a+1,y,6,12,'#627281'); box(a+1,y+1,6,2,'#99cacb');
      box(a+3,y+6,2,2,gold);
    }
  }
  function cog({x,y},t) {
    for(let i=0;i<8;i++) {
      const a=t*1.9+i*.7854, dx=x+Math.cos(a)*14,dy=y+Math.sin(a)*14;
      rect(dx-3,dy-3,7,7,ink); box(dx-2,dy-2,5,5,'#cd6734');
    }
    oval(x,y,14,14,ink); oval(x,y,12,12,'#ec8032'); oval(x,y-1,11,10,gold);
    oval(x,y,9,9,'#693048'); oval(x,y,8,8,ink);
    for(const d of [-1,1]) { box(x+3*d-1,y-2,3,5,red); box(x+3*d-1,y-2,3,3,'#ffe091'); }
  }
  function towerArt(L,t,camY,w,h) {
    for(const x of [1,L.width-2]) {
      box(x,camY,1,h,'#fffbca82');
      for(let y=Math.floor(camY/20)*20;y<camY+h;y+=20) shine(x,y,1,white);
    }
    for(const s of L.stars) if(!s.taken) {
      const y=s.y+Math.sin(t*3+s.x)*3;
      oval(s.x,y,10,10,'#ffef8990'); shine(s.x,y,9,brown); shine(s.x,y,7,gold);
      line(s.x-4,y-4,s.x+4,y+4,gold); line(s.x-4,y+4,s.x+4,y-4,gold); shine(s.x,y,3,white);
    }
    const left=(L.width-w)/2;
    if(L.fog<camY+h+15) {
      box(left,L.fog+7,w,Math.max(0,camY+h-L.fog),'#38295aed');
      for(let i=left-20;i<left+w+20;i+=18) {
        const dy=Math.sin(i+t*3)*3;
        oval(i,L.fog+dy+6,14,8,'#fc8793');
        oval(i,L.fog+dy+8,14,8,'#714580'); oval(i,L.fog-dy+15,14,7,'#443663');
      }
    }
  }
  function prepare(level) {
    level.stamps.forEach((s,i)=>s.image=stamp(level.k,i));
    for(const p of level.platforms) {
      if(!['lift','mist','cloud','beam'].includes(p.kind)) p.image=island(p,level.k);
    }
  }
  function title(ctx,w,h,t) {
    c=ctx; c.clearRect(0,0,w,h);
    for(let i=0;i<27;i++) {
      const x=(w+8)-((t*(6+i%19)+i*53)%(w+11));
      const y=h*(.23+((i*89)%73)/100)+Math.sin(i*17+t)*12;
      c.globalAlpha=(.5+.4*Math.sin(t*1.5+i))*(x<w*.45?.58:1);
      if(i%5===0) shine(x,y,2,white);
      else { box(x,y,2,1,'#fff4a6'); box(x+1,y-1,2,1,i%2?'#fffcd6':'#ffbe60'); }
    }
    c.globalAlpha=1;
  }
  function world(ctx,w,h,L,p,cam,camY) {
    c=ctx;
    const {k,time:t,sky}=L, variant=[0,1,2,3,0,2,1,3][k];
    if(sky.naturalWidth) {
      const srcW=Math.min(sky.naturalWidth,Math.round(sky.naturalHeight*w/h));
      const offset=Math.round((sky.naturalWidth-srcW)*(L.mode==='tower'?.31+.3*Math.sin(L.height/290):cam/Math.max(1,L.width-w)));
      c.imageSmoothingEnabled=true;
      c.drawImage(sky,offset,0,srcW,sky.naturalHeight,0,0,w,h);
      c.imageSmoothingEnabled=false;
    } else box(0,0,w,h,['#86cff3','#ffb486','#938ce2','#397fc0'][variant]);
    skyLife(w,h,t,variant,cam);
    c.save(); c.translate(-Math.round(cam),-Math.round(camY));
    const visible=(x,width=0)=>x+width>cam-95&&x<cam+w+95;
    for(const z of L.gusts) if(visible(z.x,z.width)) wind(z,t);
    for(const plat of L.platforms) {
      const {x,y,kind,w:width}=plat;
      if(!visible(x,width)||y<camY-166||y>camY+h+140) continue;
      if(plat.image) c.drawImage(plat.image,x-64,y-132);
      else if(kind==='beam'||kind==='flower'&&L.mode==='tower') beam(plat);
      else cloud(plat,t);
      if(kind==='start') { post(43,y,true,t); sign(x+width-32,y); }
      if(kind==='post') post(plat.mark,y,L.checkpoint>=plat.index,t);
      if(kind==='flower') spring(plat.mark,y,t,plat.bounce);
      if(kind==='end') {
        house(variant,x+width-62,y,t);
        recipient(variant,L.goal,y,t);
        const a=Math.round(Math.sin(t*3)*2);
        mail(L.goal-8,y-60+a); shine(L.goal+13,y-59+a,2,gold);
        line(L.goal-2,y-46+a,L.goal,y-44+a,ink); line(L.goal,y-44+a,L.goal+2,y-46+a,ink);
      }
    }
    for(const a of L.ladders) if(visible(a.x)) ladder(a);
    for(const b of L.bells) if(visible(b.x)) {
      const y=b.y+Math.sin(t*3)*2;
      if(!b.taken) {
        oval(b.x,y,14,14,'#ffe64c88'); shine(b.x+10,y-7,2,white); shine(b.x-11,y+3,2,cream);
      }
      bell(b.x,y,b.taken);
    }
    const f=L.feather;
    if(f&&!f.taken&&visible(f.x)) {
      const y=f.y+Math.sin(t*3)*3;
      oval(f.x,y,15,15,'#ffcb3b69'); plume(f.x,y);
      for(let i=0;i<3;i++) shine(f.x+Math.cos(2*i+t)*12,y+Math.sin(2*i+t)*13,2,i?white:gold);
    }
    if(L.mode==='tower') towerArt(L,t,camY,w,h);
    if(L.mode==='race'&&L.ghost.length&&L.running) {
      const n=(Math.floor(L.ticks/12)-1)*2, trail=L.ghost;
      if(n>=0&&n+1<trail.length) {
        const ratio=L.ticks%12/12;
        const x=Math.abs(trail[n]), y=trail[n+1];
        c.globalAlpha=.36;
        bunny(L.time*SPEED,t,{x:x+(Math.abs(trail[n+2]??x)-x)*ratio,
          y:y+((trail[n+3]??y)-y)*ratio,dir:Math.sign(trail[n]),vx:SPEED,vy:0,ground:true});
        c.globalAlpha=1;
      }
    }
    for(const s of L.stamps) {
      if(!visible(s.x)||s.taken) continue;
      const y=s.y+Math.round(Math.sin(3.4*t+s.x)*3);
      c.globalAlpha=.25+.15*Math.sin(t*5);
      oval(s.x,y,14,14,'#ffda63'); c.globalAlpha=1;
      c.drawImage(s.image,s.x-9,y-11,18,21);
      for(let i=0;i<3;i++) {
        const a=t*2+i*2;
        shine(s.x+Math.cos(a)*13,y+Math.sin(a)*15,i===0?2:1,i===1?gold:white);
      }
    }
    for(const e of L.storms) if(!e.dead&&visible(e.x)) (k===6?cog:storm)(e,t);
    if(p.ground) {
      c.globalAlpha=.35; oval(p.x,p.y,10,2,'#382749'); c.globalAlpha=1;
    }
    if(!p.falling) {
      bunny(p.step,t,p);
      if(p.air&&!p.ground&&!p.ladder) {
        for(const d of [-1,1]) {
          line(p.x+6*d,p.y+1,p.x+11*d,p.y-3,'#376690',2);
          line(p.x+6*d,p.y,p.x+11*d,p.y-4,'#b9ffff',2);
        }
      }
    }
    for(const a of L.particles) {
      c.globalAlpha=Math.min(1,a.life*4);
      if(a.star) shine(a.x,a.y,Math.round(a.life*3),a.col);
      else box(a.x,a.y,a.size,Math.max(1,a.size-1),a.col);
    }
    c.globalAlpha=1;
    c.restore();
  }
  return {icon,logo,stamp,portrait,prepare,title,world,
    setScarf:n=>{scarf=n;},setContext:ctx=>{c=ctx;},canvas,box,rect,oval,line,shine,mail,dice,
    post,bunny,tree,house,recipient,fence,palettes};
})();
