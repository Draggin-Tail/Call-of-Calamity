// Indoor story rooms (data/room_maps.js; user, 2026-12-24): an upright floor before one long straight wall, seen straight on (angle 0, as every
// story scene is: design/scene_polish.md), as a stage set is. The painted furniture stands on it; carpets and table tops are the painted ones laid flat (tex/flat_*.png, tools/props/build.py).
// Pictures only. CITY calls wall() for a block marked `room`; the board calls ROOMS.rugs for a floor tile; tables, pews and altars are props.
(function(){
const P=window.PROPART,S3=Math.sqrt(3),INK='rgba(28,14,8,.85)',IMG={};let LEAN=[.5,-S3/2];const tilt=()=>{LEAN=LOFM&&LOFM.upright?[0,-1]:[.5,-S3/2]};
const img=n=>{let i=IMG[n];if(!i){i=IMG[n]=new Image();i.onload=()=>{i.ok=1;if(P.onload)P.onload()};i.src='tex/'+n+'.png'}return i.ok?i:null};
for(const [k,v] of Object.entries({wood:['planks','#6a4326','rgba(70,30,8,.42)',2],woodlt:['planks','#8a5a32','rgba(140,80,30,.22)',1.6],gplas:['plaster','#3f6b4c','rgba(26,84,52,.72)',2],pplas:['plaster','#54406e','rgba(62,40,96,.7)',2],bplas:['plaster','#8e8872','rgba(120,104,72,.35)',2],
  dkash:['ashlar','#5a5560','rgba(40,34,58,.42)',2],viash:['ashlar','#6a648a','rgba(58,50,112,.36)',2],dkbrick:['wall','#4c4650','rgba(24,20,34,.35)',2],cream:['plaster','#e6dcc0','rgba(250,240,214,.4)',1.6]}))P.mat(k,v);
const strip=n=>P.strip(n);
// a picture laid on three corners: a its top left, b its top right, c its bottom left
const lay=(g,i,a,b,c,s)=>{const [sx,sy,sw,sh]=s||[0,0,i.width,i.height];g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.transform((b[0]-a[0])/sw,(b[1]-a[1])/sw,(c[0]-a[0])/sh,(c[1]-a[1])/sh,a[0],a[1]);g.drawImage(i,sx,sy,sw,sh,0,0,sw,sh);g.restore()};
// ---- a wall. b.room: {side: 'back' or 'right', look, plan (one letter a hex: S bookcase, W window, G stained glass, B hanging, c candles, D door, HH hearth, TT the tithe door, | a pier, . bare), z (floor there)}
const TH=.55,SHELF=.36,FIRE=.44; // how far bookcases and hearths stand out
function wall(b,E,K){tilt();const r=b.room,L=E.LV,g=E.g,H=b.hi*L,back=r.side==='back',front=r.side==='front', // front: the wall behind the attackers, seen only when the board is turned round
    A=front?[b.right(b.v0),b.v0]:back?[b.left(b.v1),b.v1]:[b.left(b.v0),b.v0],D=front?[b.left(b.v0),b.v0]:back?[b.right(b.v1),b.v1]:[b.left(b.v1),b.v1],len=Math.hypot(D[0]-A[0],D[1]-A[1]),d=[(D[0]-A[0])/len,(D[1]-A[1])/len],n=front?[0,-1]:back?[0,1]:[-S3/2,-.5],N=[...n,0],
    q=(a,z,o=0)=>[A[0]+d[0]*a+n[0]*o,A[1]+d[1]*a+n[1]*o,z],face=(a0,a1,z0,z1,m,o=0,ln)=>K.face([q(a0,z0,o),q(a1,z0,o),q(a1,z1,o),q(a0,z1,o)],m,N,{line:ln||0}),pic=(i,a0,a1,z0,z1,o=.05)=>i&&lay(g,i,K.P(q(a0,z1,o)),K.P(q(a1,z1,o)),K.P(q(a0,z0,o))),W=r.look,
    out=front?[-LEAN[0]*TH,-LEAN[1]*TH]:back?[LEAN[0]*TH,LEAN[1]*TH]:[TH,0],cap=[q(0,H),q(len,H),...(back&&!LOFM.upright?[[q(len,H)[0]+TH,q(len,H)[1],H],[q(len,H)[0]+TH+out[0],q(len,H)[1]+out[1],H]]:[[q(len,H)[0]+out[0],q(len,H)[1]+out[1],H]]),[q(0,H)[0]+out[0],q(0,H)[1]+out[1],H]];
  if(!E.top&&K.facing(N)<.02&&!LOFM.scene){const lo=(r.z?Math.min(...r.z):0)*L+.12,c=cap.map(p=>[p[0],p[1],lo]);K.face(c,'dkash',[0,0,1],{line:INK});return} // in a fight the board turns: a wall seen from behind is cut down to its foot
  if(E.top||K.facing(N)<.02){K.face(cap,'dkash',[0,0,1],{line:INK});return}
  // the cut ends, the top, then the wall itself
  const e=back?q(0,0):q(len,0),e1=[e[0]+out[0],e[1]+out[1]],en=back||front?[-S3/2,-.5,0]:[0,1,0];K.face([[...e.slice(0,2),0],[...e1,0],[...e1,H],[...e.slice(0,2),H]],'dkash',en,{line:INK});
  // the wall stands on the floor in front of it, in as many lengths as that floor has levels (a story room's runs down to the ground)
  const n1=r.plan.length,step=len/n1,runs=[];for(let i=0;i<n1;i++){const z=LOFM.scene||!r.z?0:r.z[i]*L,e=runs[runs.length-1];if(e&&e[2]===z)e[1]=i+1;else runs.push([i,i+1,z])}
  for(const [i0,i1,z] of runs){const x0=i0*step,x1=i1*step,wz=z+(W.wain?1.25:0);face(x0,x1,z,H,W.m);
    if(W.wain){face(x0,x1,z,wz,W.wain,.02);const m=Math.round((x1-x0)/.87);for(let i=0;i<=m;i++){const a=x0+(x1-x0)*i/m;K.line(q(a,z+.2,.04),q(a,wz-.08,.04),'rgba(24,10,4,.5)',.05);K.line(q(a+.05,z+.2,.04),q(a+.05,wz-.08,.04),'rgba(255,220,170,.16)',.03)}face(x0,x1,wz-.1,wz+.06,'wood',.07,INK)}
    if(W.beam){for(let i=i0+i0%2;i<=i1;i+=2){const a=Math.min(len-.11,Math.max(.11,i*step));face(a-.11,a+.11,wz,H-.2,'logs',.06,INK)}}
    else if(W.pier)for(let i=Math.ceil(i0/W.pier)*W.pier;i<=i1;i+=W.pier){const a=Math.min(len-.22,Math.max(.22,i*step));face(a-.22,a+.22,z,H-.2,'ash',.1,INK);face(a-.3,a+.3,z,z+.4,'ash',.14,INK);face(a-.3,a+.3,H-.62,H-.34,'ash',.14,INK)}
    face(x0,x1,z,z+.18,W.wain?'wood':'ash',.08,INK)}
  face(0,len,H-.32,H,W.beam||W.wain?'logs':'ash',.1,INK);
  const f=i=>(r.z?r.z[Math.min(n1-1,Math.floor(i))]:0)*L;
  // the painted pieces (props/wall_*.png, frames side by side): kind, version, middle, foot, height; width follows unless given
  const hang=(k,v,a,z,h,w)=>{const m=strip('wall_'+k);if(!m)return;const N=k==='cloth'?5:k==='lattice'||k==='sun'?1:4,fw=m.width/N;w=w||h*fw/m.height;lay(g,m,K.P(q(a-w/2,z+h,.05)),K.P(q(a+w/2,z+h,.05)),K.P(q(a-w/2,z,.05)),[v*fw,0,fw,m.height]);return w};
  // in a fight the board turns, so hearths and bookcases stand out from the wall (user, 2026-12-25), their fronts the painted ones; a story room, seen straight on, keeps the flat pictures
  let floor=0;b.fit=[];const box=(a0,a1,o0,o1,z0,z1,m,top)=>{const p=(a,o,z)=>q(a,z,o),A=[[a0,o0],[a1,o0],[a1,o1],[a0,o1]];b.fit.push({z:floor,pts:A.flatMap(u=>[p(...u,z0),p(...u,z1)])});K.solid(A.map((u,i)=>{const v=A[(i+1)%4];return[p(...u,z0),p(...v,z0),p(...v,z1),p(...u,z1)]}).concat([A.map(u=>p(...u,z1))]),m,{top:top||m,line:INK})};
  // the part x0..x1, y0..y1 (pixels) of frame v, laid at depth o (o1 at its top)
  const put=(m,n,v,x0,x1,y0,y1,X,Z,o,o1)=>{const fw=m.width/n;lay(g,m,K.P(q(X(x0),Z(y0),o1===undefined?o:o1)),K.P(q(X(x1),Z(y0),o1===undefined?o:o1)),K.P(q(X(x0),Z(y1),o)),[v*fw+x0,y0,x1-x0,y1-y0])};
  const shelf=(v,a,z,h,w)=>{const m=strip('wall_shelf');if(!m)return;floor=z;const X=x=>a+(x-134)/268*w,Z=y=>z+(330-y)/330*h;box(X(10),X(258),0,SHELF,z,Z(34),'oak');put(m,4,v,10,258,34,330,X,Z,SHELF);box(X(2),X(266),0,SHELF+.07,Z(34),Z(20),'oak')};
  const HEARTH=[{s:[16,304,302],b:[33,288],m:[18,302,118,150],h:[57,262,84,236],f:[93,228,188,232],mat:'ash'},null,null,{s:[2,318,300],b:[18,302],m:[4,318,108,153],h:[32,288,60,262],f:[70,252,178,206],mat:'dkash'}];
  const hearth=(v,a,h,z0)=>{const m=strip('wall_hearth'),D=HEARTH[v];if(!m||!D)return;floor=z0;const k=h/330,X=x=>a+(x-160)*k,Z=y=>z0+(330-y)*k,o=FIRE,[f0,f1,ft,fs]=D.f,by=D.s[2];
    box(X(D.s[0]),X(D.s[1]),0,o+.24,z0-.02,Z(by),D.mat);put(m,4,v,D.s[0],D.s[1],by,330,X,Z,o+.24);
    box(X(D.b[0]),X(D.b[1]),0,o,Z(by),Z(D.m[3]),D.mat);
    // the arch: what lies inside it is set back, with the side of the opening showing
    const arch=()=>{const R=[],n=12;R.push([f0,by],[f0,fs]);for(let i=0;i<=n;i++){const t=Math.PI*(1-i/n);R.push([(f0+f1)/2+Math.cos(t)*(f1-f0)/2,fs-Math.sin(t)*(fs-ft)])}R.push([f1,by]);return R.map(([x,y])=>K.P(q(X(x),Z(y),o)))},trace=L=>L.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])),R=arch();
    g.save();g.beginPath();trace(R);g.closePath();g.clip();const i0=o-.3;K.flat([q(X(f0),Z(by),o),q(X(f1),Z(by),o),q(X(f1),Z(by),i0),q(X(f0),Z(by),i0)],'#5a4a44');for(const [x,c] of [[f0,'#4a2c20'],[f1,'#5c3524']])K.flat([q(X(x),Z(by),o),q(X(x),Z(by),i0),q(X(x),Z(ft-20),i0),q(X(x),Z(ft-20),o)],c);
      put(m,4,v,f0,f1,ft,by,X,Z,i0);K.glow(q(X(160),Z(262),i0),1.1,'255,150,50',.4);g.restore();
    g.save();g.beginPath();trace([[D.b[0],D.m[3]],[D.b[1],D.m[3]],[D.b[1],by],[D.b[0],by]].map(([x,y])=>K.P(q(X(x),Z(y),o))));g.closePath();trace(R);g.closePath();g.clip('evenodd');put(m,4,v,D.b[0],D.b[1],D.m[3],by,X,Z,o);g.restore();
    box(X(D.m[0]),X(D.m[1]),0,o+.14,Z(D.m[3]),Z(D.m[2]),'oak');put(m,4,v,D.m[0],D.m[1],D.m[2]+2,D.m[3],X,Z,o+.14);
    const [h0,h1,t0,t1]=D.h,zb=Z(D.m[2]),zt=Z(0),B=[[h0,0],[h1,0],[h1,o-.04],[h0,o-.04]].map(([x,d])=>q(X(x),zb,d)),T=[[t0,0],[t1,0],[t1,.2],[t0,.2]].map(([x,d])=>q(X(x),zt,d));b.fit.push({z:floor,pts:B.concat(T)});K.solid(B.map((p,i)=>[p,B[(i+1)%4],T[(i+1)%4],T[i]]).concat([T]),D.mat,{line:INK});
    put(m,4,v,0,320,0,D.m[2],X,Z,o-.04,.2)};
  // what stands out from the wall comes after all that hangs flat on it, from the far end to the near one, so the nearer covers the farther from every side; a story room paints as it goes
  const stand=[],put1=(a,draw)=>LOFM.scene?draw():stand.push({y:K.P(q(a,0))[1],draw});
  for(let i=0;i<n1;i++)if(r.plan[i]==='S'&&r.plan[i-1]!=='S'){let e=i;while(r.plan[e]==='S')e++;const L0=(e-i)*step,cnt=Math.max(1,Math.round(L0/2.1)),z=f(i),h=Math.min(H-.5-z,2.85),w=Math.min(e-i===1?LOFM.scene?2.05:1.68:L0/cnt,2.45);
    for(let c=0;c<cnt;c++){const a=i*step+L0*(c+.5)/cnt,v=(i+c)%4;put1(a,()=>LOFM.scene?hang('shelf',v,a,z+.02,h,w):shelf(v,a,z+.02,h,w))}}
  const CLOTH={'#7d2b2b':0,'#1f3f6e':1,'#1d5a3c':2,'#4a2a72':4};
  const moon=back?[...r.plan].findIndex((c,i)=>c==='W'&&i%4===1):-1; // one window of a room shows the moon, and only one (user, 2026-12-25)
  for(let i=0;i<n1;i++){const c=r.plan[i],a=(i+.5)*step,z=f(i),hi=H-.4;
    if(c==='W'||c==='G'){const h=Math.min(2.6,hi-z-1);hang(c==='W'?'night':'glass',c==='W'?i===moon?2:[0,3,1,3][i%4]:i%4,a,z+(c==='W'&&W.wain?1.18:1.05),h)}
    else if(c==='L'){const h=Math.min(5.3,hi-z-1.1);K.glow(q(a,z+.9+h*.55,.1),1.3,'255,214,130',.2);hang('lattice',0,a,z+.9,h,1.62)} // a tall window of gold lattice
    else if(c==='U'){const h=Math.min(3,hi-z-1);hang('sun',0,a,hi-h,h,1.72)}
    else if(c==='N'&&r.plan[i-1]!=='N'){const m=(i+1)*step;hang('door',2,m,z+.02,5.6,4.6);hang('glass',0,m,z+5.75,2.9)} // the great double door, two hexes wide or more, a sun window over it
    else if(c==='B'){const h=Math.min(2.25,hi-z-1);hang('cloth',CLOTH[W.cloth]===undefined?0:CLOTH[W.cloth],a,hi-h,h)}
    else if(c==='c'){const y=z+2.15;K.box(...q(a,0,.1).slice(0,2),y-.34,y-.02,.05,.05,0,'iron');K.line(q(a-.24,y,.24),q(a+.24,y,.24),'#c9a24a',.07);K.line(q(a,y-.2,.08),q(a,y,.24),'#8a6a2a',.06);for(const x of [-.22,0,.22]){K.line(q(a+x,y,.26),q(a+x,y+.3,.26),'#f1e9cf',.08);K.glow(q(a+x,y+.42,.26),.3,'255,190,90',.75);K.dot(q(a+x,y+.4,.26),.055,'#ffdf80')}K.glow(q(a,y+.3,.2),1.7,'255,180,90',.3)}
    else if(c==='D')hang('door',W.door||1,a,z+.02,Math.min(2.95,hi-z))
    else if(c==='H'&&r.plan[i-1]!=='H'){const m=(i+1)*step;put1(m,()=>{LOFM.scene?hang('hearth',W.hearth||0,m,.02,H-.33):hearth(W.hearth||0,m,H-.35-z,z+.02);K.glow(q(m,(LOFM.scene?0:z)+(H-.33)*.2,.1),1.6,'255,140,50',.35)})} // two hexes wide or more, its chimney reaching the ceiling
    else if(c==='T'&&r.plan[i-1]!=='T'){const m=(i+1)*step,h=Math.min(4.2,hi);hang('door',3,m,.02,h); // the tithe door: iron, with a lit slot where the books go in
      const y=h*.62;K.glow(q(m,y,.1),1.7,'90,235,200',.6);face(m-.55,m+.55,y-.15,y+.15,'iron',.08,INK);K.line(q(m-.42,y,.1),q(m+.42,y,.1),'#b8ffe8',.11)}
  }
  stand.sort((p,q)=>p.y-q.y).forEach(p=>p.draw());
  // soft shade: under the ceiling, and where the wall meets the floor
  const shade=(z0,z1,al)=>{const a=K.P(q(0,z0)),c=K.P(q(0,z1)),y=Math.abs(a[1]-c[1]);for(let i=0;i<5;i++)K.flat([q(0,z0+(z1-z0)*i/5,.02),q(len,z0+(z1-z0)*i/5,.02),q(len,z0+(z1-z0)*(i+1)/5,.02),q(0,z0+(z1-z0)*(i+1)/5,.02)],`rgba(8,5,16,${al*(1-i/5)})`)};shade(H-.3,H-2.2,.34);
  if(!back)K.flat([q(0,0,.02),q(len,0,.02),q(len,H,.02),q(0,H,.02)],'rgba(10,6,24,.2)'); // the right wall lies in shade
  K.face(cap,'dkash',[0,0,1],{line:INK});K.line(cap[0],cap[1],'#d9cfb4',.06)}
