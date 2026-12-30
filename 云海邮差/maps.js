'use strict';

// Draw charts from the live collision geometry, including moved platforms and repaired bridges.
function drawMap(canvas,L,p) {
  const c=canvas.getContext('2d'),w=350,h=L.mode==='isles'?156:120;
  canvas.width=w*2; canvas.height=h*2;
  c.scale(2,2); c.imageSmoothingEnabled=false;
  Art.setContext(c);
  const {box,line,rect,oval,shine}=Art;
  box(0,0,w,h,'#203653');
  for(let i=0;i<w;i+=12) box(i,0,1,h,'#243e5b');
  for(let i=0;i<h;i+=12) box(0,i,w,1,'#243e5b');
  function pin(x,y) {
    oval(x,y,5,5,'#1d243d'); oval(x,y,4,4,'#ffffda'); oval(x,y,3,3,'#ec5141');
    box(x-1,y-1,2,2,'#fff0aa');
  }
  if(L.mode==='isles') {
    const X=x=>w*x/L.width,Y=y=>(h+8)*y/L.height-4;
    for(const a of Isles.bridges) {
      const from=Isles.sites[a.from],to=Isles.sites[a.to],active=Isles.open(L.log,a);
      line(X(from.x),Y(from.y),X(to.x),Y(to.y),active?'#e4b666':'#48607d',active?3:1);
      if(!active) {
        const x=X((from.x+to.x)/2),y=Y((from.y+to.y)/2);
        line(x-2,y-2,x+2,y+2,'#ec845f',2); line(x-2,y+2,x+2,y-2,'#ec845f',2);
      }
    }
    c.textAlign='center'; c.textBaseline='middle'; c.font='11px Pixel, sans-serif';
    for(const a of Isles.sites) {
      const x=X(a.x),y=Y(a.y);
      oval(x,y,37,17,'#112940'); oval(x,y,36,16,'#ffdf8a');
      oval(x,y-1,34,14,Art.palettes[a.k].grass[3]);
      rect(x-24,y,48,12,'#1d3049e6',2);
      c.fillStyle='#fff3cc'; c.fillText(a.name,x,y+5.5);
      if(a.id>4&&L.log.shells&(1<<(a.id-5))) shine(x+25,y+7,3,'#ffbfe1');
      if(a.id>0&&(a.id>4?L.log.parcel&(1<<(a.id-5)):L.log.sent&(1<<L.orders.indexOf(a.id%4)))) {
        line(x-29,y-1,x-26,y+2,'#a4ffc7',2); line(x-26,y+2,x-23,y-3,'#a4ffc7',2);
      }
    }
    const dest=Isles.target(L,p);
    c.drawImage(Art.icon('star'),Math.round(X(dest.x))-7,Math.round(Y(dest.y))-13,13,13);
    pin(X(p.x),Y(p.y)-7);
  } else {
    const items=[...L.platforms,...L.stamps,...L.bells,p];
    if(L.feather) items.push(L.feather);
    const low=Math.min(...items.map(a=>a.y))-32, high=Math.max(...items.map(a=>a.y))+30;
    const X=x=>10+(w-20)*x/L.width,Y=y=>12+(h-24)*(y-low)/(high-low);
    for(const z of L.gusts) {
      const y=Y(z.y);
      for(let v=y;v<Math.min(h,Y(z.bottom));v+=5) box(X(z.x)+1,v,Math.max(3,X(z.width)-12),2,'#36a7b0');
    }
    for(const a of L.platforms) {
      const x=X(a.x),y=Y(a.y);
      const color={mist:'#cf9dfb',lift:'#fdb25b',cloud:'#b7d7f3',beam:'#eab671'}[a.kind]||'#79cd9d';
      box(x,y,Math.max(3,X(a.w)-10),3,color);
      if(a.kind==='post') box(X(a.mark)-1,y-6,3,6,L.checkpoint>=a.index?'#f8da7f':'#e96a56');
      if(a.kind==='end') c.drawImage(Art.icon('mail'),Math.round(X(L.goal))-7,Math.round(y)-15,14,14);
    }
    for(const a of L.ladders) {
      const x=X(a.x);
      for(let i=Y(a.top);i<Y(a.bottom);i+=4) box(x-2,i,5,2,'#adfa8e');
    }
    for(const s of L.stamps) if(!s.taken) {
      box(X(s.x)-2,Y(s.y)-4,5,6,'#f5d69f'); box(X(s.x)-1,Y(s.y)-3,3,4,'#43dad7');
    }
    for(const b of L.bells) if(!b.taken) c.drawImage(Art.icon('bell'),Math.round(X(b.x))-6,Math.round(Y(b.y))-8,12,12);
    if(L.feather&&!L.feather.taken) c.drawImage(Art.icon('feather'),Math.round(X(L.feather.x))-7,Math.round(Y(L.feather.y))-8,14,14);
    pin(X(p.x),Y(p.y)-4);
  }
}
