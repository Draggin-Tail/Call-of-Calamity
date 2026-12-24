// Indoor story rooms (data/room_maps.js; user, 2026-12-24): an upright floor before one long straight wall, seen straight on (angle 0, as every
// story scene is: design/scene_polish.md), as a stage set is. The painted furniture stands on it; carpets and table tops are the painted ones laid flat (tex/flat_*.png, tools/props/build.py).
// Pictures only. CITY calls wall() for a block marked `room`; the board calls ROOMS.rugs for a floor tile; tables, pews and altars are props.
(function(){
const P=window.PROPART,S3=Math.sqrt(3),INK='rgba(28,14,8,.85)',IMG={};let LEAN=[.5,-S3/2];const tilt=()=>{LEAN=LOFM&&LOFM.upright?[0,-1]:[.5,-S3/2]};
const img=n=>{let i=IMG[n];if(!i){i=IMG[n]=new Image();i.onload=()=>{i.ok=1;MADE={};if(P.onload)P.onload()};i.src='tex/'+n+'.png'}return i.ok?i:null};
for(const [k,v] of Object.entries({wood:['planks','#6a4326','rgba(70,30,8,.42)',2],woodlt:['planks','#8a5a32','rgba(140,80,30,.22)',1.6],gplas:['plaster','#3f6b4c','rgba(26,84,52,.72)',2],pplas:['plaster','#54406e','rgba(62,40,96,.7)',2],bplas:['plaster','#8e8872','rgba(120,104,72,.35)',2],
  dkash:['ashlar','#5a5560','rgba(40,34,58,.42)',2],viash:['ashlar','#6a648a','rgba(58,50,112,.36)',2],dkbrick:['wall','#4c4650','rgba(24,20,34,.35)',2],cream:['plaster','#e6dcc0','rgba(250,240,214,.4)',1.6]}))P.mat(k,v);
// ---- small pictures drawn once: bookcases, windows, hangings
let MADE={};
const made=(k,w,h,f)=>{if(!MADE[k]){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);MADE[k]=c}return MADE[k]};
const rnd=s=>()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
const BOOKS=['#7a2a26','#8a3a22','#2f4a6e','#26533f','#6a4a22','#4a2f5a','#a07a34','#5a2430','#35505a','#8a6a4a'];
const shelf=n=>made('shelf'+n,132,260,(g,w,h)=>{const r=rnd(n*977+13),pl=img('planks');g.fillStyle='#4a2c18';g.fillRect(0,0,w,h);if(pl){g.globalAlpha=.5;g.drawImage(pl,0,0,w,h);g.globalAlpha=1}g.fillStyle='rgba(20,9,4,.72)';g.fillRect(9,16,w-18,h-26);
  const R=5,rh=(h-30)/R;for(let i=0;i<R;i++){const y1=16+rh*(i+1)-5;let x=11;while(x<w-14){const kind=r();if(kind<.07&&x<w-34){ // rolled papers
        for(let j=0;j<3;j++){g.fillStyle='#d8c79c';g.beginPath();g.arc(x+5+j*8,y1-5,4.4,0,7);g.fill();g.strokeStyle='#5a4426';g.stroke();g.fillStyle='#6a5230';g.fillRect(x+4+j*8,y1-6,2,2)}x+=26;continue}
      if(kind<.12&&x<w-28){g.fillStyle='#8c6a3a';g.beginPath();g.ellipse(x+9,y1-8,7,8,0,0,7);g.fill();g.fillRect(x+6,y1-20,6,6);g.fillStyle='rgba(255,235,190,.5)';g.fillRect(x+5,y1-12,2,6);x+=20;continue} // a jar
      if(kind<.17){x+=8;continue}
      const bw=5+Math.floor(r()*6),bh=rh-13-Math.floor(r()*12),c=BOOKS[Math.floor(r()*BOOKS.length)];if(x+bw>w-10)break;g.fillStyle=c;g.fillRect(x,y1-bh,bw,bh);g.fillStyle='rgba(255,230,190,.3)';g.fillRect(x+1,y1-bh,1.5,bh);g.fillStyle='rgba(0,0,0,.42)';g.fillRect(x+bw-1.5,y1-bh,1.5,bh);if(r()<.6){g.fillStyle='rgba(224,182,86,.85)';g.fillRect(x+1,y1-bh+5,bw-2,2);g.fillRect(x+1,y1-9,bw-2,1.5)}x+=bw+.6}
    const sh=g.createLinearGradient(0,y1-rh+5,0,y1-rh+20);sh.addColorStop(0,'rgba(0,0,0,.6)');sh.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=sh;g.fillRect(9,y1-rh+5,w-18,16);
    g.fillStyle='#7a4c2a';g.fillRect(6,y1,w-12,6);g.fillStyle='rgba(255,220,170,.35)';g.fillRect(6,y1,w-12,1.5);g.fillStyle='rgba(0,0,0,.45)';g.fillRect(6,y1+5,w-12,1.5)}
  g.fillStyle='#6a4024';g.fillRect(0,0,9,h);g.fillRect(w-9,0,9,h);g.fillStyle='#8a5a34';g.fillRect(0,0,w,14);g.fillStyle='rgba(255,225,180,.35)';g.fillRect(0,0,w,2);g.fillRect(0,14,1.5,h);g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,14,w,2.5);g.fillRect(8,14,1.5,h);g.fillRect(w-10,14,1.5,h);g.strokeStyle='#1e0e06';g.lineWidth=3;g.strokeRect(1,1,w-2,h-2)});