// the room side of a wall, as an edge the floor stops at
const inner=b=>{if(b.room.side==='front'){const p=[b.right(b.v0),b.v0],q=[b.left(b.v0),b.v0];return{p,q,len:p[0]-q[0],n:[0,-1]}}const back=b.room.side==='back',p=back?[b.left(b.v1),b.v1]:[b.left(b.v0),b.v0],q=back?[b.right(b.v1),b.v1]:[b.left(b.v1),b.v1];return{p,q,len:Math.hypot(q[0]-p[0],q[1]-p[1]),n:back?[0,1]:[-S3/2,-.5]}};
// the left rim of a leaning hall, on from the end of a wall along its rows
const rim=b=>{const p=[b.left(b.v1),b.v1],q=[b.left(b.v0),b.v0];return{p,q,len:Math.hypot(q[0]-p[0],q[1]-p[1]),n:[S3/2,.5]}};
// What stands out from a wall is painted with the wall, before the floor in front of it. So the floor beside it leaves out its outline (b.fit: the boxes it was built from): `t.fit` holds the walls a tile touches
function fit(g,t,d,R,P2){for(const b of t.fit)for(const f of b.fit||[]){if(d>(f.z+.3)*R)continue; // a higher floor stands in front of it
  const S=f.pts.map(p=>P2(p[0],p[1],p[2]*R)).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),x=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const h=[];for(const p of L){while(h.length>1&&x(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p)}h.pop();return h},Q=half(S).concat(half(S.reverse()));
  const c=P2(t.wx,t.wy,d);if(Q.every(p=>p[0]<c[0]-R*1.1)||Q.every(p=>p[0]>c[0]+R*1.1))continue;
  g.beginPath();g.rect(-1e4,-1e4,3e4,3e4);Q.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.clip('evenodd')}}
