// render.js — drawing only: the orbital view (suns, planet, trails, danger rings) and the sky seen from the surface.
// Reads game state, never changes it (except its own camera, trails and particles).
// Exposes W2S.render. See DESIGN.md.
(function (W2S) {
  const { SUN, SUNCOL, flux, dist } = W2S.physics;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const stars=Array.from({length:260},()=>[Math.random(),Math.random(),Math.random()*1.3+.2,Math.random()]);
  function fit(c){const r=c.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),w=Math.round(r.width*d),h=Math.round(r.height*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}return[r.width,r.height,d]}
  function climate(f){
    if(f<0.15)return['Frozen dark',[200,220,255]];if(f<0.55)return['Ice age',[200,230,250]];if(f<0.8)return['Cool',[110,190,220]];
    if(f<1.4)return['Temperate',[95,224,200]];if(f<1.9)return['Warm',[170,220,120]];if(f<3.5)return['Scorching',[255,170,80]];return['Burning',[255,90,60]];
  }
  let trailT=0,trails=[[],[],[]],parts=[];const cam={x:0,y:0,s:0};
    function reset(){trails=[[],[],[]];parts=[];cam.s=0;trailT=0}
  function draw(cv,G){
    const ctx=cv.getContext('2d'),[w,h,d]=fit(cv),S=G.S,b=S.b,p=b[2];
    ctx.setTransform(d,0,0,d,0,0);
    ctx.fillStyle='#0b0711';ctx.fillRect(0,0,w,h);
    const tw=performance.now()/1000;
    for(const s of stars){ctx.globalAlpha=.35+.35*Math.sin(tw*s[3]*2+s[3]*20);ctx.fillStyle='#e8dcff';ctx.fillRect(s[0]*w,s[1]*h,s[2],s[2])}
    ctx.globalAlpha=1;
    // camera
    const M=b[0].m+b[1].m,cx=G.follow&&!p.gone?p.x:(b[0].x*b[0].m+b[1].x*b[1].m)/M,cy=G.follow&&!p.gone?p.y:(b[0].y*b[0].m+b[1].y*b[1].m)/M;
    let ext=1.4;for(const q of b){const e=Math.hypot(q.x-cx,q.y-cy);if(e<30)ext=Math.max(ext,e)}
    if(G.follow)ext=Math.max(1.4,Math.min(ext,2.5));
    const tgt=Math.min(w,h)/2/(ext*1.25);
    cam.s=cam.s?cam.s+(tgt-cam.s)*0.04:tgt;cam.x=cx;cam.y=cy;
    const X=x=>w/2+(x-cam.x)*cam.s,Y=y=>h/2+(y-cam.y)*cam.s;
    // trails
    if(S.t-trailT>0.04||S.t<trailT){trailT=S.t;b.forEach((q,i)=>{trails[i].push([q.x,q.y]);if(trails[i].length>(i==2?700:500))trails[i].shift()})}
    const tc=['255,214,120','255,112,80','95,224,200'];
    trails.forEach((tr,i)=>{
      const n=tr.length;if(n<2)return;const seg=8,per=Math.ceil(n/seg);
      ctx.lineWidth=i==2?1.6:1.2;
      for(let k=0;k<seg;k++){const a=k*per,z=Math.min(n-1,a+per);if(z<=a)continue;
        ctx.strokeStyle=`rgba(${tc[i]},${(0.08+0.5*(k+1)/seg).toFixed(2)})`;ctx.beginPath();ctx.moveTo(X(tr[a][0]),Y(tr[a][1]));
        for(let j=a+1;j<=z;j++)ctx.lineTo(X(tr[j][0]),Y(tr[j][1]));ctx.stroke()}
    });
    // suns
    for(let i=0;i<2;i++){
      const s=b[i],x=X(s.x),y=Y(s.y),core=Math.max(5,s.r*cam.s),glow=Math.max(core*4,26)*(i?0.8+0.4*S.LB:1),c=SUNCOL[i];
      const g=ctx.createRadialGradient(x,y,core*.3,x,y,glow);
      g.addColorStop(0,`rgba(${c},1)`);g.addColorStop(.25,`rgba(${c},.45)`);g.addColorStop(1,`rgba(${c},0)`);
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,glow,0,7);ctx.fill();
      ctx.fillStyle='#fff8e8';ctx.beginPath();ctx.arc(x,y,core,0,7);ctx.fill();
      const sr=s.strip*cam.s;
      if(sr>core+6){ctx.setLineDash([4,6]);ctx.strokeStyle='rgba(255,106,77,.35)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,sr,0,7);ctx.stroke();ctx.setLineDash([])}
      ctx.fillStyle=`rgba(${c},.85)`;ctx.font='600 13px Manrope,sans-serif';ctx.fillText(SUN[i],x+core+8,y-core-6);
    }
    // planet
    if(!p.gone){
      const x=X(p.x),y=Y(p.y),f=flux(S),col=climate(f)[1].join(','),atm=S.dying?Math.max(0,S.dying.left/2.5):1;
      if(S.dying&&Math.random()<.9){const s=b[S.dying.sun],a=Math.atan2(p.y-s.y,p.x-s.x);for(let k=0;k<3;k++)parts.push({x,y,vx:Math.cos(a+rnd(-.5,.5))*rnd(30,90),vy:Math.sin(a+rnd(-.5,.5))*rnd(30,90),l:1})}
      ctx.fillStyle=`rgba(${col},${.25*atm})`;ctx.beginPath();ctx.arc(x,y,11,0,7);ctx.fill();
      ctx.fillStyle=`rgb(${col})`;ctx.beginPath();ctx.arc(x,y,5,0,7);ctx.fill();
      ctx.fillStyle='rgba(243,236,247,.9)';ctx.font='600 13px Manrope,sans-serif';ctx.fillText(G.civ.name,x+12,y+4);
    }
    for(const q of parts){q.x+=q.vx/60;q.y+=q.vy/60;q.l-=.02;ctx.fillStyle=`rgba(180,230,255,${Math.max(0,q.l)*.7})`;ctx.fillRect(q.x,q.y,2,2)}
    parts=parts.filter(q=>q.l>0);
  }
  function drawSky(sky,G){
    const sx=sky.getContext('2d'),[w,h,d]=fit(sky),S=G.S,b=S.b,p=b[2],c=G.civ,f=flux(S);
    sx.setTransform(d,0,0,d,0,0);
    const t=clamp(Math.log(f+1e-3)/Math.log(4),-1.5,1.2);
    const top=t<0?[20+40*(1+t),30+60*(1+t),70+90*(1+t)]:[60+150*t,110+20*t,170-110*t],bot=t<0?[180,200,230]:[255,200-60*t,150-90*t];
    const g=sx.createLinearGradient(0,0,0,h);g.addColorStop(0,`rgb(${top.map(v=>clamp(v,0,255)|0)})`);g.addColorStop(1,`rgb(${bot.map(v=>clamp(v,0,255)|0)})`);
    sx.fillStyle=g;sx.fillRect(0,0,w,h);
    const ang=[0,1].map(i=>Math.atan2(b[i].y-p.y,b[i].x-p.x));let mid=Math.atan2(Math.sin(ang[0])+Math.sin(ang[1]),Math.cos(ang[0])+Math.cos(ang[1]));
    for(let i=0;i<2;i++){
      let da=ang[i]-mid;da=Math.atan2(Math.sin(da),Math.cos(da));
      const x=w/2+da/Math.PI*w*0.9,y=h*0.42,rr=clamp(b[i].r/dist(p,b[i])*260,2,70),col=SUNCOL[i].join(',');
      const gg=sx.createRadialGradient(x,y,rr*.4,x,y,rr*3);gg.addColorStop(0,`rgba(${col},.8)`);gg.addColorStop(1,`rgba(${col},0)`);
      sx.fillStyle=gg;sx.beginPath();sx.arc(x,y,rr*3,0,7);sx.fill();sx.fillStyle='#fffbef';sx.beginPath();sx.arc(x,y,rr,0,7);sx.fill();
    }
    // skyline grows with knowledge
    sx.fillStyle='#120b19';sx.beginPath();sx.moveTo(0,h);let seed=c.n*977;
    const rand=()=>(seed=(seed*16807)%2147483647)/2147483647;
    const tall=4+c.K*0.42;
    for(let x=0;x<w;){const bw=6+rand()*14,bh=h*0.08+rand()*tall*(c.K>55?1:.4);sx.lineTo(x,h-bh);sx.lineTo(x+bw,h-bh);x+=bw+rand()*4}
    sx.lineTo(w,h);sx.fill();
    if(p.gone||S.dying){sx.fillStyle='rgba(255,90,60,.35)';sx.fillRect(0,0,w,h)}
  }
  W2S.render = { draw, drawSky, climate, reset, cam };
})(window.W2S = window.W2S || {});