const arch=(g,x,y,w,h)=>{g.beginPath();g.moveTo(x,y+h);g.lineTo(x,y+w*.75);g.quadraticCurveTo(x,y+w*.2,x+w/2,y);g.quadraticCurveTo(x+w,y+w*.2,x+w,y+w*.75);g.lineTo(x+w,y+h);g.closePath()};
const pane=(kind,n)=>made('pane'+kind+n,110,250,(g,w,h)=>{const st=img('ashlar');arch(g,2,2,w-4,h-4);g.save();g.clip();g.fillStyle='#a89f8a';g.fillRect(0,0,w,h);if(st){g.globalAlpha=.7;g.drawImage(st,0,0,w,w);g.drawImage(st,0,w,w,w);g.drawImage(st,0,2*w,w,w);g.globalAlpha=1}g.fillStyle='rgba(255,242,214,.22)';g.fillRect(0,0,w,h);g.restore();g.lineWidth=3;g.strokeStyle='#2a2018';arch(g,2,2,w-4,h-4);g.stroke();
  arch(g,15,17,w-30,h-36);g.save();g.clip();
  if(kind==='night'){const s=g.createLinearGradient(0,0,0,h);s.addColorStop(0,'#13224e');s.addColorStop(.6,'#2f5488');s.addColorStop(1,'#5b83ac');g.fillStyle=s;g.fillRect(0,0,w,h);const r=rnd(n*31+5);for(let i=0;i<12;i++){g.fillStyle='rgba(235,242,255,.85)';g.fillRect(16+r()*76,20+r()*120,1.8,1.8)}if(n%3===0){g.fillStyle='#f2f0da';g.beginPath();g.arc(66,70,9,0,7);g.fill();g.fillStyle='rgba(240,240,255,.18)';g.beginPath();g.arc(66,70,17,0,7);g.fill()}g.fillStyle='#1c2c3e';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=10)g.lineTo(x,h-46-r()*26);g.lineTo(w,h);g.fill()}
  else{const C=[['#b8322e','#e2b23c','#2c5ea8'],['#2c5ea8','#e2b23c','#2f8a5a'],['#6a3a94','#e2b23c','#b8322e']][n%3];g.fillStyle='#f0dc9c';g.fillRect(0,0,w,h);for(let y=0;y<9;y++)for(let x=0;x<4;x++){g.fillStyle=C[(x+y+(x*y)%2)%3];g.globalAlpha=.88;g.fillRect(15+x*20.5,14+y*26,19,24.5)}g.globalAlpha=1;
    g.fillStyle='#f6e3a2';g.beginPath();g.arc(w/2,82,21,0,7);g.fill();g.fillStyle=C[0];for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(w/2,82);g.lineTo(w/2+Math.cos(a-.2)*19,82+Math.sin(a-.2)*19);g.lineTo(w/2+Math.cos(a+.2)*19,82+Math.sin(a+.2)*19);g.fill()}g.fillStyle='#f0c850';g.beginPath();g.arc(w/2,82,6,0,7);g.fill()}
  g.strokeStyle='rgba(18,16,22,.85)';g.lineWidth=2;g.beginPath();if(kind==='night')for(let i=-8;i<16;i++){g.moveTo(i*18,0);g.lineTo(i*18+h*.6,h);g.moveTo(i*18+h*.6,0);g.lineTo(i*18,h)}else{for(let x=0;x<5;x++){g.moveTo(14.5+x*20.5,0);g.lineTo(14.5+x*20.5,h)}for(let y=0;y<10;y++){g.moveTo(0,13+y*26);g.lineTo(w,13+y*26)}}g.stroke();if(kind!=='night'){g.beginPath();g.arc(w/2,82,21,0,7);g.stroke()}
  g.fillStyle='rgba(255,255,255,.1)';g.beginPath();g.moveTo(20,h);g.lineTo(50,0);g.lineTo(66,0);g.lineTo(36,h);g.fill();g.restore();g.lineWidth=3;g.strokeStyle='#1c1712';arch(g,15,17,w-30,h-36);g.stroke();
  g.fillStyle='#c6bca4';g.fillRect(0,h-20,w,18);g.strokeStyle='#2a2018';g.strokeRect(1.5,h-20,w-3,18)});