// ---- a runner: one long carpet up the lean from v0 to v1 (user, 2026-12-11), its middle at u when v is 0. The steps lay it on their own treads (stairs.js)
const midAt=(r,v)=>r.u-v*S3/3;
function runner(g,C,wx,wy,z,P2,r){if(wy<r.v0-1.5||wy>r.v1+1.5||Math.abs(wx-midAt(r,wy))>r.w/2+2)return;const at=(t,v)=>P2(midAt(r,v)+t*r.w/2,v,z).slice(0,2),a=Math.max(r.v0,wy-1.2),b=Math.min(r.v1,wy+1.2),band=(t0,t1,c)=>{g.beginPath();[at(t0,a),at(t1,a),at(t1,b),at(t0,b)].forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fillStyle=c;g.fill()},[c,e]=LOFM.rugColor;
  g.save();g.beginPath();C.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.clip();band(-1.04,1.04,'rgba(40,14,6,.6)');band(-1,1,c);band(-.96,-.86,e);band(.86,.96,e);band(-.8,-.77,e);band(.77,.8,e);
  g.strokeStyle='rgba(60,18,4,.16)';g.lineWidth=1;for(let v=Math.ceil(a/.25)*.25;v<b;v+=.25){const p=at(-.76,v),q=at(.76,v);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}
  for(const v of [r.v0,r.v1])if(Math.abs(v-wy)<1.2){const s=v===r.v0?1:-1,p=[at(-1,v),at(1,v),at(1,v+s*.18),at(-1,v+s*.18)];g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fillStyle=e;g.fill()}
  // the joints of the floor show through a little, so the hexes can still be counted
  g.beginPath();C.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.strokeStyle='rgba(30,10,4,.38)';g.lineWidth=1;g.stroke();g.restore()}
