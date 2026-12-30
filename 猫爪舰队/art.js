'use strict';

const Art=(()=>{
  const sheet=new Image();
  sheet.src='assets/units.png';
  const units=[
    [30,22,312,323],[396,67,320,276],[744,76,324,270],[1120,88,282,262],
    [10,436,340,226],[368,398,313,278],[702,369,374,306],[1119,375,301,313],
    [25,768,292,245],[336,701,405,359],[799,741,227,296],[1133,770,266,248]
  ];
  const icons={
    sword:[5,10,303,299],gun:[315,7,315,288],wave:[630,8,297,301],shield:[956,6,280,300],
    wind:[4,326,306,293],bomb:[330,297,286,318],drop:[664,328,227,290],cannon:[928,314,318,299],
    boot:[9,624,301,301],heart:[327,654,284,261],compass:[624,619,298,309],anchor:[934,620,307,318],
    flag:[0,944,311,302],fish:[311,947,299,302],coin:[610,944,329,296],gear:[943,939,311,304]
  };
  const shapes={
    play:'M3 1h2v1h2v1h2v1h2v1h2v1h2v4h-2v1h-2v1H9v1H7v1H5v1H3z',
    next:'M4 1h3v2h2v2h2v2h2v2h-2v2H9v2H7v2H4v-3h2v-2h2V6H6V4H4z',
    back:'M7 1h3v3H8v2H6v1h6v1h2v2h1v5h-3v-4h-2v-1H6v1h2v2H5v-2H3V9H1V7h2V5h2V3h2z',
    close:'M2 1h2v2h2v2h4V3h2V1h2v2h2v2h-2v2h-2v2h2v2h2v2h-2v2h-2v-2h-2v-2H6v2H4v2H2v-2H0v-2h2V9h2V7H2V5H0V3h2z',
    pause:'M3 2h4v12H3zM10 2h4v12h-4z',
    full:'M1 1h6v2H3v4H1zM9 1h6v6h-2V3H9zM1 9h2v4h4v2H1zM13 9h2v6H9v-2h4z',
    sound:'M0 5h3V4h1V3h2V2h2v12H6v-1H4v-1H3v-1H0zM10 5h2v6h-2zM12 2h2v2h1v2h1v4h-1v2h-1v2h-2v-3h1V5h-1z',
    mute:'M0 5h3V4h1V3h2V2h2v12H6v-1H4v-1H3v-1H0zM10 5h2v2h2V5h2v2h-2v2h2v2h-2V9h-2v2h-2V9h2V7h-2z',
    book:'M0 2h6v1h4V2h6v11h-6v1H6v-1H0zM2 4v7h4v1h1V5H6V4zM9 5v7h1v-1h4V4h-4v1z',
    help:'M4 1h8v2h2v5h-2v1h-2v2H7V8h2V7h2V4H5v2H2V3h2zM7 13h3v3H7z',
    check:'M13 2h3v3h-2v2h-2v2h-2v2H8v2H6v1H4v-2H2v-2H0V7h3v2h2v1h1V9h2V7h2V5h2V3h1z',
    plus:'M6 2h4v4h4v4h-4v4H6v-4H2V6h4z',
    speed:'M0 2h2v2h2v2h2v1h1v2H6v1H4v2H2v2H0zM8 2h2v2h2v2h2v1h1v2h-1v1h-2v2h-2v2H8z'
  };
  function glyph(name) {
    return `<svg class="glyph" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="${shapes[name]}"/></svg>`;
  }
  function picture(key,cls='') {
    const isIcon=typeof key==='string';
    const [x,y,w,h]=isIcon?icons[key]:units[key];
    const size=isIcon?'width="1254" height="1254"':'width="1448" height="1086"';
    return `<svg aria-hidden="true" class="pic ${cls}" viewBox="0 0 ${w} ${h}"><svg width="${w}" height="${h}" overflow="hidden"><image x="-${x}" y="-${y}" href="assets/${isIcon?'icons':'units'}.png" ${size}/></svg></svg>`;
  }
  function sprite(ctx,key,cx,base,w,h,mirror=false) {
    if(!sheet.naturalWidth) return;
    const [sx,sy,sw,sh]=units[key];
    const scale=Math.min(w/sw,h/sh);
    const width=Math.round(scale*sw),height=Math.round(scale*sh);
    ctx.save();
    ctx.translate(Math.round(cx),Math.round(base));
    if(mirror) ctx.scale(-1,1);
    ctx.drawImage(sheet,sx,sy,sw,sh,-Math.round(width/2),-height,width,height);
    ctx.restore();
  }

  return {picture,glyph,sprite};
})();