const cloth=c=>made('cloth'+c,96,230,(g,w,h)=>{const line=()=>{g.beginPath();g.moveTo(8,14);g.lineTo(w-8,14);g.lineTo(w-8,h-34);g.lineTo(w/2,h-6);g.lineTo(8,h-34);g.closePath()};line();g.fillStyle=c;g.fill();g.save();line();g.clip();for(let i=0;i<5;i++){const x=8+i*17,q=g.createLinearGradient(x,0,x+17,0);q.addColorStop(0,'rgba(0,0,0,.3)');q.addColorStop(.45,'rgba(255,235,200,.16)');q.addColorStop(1,'rgba(0,0,0,.18)');g.fillStyle=q;g.fillRect(x,0,17,h)}
  g.strokeStyle='#d6a845';g.lineWidth=5;g.beginPath();g.moveTo(15,0);g.lineTo(15,h-39);g.lineTo(w/2,h-16);g.lineTo(w-15,h-39);g.lineTo(w-15,0);g.stroke();g.restore();
  g.fillStyle='#dcb04c';g.strokeStyle='#4a2c10';g.lineWidth=2.5;g.beginPath();g.moveTo(w/2,58);g.lineTo(w/2+20,98);g.lineTo(w/2,138);g.lineTo(w/2-20,98);g.closePath();g.fill();g.stroke();g.fillStyle=c;g.beginPath();g.moveTo(w/2,78);g.lineTo(w/2+10,98);g.lineTo(w/2,118);g.lineTo(w/2-10,98);g.closePath();g.fill();
  line();g.strokeStyle='#1e0e08';g.lineWidth=3;g.stroke();g.fillStyle='#8a5a2c';g.fillRect(0,6,w,9);g.strokeRect(1,6,w-2,9)});