// ---- carpets: LOFM.rugs [{pic, u, v, l, w, way: 'q' along the row or 'y' up the lean}], drawn on each floor tile they reach
const mapRugs=()=>LOFM&&LOFM.rugs||null;
function rugs(g,C,wx,wy,z,P2){tilt();for(const r of mapRugs()||[]){if(r.runner){runner(g,C,wx,wy,z,P2,r);continue}if(Math.abs(wx-r.u)+Math.abs(wy-r.v)>(r.l+r.w)/2+2.5)continue;const i=img('flat_'+r.pic);if(!i)continue;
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
// a pew seen from behind, as it is in a story room: slices of the painted one, so that a row of them is one long pew
function pew(K,E,f){const im=!E.th&&f.way!=='y'&&strip('pew');if(im){const h=1.5,fw=im.width/4,W0=346/270*h,c=S3/W0,[x,y]=K.P([0,.2,0]),u=E.R*E.s,x0=f.a?f.z?(1-c)/2:1-c:f.z?0:(1-c)/2,one=!f.a&&!f.z,w=one?W0:S3;K.shadow(.95,.26,.05,.05);
    E.g.save();E.g.imageSmoothingQuality='high';E.g.drawImage(im,(f.a&&f.z?3:0)*fw+(one?0:x0*fw),0,one?fw:c*fw,im.height,x-w/2*u,y-h*u,w*u+.6,h*u);E.g.restore();return}
  const at=frame(f.way),e=.866,s0=f.a?-e:-.78,s1=f.z?e:.78;K.shadow(.9,.26,.05,.05);slab(K,at,s0,s1,-.02,.42,.5,.6,'woodlt');for(const [s,on] of [[s0,!f.a],[s1-.12,!f.z]])if(on)slab(K,at,s,s+.12,-.34,.44,0,.8,'wood');slab(K,at,s0,s1,-.34,-.22,.1,1.3,'woodlt');slab(K,at,s0,s1,-.38,-.18,1.3,1.4,'wood')}
function altar(K,E,f){const at=frame('q'),e=f.a?-.866:-.8,e1=f.z?.866:.8;K.shadow(1,.3,.05,.05);slab(K,at,e,e1,-.6,.6,0,.2,'ash');slab(K,at,e+(f.a?0:.12),e1-(f.z?0:.12),-.45,.45,.2,1.1,'ash');slab(K,at,e,e1,-.55,.55,1.1,1.24,'cream');
  K.flat([at(-.45,.55,1.25),at(.45,.55,1.25),at(.45,-.56,1.25),at(-.45,-.56,1.25)],'#8e2a30','#d6a845',.05);K.flat([at(-.45,-.56,1.25),at(.45,-.56,1.25),at(.45,-.56,.55),at(0,-.56,.38),at(-.45,-.56,.55)],'#7a2228','#d6a845',.05);candle(K,at(-.66,.1,1.24),.5);candle(K,at(.66,.1,1.24),.5);
  const [x,y]=at(0,.1,0);K.frustum(x,y,1.24,1.32,.16,.1,8,'gold',{line:INK});K.frustum(x,y,1.32,1.55,.04,.04,6,'gold',{line:0});K.frustum(x,y,1.55,1.85,.08,.17,8,'gold',{line:INK})}
P.wrap('E',(K,E,r,old)=>{const f=furn(E);if(f)return table(K,E,f);if(E.jl||E.jr)return table(K,E,{way:'q',a:E.jl,z:E.jr,pic:E.theme==='plains'||E.theme==='camp'?'table_rough_0':'table_0',set:'food'});old(K,E,r)});
P.wrap('m',(K,E,r)=>pew(K,E,furn(E)||{way:'q',a:E.jl,z:E.jr}));
P.wrap('a',(K,E,r,old)=>{const f=furn(E);f?altar(K,E,f):old(K,E,r)});
P.add('Z',K=>{K.shadow(.9);K.box(0,0,0,1.5,.8,.4,0,'wood');K.box(0,0,1.5,1.62,.88,.46,0,'woodlt')},[1.5,2.8,1.1]);
// ---- in the halls people fight in (hall_maps.js) a cupboard or a throne stands with its back to its wall and turns with the board: a built body, its front the painted one.
// t runs from the wall (-.72) out into the room; a front is [frame, x0, x1, y0, y1] of the painted strip
P.mat('oak',['planks','#8f5630','rgba(112,54,24,.62)',1.2]);P.mat('seat',['plaster','#3c68a0','rgba(44,92,150,.85)',1]);
const against=(E,f)=>{const back=f.wall==='back',a=back?[1,0]:[.5,-S3/2],b=back?[0,1]:[-S3/2,-.5];return{at:(s,t,z)=>[a[0]*s+b[0]*t,a[1]*s+b[1]*t,z],n:[...b,0]}};
const front=(K,E,A,name,[i,x0,x1,y0,y1],w,t,z0,z1)=>{const m=strip(name);if(!m||K.facing(A.n)<.02)return;const fw=m.width/4,s=K.P(A.at(1,t,0))[0]<K.P(A.at(-1,t,0))[0]?-1:1;lay(E.g,m,K.P(A.at(-w*s,t,z1)),K.P(A.at(w*s,t,z1)),K.P(A.at(-w*s,t,z0)),[i*fw+x0,y0,x1-x0,y1-y0])};
const CUP=[[11,239,82,269],[9,245,40,269],[12,238,89,269],[9,239,121,269]];
P.wrap('Z',(K,E,r,old)=>{const f=furn(E);if(!f||!f.wall)return old(K,E,r);const A=against(E,f),[x0,x1,y0,y1]=CUP[f.v],w=.86,h=(y1-y0)/128;K.flat([[-w-.05,-.74],[w+.12,-.74],[w+.12,.3],[-w-.05,.3]].map(([s,t])=>A.at(s,t,.01)),'rgba(0,0,0,.3)');
  slab(K,A.at,-w,w,-.72,.1,0,h,'oak');front(K,E,A,'cupboard',[f.v,x0,x1,y0,y1],w,.1,0,h);slab(K,A.at,-w-.06,w+.06,-.74,.17,h,h+.1,'oak');if(f.v===3)candle(K,A.at(.5,-.3,h+.1))});
P.wrap('j',(K,E,r,old)=>{const f=furn(E);if(!f||!f.wall)return old(K,E,r);const A=against(E,f),w=.82,L=[
  ()=>{slab(K,A.at,-w*.88,w*.88,-.72,-.5,0,1.95,'ash');front(K,E,A,'throne',[1,14,158,11,167],w*.88,-.5,.76,2.4)},
  ()=>{slab(K,A.at,-w,w,-.5,.36,0,.62,'ash');front(K,E,A,'throne',[1,4,168,209,268],w,.36,0,.62);slab(K,A.at,-w+.24,w-.24,-.5,.32,.62,.76,'seat')},
  ()=>{for(const s of [-1,1])slab(K,A.at,s<0?-w:w-.24,s<0?-w+.24:w,-.5,.36,.62,1.05,'ash')}];
  K.shadow(1,.32,.05,.05);if(K.facing(A.n)<0)L.reverse();for(const d of L)d()});
window.ROOMS={wall,inner,rim,fit,midAt,rugs,furn,loaded:()=>Object.values(IMG).filter(i=>i.ok).length};
})();