// a picture laid on three corners: a its top left, b its top right, c its bottom left
const lay=(g,i,a,b,c,s)=>{const [sx,sy,sw,sh]=s||[0,0,i.width,i.height];g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.transform((b[0]-a[0])/sw,(b[1]-a[1])/sw,(c[0]-a[0])/sh,(c[1]-a[1])/sh,a[0],a[1]);g.drawImage(i,sx,sy,sw,sh,0,0,sw,sh);g.restore()};
// ---- a wall. b.room: {side: 'back' or 'right', look, plan (one letter a hex: S bookcase, W window, G stained glass, B hanging, c candles, D door, HH hearth, TT the tithe door, | a pier, . bare), z (floor there)}
const TH=.55;
function wall(b,E,K){tilt();const r=b.room,L=E.LV,g=E.g,H=b.hi*L,back=r.side==='back',
    A=back?[b.left(b.v1),b.v1]:[b.left(b.v0),b.v0],D=back?[b.right(b.v1),b.v1]:[b.left(b.v1),b.v1],len=Math.hypot(D[0]-A[0],D[1]-A[1]),d=[(D[0]-A[0])/len,(D[1]-A[1])/len],n=back?[0,1]:[-S3/2,-.5],N=[...n,0],
    q=(a,z,o=0)=>[A[0]+d[0]*a+n[0]*o,A[1]+d[1]*a+n[1]*o,z],face=(a0,a1,z0,z1,m,o=0,ln)=>K.face([q(a0,z0,o),q(a1,z0,o),q(a1,z1,o),q(a0,z1,o)],m,N,{line:ln||0}),pic=(i,a0,a1,z0,z1,o=.05)=>i&&lay(g,i,K.P(q(a0,z1,o)),K.P(q(a1,z1,o)),K.P(q(a0,z0,o))),W=r.look,
    out=back?[LEAN[0]*TH,LEAN[1]*TH]:[TH,0],cap=[q(0,H),q(len,H),...(back&&!LOFM.upright?[[q(len,H)[0]+TH,q(len,H)[1],H],[q(len,H)[0]+TH+out[0],q(len,H)[1]+out[1],H]]:[[q(len,H)[0]+out[0],q(len,H)[1]+out[1],H]]),[q(0,H)[0]+out[0],q(0,H)[1]+out[1],H]];
  if(E.top||K.facing(N)<.02){K.face(cap,'dkash',[0,0,1],{line:INK});return}
  // the cut ends, the top, then the wall itself
  const e=back?q(0,0):q(len,0),e1=[e[0]+out[0],e[1]+out[1]],en=back?[-S3/2,-.5,0]:[0,1,0];K.face([[...e.slice(0,2),0],[...e1,0],[...e1,H],[...e.slice(0,2),H]],'dkash',en,{line:INK});
  face(0,len,0,H,W.m);const wz=W.wain?1.25:0;if(W.wain){face(0,len,0,wz,W.wain,.02);const m=Math.round(len/.87);for(let i=0;i<=m;i++){const a=len*i/m;K.line(q(a,.2,.04),q(a,wz-.08,.04),'rgba(24,10,4,.5)',.05);K.line(q(a+.05,.2,.04),q(a+.05,wz-.08,.04),'rgba(255,220,170,.16)',.03)}face(0,len,wz-.1,wz+.06,'wood',.07,INK)}
  const n1=r.plan.length,step=len/n1;
  if(W.beam){for(let i=0;i<=n1;i+=2){const a=Math.min(len-.11,Math.max(.11,i*step));face(a-.11,a+.11,wz,H-.2,'logs',.06,INK)}}
  else if(W.pier)for(let i=0;i<=n1;i+=W.pier){const a=Math.min(len-.22,Math.max(.22,i*step));face(a-.22,a+.22,0,H-.2,'ash',.1,INK);face(a-.3,a+.3,0,.4,'ash',.14,INK);face(a-.3,a+.3,H-.62,H-.34,'ash',.14,INK)}
  face(0,len,0,.18,W.wain?'wood':'ash',.08,INK);face(0,len,H-.32,H,W.beam||W.wain?'logs':'ash',.1,INK);
  const f=i=>(r.z?r.z[Math.min(n1-1,Math.floor(i))]:0)*L;
  for(let i=0;i<n1;i++){const c=r.plan[i],a=(i+.5)*step,z=f(i),hi=H-.5;
    if(c==='S'){const t=Math.min(hi-z,3.45);pic(shelf((i*5+(back?1:3))%7),i*step+.02,(i+1)*step-.02,z+.02,z+t,.1);K.line(q(i*step,z+t,.12),q((i+1)*step,z+t,.12),'#8a5a34',.1)}
    else if(c==='W'||c==='G'){const h=Math.min(2.9,hi-z-1.05);pic(pane(c==='W'?'night':'glass',i+(back?0:1)),a-h*.22,a+h*.22,z+1,z+1+h)}
    else if(c==='B'){const h=Math.min(2.7,hi-z-1.2);pic(cloth(W.cloth||'#7d2b2b'),a-h*.21,a+h*.21,hi-h-.08,hi-.08,.1)}
    else if(c==='c'){const y=z+2.15;K.box(...q(a,0,.1).slice(0,2),y-.34,y-.02,.05,.05,0,'iron');K.line(q(a-.24,y,.24),q(a+.24,y,.24),'#c9a24a',.07);K.line(q(a,y-.2,.08),q(a,y,.24),'#8a6a2a',.06);for(const x of [-.22,0,.22]){K.line(q(a+x,y,.26),q(a+x,y+.3,.26),'#f1e9cf',.08);K.glow(q(a+x,y+.42,.26),.3,'255,190,90',.75);K.dot(q(a+x,y+.4,.26),.055,'#ffdf80')}K.glow(q(a,y+.3,.2),1.7,'255,180,90',.3)}
    else if(c==='D'){const i=img('front_arch_door');pic(i,a-.72,a+.72,z+.02,z+2.75)}
    else if(c==='H'&&r.plan[i-1]!=='H'){const m=(i+1)*step; // a hearth, two hexes wide
      face(m-1.5,m+1.5,0,1.9,'ash',.16,INK);const top=H-.32;K.face([q(m-1.2,2.1,.16),q(m+1.2,2.1,.16),q(m+.85,top,.12),q(m-.85,top,.12)],W.breast||'ash',N,{line:INK});
      K.flat([q(m-.95,.05,.18),q(m-.95,1.1,.18),q(m-.6,1.5,.18),q(m,1.62,.18),q(m+.6,1.5,.18),q(m+.95,1.1,.18),q(m+.95,.05,.18)],'#140b09',INK,.05);
      for(const [x0,x1,zz] of [[-.7,.6,.2],[-.5,.7,.3],[-.3,.35,.45]])K.limb(q(m+x0,zz,.22),q(m+x1,zz+.04,.22),.2,.17,'bark');K.glow(q(m,.6,.24),1.5,'255,130,40',.7);
      const u=E.R;for(const [x,w,h,col] of [[-.35,.3,.8,'#d8461c'],[.35,.28,.7,'#d8461c'],[0,.42,1.15,'#e4551c'],[-.2,.24,.72,'#ff8a2a'],[.22,.24,.66,'#ff8a2a'],[0,.26,.8,'#ffa53a'],[0,.15,.5,'#ffd86a'],[0,.07,.28,'#fff5cc']]){const [px,py]=K.P(q(m+x,.32,.24));g.beginPath();g.moveTo(px-w*u,py);g.quadraticCurveTo(px-w*u,py-h*u*.5,px+w*u*.15,py-h*u);g.quadraticCurveTo(px+w*u*1.2,py-h*u*.4,px+w*u,py);g.closePath();g.fillStyle=col;g.fill()}
      const M=(o,z)=>[q(m-1.65,z,0),q(m+1.65,z,0),q(m+1.65,z,o),q(m-1.65,z,o)];face(m-1.65,m+1.65,1.88,2.12,'wood',.42,INK);K.face(M(.42,2.12),'woodlt',[0,0,1],{line:INK});
      for(const x of [-1.35,1.35]){K.line(q(m+x,2.12,.22),q(m+x,2.5,.22),'#f1e9cf',.09);K.glow(q(m+x,2.62,.22),.45,'255,190,90',.7);K.dot(q(m+x,2.6,.22),.06,'#ffdf80')}
      const mug=q(m-.5,2.12,.22);K.frustum(mug[0],mug[1],2.12,2.36,.1,.12,8,'gold');const vz=q(m+.45,2.12,.22);K.frustum(vz[0],vz[1],2.12,2.42,.08,.13,8,'cask')}
    else if(c==='T'&&r.plan[i-1]!=='T'){const m=(i+1)*step; // the tithe door: iron, in a stone arch, with a lit slot where the books go in
      face(m-1.5,m+1.5,0,3.5,'ash',.18,INK);face(m-1.7,m+1.7,3.4,3.75,'ash',.3,INK);face(m-1,m+1,.05,2.9,'iron',.2,INK);for(const z of [.5,1.5,2.5])K.line(q(m-.98,z,.22),q(m+.98,z,.22),'#15131a',.13);K.line(q(m,.08,.22),q(m,2.88,.22),'#0c0a10',.05);
      for(const x of [-.82,-.42,.42,.82])for(const z of [.5,1.5,2.5])K.dot(q(m+x,z,.23),.055,'#9a96a4');K.glow(q(m,1.98,.24),1.5,'90,235,200',.6);face(m-.5,m+.5,1.84,2.12,'iron',.24,INK);K.line(q(m-.38,1.98,.26),q(m+.38,1.98,.26),'#b8ffe8',.1);K.dot(q(m,3.57,.32),.13,'#5fd3b0');K.glow(q(m,3.57,.32),.4,'90,235,200',.6)}
  }
  // soft shade: under the ceiling, and where the wall meets the floor
  const shade=(z0,z1,al)=>{const a=K.P(q(0,z0)),c=K.P(q(0,z1)),y=Math.abs(a[1]-c[1]);for(let i=0;i<5;i++)K.flat([q(0,z0+(z1-z0)*i/5,.02),q(len,z0+(z1-z0)*i/5,.02),q(len,z0+(z1-z0)*(i+1)/5,.02),q(0,z0+(z1-z0)*(i+1)/5,.02)],`rgba(8,5,16,${al*(1-i/5)})`)};shade(H-.3,H-2.2,.34);
  if(!back)K.flat([q(0,0,.02),q(len,0,.02),q(len,H,.02),q(0,H,.02)],'rgba(10,6,24,.2)'); // the right wall lies in shade
  K.face(cap,'dkash',[0,0,1],{line:INK});K.line(cap[0],cap[1],'#d9cfb4',.06)}
// the room side of a wall, as an edge the floor stops at
const inner=b=>{const back=b.room.side==='back',p=back?[b.left(b.v1),b.v1]:[b.left(b.v0),b.v0],q=back?[b.right(b.v1),b.v1]:[b.left(b.v1),b.v1];return{p,q,len:Math.hypot(q[0]-p[0],q[1]-p[1]),n:back?[0,1]:[-S3/2,-.5]}};
// ---- carpets: LOFM.rugs [{pic, u, v, l, w, way: 'q' along the row or 'y' up the lean}], drawn on each floor tile they reach
const mapRugs=()=>LOFM&&LOFM.rugs||null;
function rugs(g,C,wx,wy,z,P2){tilt();for(const r of mapRugs()||[]){if(Math.abs(wx-r.u)+Math.abs(wy-r.v)>(r.l+r.w)/2+2.5)continue;const i=img('flat_'+r.pic);if(!i)continue;
  const a=r.way==='y'?LEAN:[1,0],b=r.way==='y'?[1,0]:[-LEAN[0],-LEAN[1]],at=(s,t)=>P2(r.u+a[0]*s*r.l/2+b[0]*t*r.w/2,r.v+a[1]*s*r.l/2+b[1]*t*r.w/2,z).slice(0,2);
  g.save();g.beginPath();C.forEach((q,n)=>n?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.clip();lay(g,i,at(-1,-1),at(1,-1),at(-1,1));g.restore();
  g.save();g.beginPath();C.forEach((q,n)=>n?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.strokeStyle='rgba(10,6,8,.3)';g.lineWidth=.8;g.stroke();g.restore()}}
// ---- long tables, pews and altars, along the rows or up the lean. LOFM.furn['x,y']: {k, way, a, z (joined at either end), pic, set}
const furn=E=>LOFM&&LOFM.furn&&LOFM.furn[E.x+','+E.y]||null;
const frame=way=>{tilt();const a=way==='y'?LEAN:[1,0],b=way==='y'?[1,0]:LEAN;return(s,t,z)=>[a[0]*s+b[0]*t,a[1]*s+b[1]*t,z]};
// a box on slanted axes, s0..s1 along, t0..t1 across
const slab=(K,at,s0,s1,t0,t1,z0,z1,m,top)=>{const A=[[s0,t0],[s1,t0],[s1,t1],[s0,t1]];K.solid([0,1,2,3].map(i=>{const p=A[i],q=A[(i+1)%4];return[at(...p,z0),at(...q,z0),at(...q,z1),at(...p,z1)]}).concat([A.map(p=>at(...p,z1))]),m,{top:top||m,line:INK})};
const candle=(K,p,h=.34)=>{K.line(p,[p[0],p[1],p[2]+h],'#f3ebd0',.08);K.glow([p[0],p[1],p[2]+h+.12],.5,'255,190,90',.6);K.dot([p[0],p[1],p[2]+h+.1],.055,'#ffe08a')};
const book=(K,at,s,t,z,c,w=.17)=>slab(K,at,s-w,s+w,t-.13,t+.13,z,z+.09,c);
P.mat('bkred',['plaster','#7a2a26','rgba(122,30,26,.85)',1]);P.mat('bkblue',['plaster','#2f4a6e','rgba(34,62,104,.85)',1]);P.mat('bkgreen',['plaster','#26533f','rgba(30,82,56,.85)',1]);
const SETS={ledger:(K,at,z,r)=>{const page=(s,t)=>K.flat([at(s-.2,t-.15,z+.02),at(s+.2,t-.15,z+.02),at(s+.2,t+.15,z+.02),at(s-.2,t+.15,z+.02)],'#efe4c4','#5a4426',.02);book(K,at,-.5,.18,z,'bkred');book(K,at,-.46,.2,z+.09,'bkblue',.15);page(.05,-.05);page(.42,.12);for(let i=0;i<4;i++)K.line(at(-.08,-.14+i*.06,z+.03),at(.18,-.14+i*.06,z+.03),'rgba(70,50,40,.6)',.015);const [x,y]=at(.62,-.12,0);K.frustum(x,y,z,z+.12,.08,.08,8,'gold',{line:INK});if(r)candle(K,at(-.2,.24,z))},
  food:(K,at,z,r)=>{for(const [s,t] of [[-.5,-.16],[.45,-.18]]){const [x,y]=at(s,t,0);K.frustum(x,y,z,z+.05,.13,.17,10,'cream',{line:INK});K.dot([x,y,z+.1],.08,'#b06a34')}const [x,y]=at(.05,.1,0);K.frustum(x,y,z,z+.1,.15,.26,10,'gold',{line:INK});for(const [a,b,c] of [[-.08,0,'#b8322e'],[.08,.03,'#d98a2c'],[0,-.08,'#7a9a3a']])K.dot([x+a,y+b,z+.17],.085,c);const [m,n]=at(-.2,-.16,0);K.frustum(m,n,z,z+.2,.06,.09,8,'gold',{line:INK});if(r)candle(K,at(-.4,.22,z))},
  soup:(K,at,z,r)=>{const [x,y]=at(-.1,0,0);K.frustum(x,y,z,z+.36,.2,.26,10,'iron',{line:INK});K.frustum(x,y,z+.3,z+.33,.22,.22,10,'cask',{line:0});for(const [s,t] of [[.4,.12],[.6,-.14],[-.6,.1]]){const [a,b]=at(s,t,0);K.frustum(a,b,z,z+.09,.08,.14,8,'cream',{line:INK})}},
  arcane:(K,at,z,r)=>{book(K,at,-.45,.05,z,'bkblue');candle(K,at(-.1,.22,z));const [x,y]=at(.35,0,0);K.frustum(x,y,z,z+.1,.1,.06,8,'gold',{line:INK});K.glow([x,y,z+.26],.5,'150,120,255',.55);K.dot([x,y,z+.26],.14,'#8f7ae0');K.dot([x-.04,y-.03,z+.31],.045,'#e6dcff')},bare:()=>{}};
function table(K,E,f){const at=frame(f.way),i=img('flat_'+(f.pic||'table_0')),h=.98,end=.866,s0=f.a?-end:-.8,s1=f.z?end:.8,w=.56;K.shadow(.95,.3,.05,.05);
  for(const [s,on] of [[s0+.2,!f.a],[s1-.2,!f.z]])if(on){slab(K,at,s-.1,s+.1,-w*.85,w*.85,0,.13,'wood');slab(K,at,s-.07,s+.07,-w*.55,w*.55,.13,h-.12,'wood')}slab(K,at,s0+(f.a?0:.2),s1-(f.z?0:.2),-.05,.05,.3,.44,'wood');
  slab(K,at,s0,s1,-w,w,h-.13,h,'woodlt');
  if(i){const W=i.width,a=f.a?.28:.07,z=f.z?.72:.99,o=K.P(at(s0,w,h)),p=K.P(at(s1,w,h)),q=K.P(at(s0,-w,h));lay(E.g,i,o,p,q,[W*a,3,W*(z-a),i.height*.92])}
  const odd=(E.x+E.y)%2,put=odd?(s,t,z)=>at(-s,-t*.8,z):at;(SETS[f.set]||SETS.bare)(K,put,h,odd)}
function pew(K,E,f){const at=frame(f.way),e=.866,s0=f.a?-e:-.78,s1=f.z?e:.78;K.shadow(.9,.26,.05,.05);slab(K,at,s0,s1,-.02,.42,.5,.6,'woodlt');for(const [s,on] of [[s0,!f.a],[s1-.12,!f.z]])if(on)slab(K,at,s,s+.12,-.34,.44,0,.8,'wood');slab(K,at,s0,s1,-.34,-.22,.1,1.3,'woodlt');slab(K,at,s0,s1,-.38,-.18,1.3,1.4,'wood')}
function altar(K,E,f){const at=frame('q'),e=f.a?-.866:-.8,e1=f.z?.866:.8;K.shadow(1,.3,.05,.05);slab(K,at,e,e1,-.6,.6,0,.2,'ash');slab(K,at,e+(f.a?0:.12),e1-(f.z?0:.12),-.45,.45,.2,1.1,'ash');slab(K,at,e,e1,-.55,.55,1.1,1.24,'cream');
  K.flat([at(-.45,.55,1.25),at(.45,.55,1.25),at(.45,-.56,1.25),at(-.45,-.56,1.25)],'#8e2a30','#d6a845',.05);K.flat([at(-.45,-.56,1.25),at(.45,-.56,1.25),at(.45,-.56,.55),at(0,-.56,.38),at(-.45,-.56,.55)],'#7a2228','#d6a845',.05);candle(K,at(-.66,.1,1.24),.5);candle(K,at(.66,.1,1.24),.5);
  const [x,y]=at(0,.1,0);K.frustum(x,y,1.24,1.32,.16,.1,8,'gold',{line:INK});K.frustum(x,y,1.32,1.55,.04,.04,6,'gold',{line:0});K.frustum(x,y,1.55,1.85,.08,.17,8,'gold',{line:INK})}
P.wrap('E',(K,E,r,old)=>{const f=furn(E);if(f)return table(K,E,f);if(E.jl||E.jr)return table(K,E,{way:'q',a:E.jl,z:E.jr,pic:E.theme==='plains'||E.theme==='camp'?'table_rough_0':'table_0',set:'food'});old(K,E,r)});
P.wrap('m',(K,E,r)=>pew(K,E,furn(E)||{way:'q',a:E.jl,z:E.jr}));
P.wrap('a',(K,E,r,old)=>{const f=furn(E);f?altar(K,E,f):old(K,E,r)});
window.ROOMS={wall,inner,rugs,furn,loaded:()=>Object.values(IMG).filter(i=>i.ok).length};
})();
