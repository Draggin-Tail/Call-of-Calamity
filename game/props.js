// Prop and tile art (map pass 4). Every prop is small low-poly geometry in hex units, textured from tex/ and lit like the tiles,
// so it turns with the board. drawTile (index.html) calls PROPART.ground (what lies on the tile), PROPART.draw (the prop),
// PROPART.cap (a stone wall's coping) and PROPART.fringe (turf hanging over a ledge). Pictures only: no rules live here.
// env: {g, P2(wx,wy,zPx)->[x,y], R, th (board degrees), KY, rot, pat(name)->CanvasPattern|null, theme, wx, wy, d (tile top, px),
// x, y, s (prop scale), oy (screen shift, px)}. Everything is seeded by the tile, so a redraw over a unit comes out the same.
(function(){
const TAU=Math.PI*2;
const rng=(x,y,k=0)=>{let a=(x*73856093^y*19349663^k*83492791)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}};
// name: [texture, flat colour (while it loads), tint, hex units per image]
const MAT={rock:['cliff_stone','#7d8187',null,1.5],stone:['stone','#9a948a',null,1.4],pale:['stone','#bdb6a4','rgba(235,225,195,.28)',1.4],dstone:['stone_dark','#4a4750',null,1.4],
  ashlar:['ashlar','#8a8478',null,1.3],cobble:['cobble','#807a70',null,1.6],logs:['logs','#6b4a2a',null,1],bark:['logs','#4a3220','rgba(30,16,6,.38)',.9],grey:['logs','#7a6c5c','rgba(150,150,140,.38)',.9],
  planks:['planks','#8a5a2c','rgba(110,62,20,.12)',1.1],planks2:['planks','#a06b34','rgba(255,214,150,.12)',1.1],canvas:['plaster','#c9b98a','rgba(190,160,96,.3)',1.5],red:['awning_red','#8a1f2a',null,1.6],
  sack:['thatch','#a8884f','rgba(150,110,60,.35)',.9],iron:['stone_dark','#34323a','rgba(12,12,20,.45)',1.4],bone:['plaster','#e6dfc8','rgba(255,244,210,.18)',1.2],gold:['sand','#d8ac3c','rgba(230,165,25,.62)',1],
  tile:['rooftile','#9a4a32',null,1.2],shingle:['shingle','#7a5236',null,1.2],slate:['slate','#4a5266',null,1.2],thatch:['thatch','#b09350',null,1.3],plaster:['plaster','#d9cfb4','rgba(236,222,186,.22)',1.5],
  soil:['dirt_dark','#4a3626',null,1.4],dirt:['dirt','#6e5238',null,1.6],ice:['snow','#bfe6f5','rgba(110,190,235,.45)',1.4],snow:['snow','#eef4f8',null,1.4],
  crystal:['water','#5fd39a','rgba(70,235,150,.6)',1],obsidian:['stone_dark','#221c2e','rgba(30,8,54,.5)',1.2],moss:['grass_wet','#5d7a36',null,1.4]};
const norm=v=>{const m=Math.hypot(...v)||1;return v.map(c=>c/m)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const LIGHT=norm([-.55,.4,.72]); // screen light: from the upper left, a little toward the viewer
const poly=(g,P,fill,stroke,lw)=>{g.beginPath();P.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw||1;g.stroke()}};

function pen(E){
  const {g,R,th,rot}=E,s=E.s,KY=E.KY;
  const P=([x,y,z])=>{const [a,b]=E.P2(E.wx+x*s,E.wy+y*s,E.d+z*s*R+((E.gx||0)*x+(E.gy||0)*y)*s/* gx, gy: the ground's slope, px per hex unit */);return[a,b+(E.oy||0)]};
  const SV=([x,y,z])=>{const [rx,ry]=rot(x,y,th);return[rx*R*s,(ry*KY-z)*R*s]};
  const view=norm([0,1,KY]);
  // paint a screen polygon with a material, its texture laid by the 2x2 matrix (u, v) from origin o
  const fill=(S,m,u,v,o,shade,line)=>{
    const [tex,flat,tint,span]=MAT[m],pt=E.pat(tex);
    if(pt){const k=span/128;pt.setTransform(new DOMMatrix([u[0]*k,u[1]*k,v[0]*k,v[1]*k,o[0],o[1]]));poly(g,S,pt);if(tint)poly(g,S,tint)}else poly(g,S,flat);
    if(shade>0)poly(g,S,`rgba(255,238,200,${Math.min(.3,shade*.75)})`);else if(shade<0)poly(g,S,`rgba(6,8,18,${Math.min(.62,-shade*.68)})`);
    if(line!==0)poly(g,S,null,line||'rgba(12,10,14,.5)',Math.max(.7,R*.025))};
  // a convex solid: faces as lists of points. Back faces are culled, the rest painted far to near.
  const solid=(faces,m,o={})=>{
    const all=faces.flat(),C=[0,1,2].map(i=>all.reduce((a,p)=>a+p[i],0)/all.length),vis=[];
    for(const f of faces){
      const c=[0,1,2].map(i=>f.reduce((a,p)=>a+p[i],0)/f.length);let n=[0,0,0];
      for(let i=0;i<f.length;i++){const a=f[i],b=f[(i+1)%f.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])}
      n=norm(n);if(n[0]*(c[0]-C[0])+n[1]*(c[1]-C[1])+n[2]*(c[2]-C[2])<0)n=n.map(v=>-v);
      const [rx,ry]=rot(n[0],n[1],th),rn=[rx,ry,n[2]];if(rn[0]*view[0]+rn[1]*view[1]+rn[2]*view[2]<=.02)continue;
      const [,cy]=rot(c[0],c[1],th);vis.push({f,n,rn,z:cy+c[2]*KY})}
    vis.sort((a,b)=>a.z-b.z);
    for(const {f,n,rn} of vis){
      const flatTop=Math.hypot(n[0],n[1])<.02,t=flatTop?[1,0,0]:norm([-n[1],n[0],0]);let b=cross(n,t);if(b[2]>0||flatTop&&b[1]<0)b=b.map(v=>-v);
      const mat=o.top&&n[2]>(o.topAt||.75)?o.top:m;
      fill(f.map(P),mat,SV(t),SV(b),P(f[0]),rn[0]*LIGHT[0]+rn[1]*LIGHT[1]+rn[2]*LIGHT[2]-.5,o.line)}
  };
  const ring=(cx,cy,z,r,n,a0=0,jit)=>Array.from({length:n},(_,i)=>{const a=a0+i*TAU/n,k=jit?1+(jit()-.5)*.45:1;return[cx+Math.cos(a)*r*k,cy+Math.sin(a)*r*k,z]});
  const bridge=(A,B)=>A.map((p,i)=>[p,A[(i+1)%A.length],B[(i+1)%B.length],B[i]]);
  const frustum=(cx,cy,z0,z1,r0,r1,n,m,o={})=>{const A=ring(cx,cy,z0,r0,n,o.a||0),B=ring(cx,cy,z1,r1,n,o.a||0);solid(o.open?bridge(A,B):bridge(A,B).concat([B]),m,o)};
  // a box (half widths hw, hd) turned by a, from z0 to z1
  const box=(cx,cy,z0,z1,hw,hd,a,m,o={})=>{const c=Math.cos(a),sn=Math.sin(a),at=(u,v,z)=>[cx+u*c-v*sn,cy+u*sn+v*c,z];
    const A=[at(-hw,-hd,z0),at(hw,-hd,z0),at(hw,hd,z0),at(-hw,hd,z0)],B=[at(-hw,-hd,z1),at(hw,-hd,z1),at(hw,hd,z1),at(-hw,hd,z1)];solid(bridge(A,B).concat([B]),m,o);return at};
  const rock=(cx,cy,z,r,h,m,rand,o={})=>{const a=rand()*TAU,A=ring(cx,cy,z,r,7,a,rand),B=ring(cx,cy,z+h*.55,r*.88,7,a+.3,rand).map(p=>[p[0],p[1],p[2]+(rand()-.5)*h*.2]),C=ring(cx+(rand()-.5)*r*.4,cy+(rand()-.5)*r*.4,z+h,r*.42,7,a+.1,rand);
    solid(bridge(A,B).concat(bridge(B,C),[C]),m,o)};
  const spike=(cx,cy,z,r,h,m,n,lean,rand,o={})=>{const A=ring(cx,cy,z,r,n,rand()*TAU),tip=[cx+lean[0],cy+lean[1],z+h];solid(A.map((p,i)=>[p,A[(i+1)%n],tip]),m,o)};
  const line=(a,b,col,w)=>{const p=P(a),q=P(b);g.beginPath();g.moveTo(...p);g.lineTo(...q);g.strokeStyle=col;g.lineWidth=Math.max(.8,w*R*s);g.lineCap='round';g.stroke()};
  // a limb: a tapered stroke from a to b, textured
  const limb=(a,b,wa,wb,m)=>{const p=P(a),q=P(b),dx=q[0]-p[0],dy=q[1]-p[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,A=wa*R*s/2,B=wb*R*s/2,
    S=[[p[0]+nx*A,p[1]+ny*A],[q[0]+nx*B,q[1]+ny*B],[q[0]-nx*B,q[1]-ny*B],[p[0]-nx*A,p[1]-ny*A]];fill(S,m,[nx*R*s,ny*R*s],[dx/L*R*s,dy/L*R*s],p,0);
    const left=nx<0?1:-1;poly(g,[S[0],S[1],q,p].map((v,i)=>i<2&&left<0?S[3-i]:v),'rgba(255,230,190,.16)')};
  const dot=(a,r,col)=>{const [x,y]=P(a);g.beginPath();g.arc(x,y,Math.max(.6,r*R*s),0,TAU);g.fillStyle=col;g.fill()};
  const flat=(pts,col,stroke,w)=>poly(g,pts.map(P),col,stroke,w&&w*R*s);
  const glow=(a,r,rgb,al)=>{const [x,y]=P(a),rr=r*R*s,gr=g.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,`rgba(${rgb},${al})`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.beginPath();g.arc(x,y,rr,0,TAU);g.fill()};
  const shadow=(rx,al=.34,dx=.08,dy=.04)=>{const c=P([dx,dy,0]);g.beginPath();g.ellipse(c[0],c[1],rx*R*s,rx*R*s*KY,0,0,TAU);g.fillStyle=`rgba(0,0,0,${al})`;g.fill()};
  // a patch lying on the ground, ragged at the edge
  const patch=(cx,cy,r,m,rand,al=1,z=0)=>{const S=ring(cx,cy,z,r,11,rand()*TAU,rand).map(P),[,,,span]=MAT[m];g.save();g.globalAlpha=al;fill(S,m,SV([1,0,0]),SV([0,1,0]),P([cx-span/2,cy-span/2,z]),0,0);g.restore()};
  // a clump of leaves: a scalloped ball skinned with turf, lit from the upper left
  const leaves=(a,r,m,rand,dim=0)=>{const [x,y]=P(a),rr=r*R*s,N=11,a0=rand()*TAU,pts=[];for(let i=0;i<N;i++){const t=a0+i*TAU/N;pts.push([t,rr*(.86+rand()*.16)])}
    const at=(t,k)=>[x+Math.cos(t)*k,y+Math.sin(t)*k*.9];g.beginPath();g.moveTo(...at(pts[0][0],pts[0][1]));for(let i=0;i<N;i++){const p=pts[i],q=pts[(i+1)%N],mid=p[0]+TAU/N/2;g.quadraticCurveTo(...at(mid,(p[1]+q[1])/2*1.28),...at(q[0],q[1]))}g.closePath();
    const [tex,flatc,tint]=MAT[m],pt=E.pat(tex);if(pt){pt.setTransform(new DOMMatrix().translateSelf(x,y).scaleSelf(R*s*.9/128));g.fillStyle=pt}else g.fillStyle=flatc;g.fill();if(pt&&tint){g.fillStyle=tint;g.fill()}
    const gr=g.createRadialGradient(x-rr*.4,y-rr*.45,rr*.05,x,y,rr*1.15);gr.addColorStop(0,'rgba(225,245,150,.34)');gr.addColorStop(.45,`rgba(20,50,20,${.08+dim})`);gr.addColorStop(1,`rgba(2,14,10,${.62+dim})`);g.fillStyle=gr;g.fill();
    g.strokeStyle='rgba(8,22,14,.6)';g.lineWidth=Math.max(.7,R*.025);g.stroke();
    for(let i=0;i<9;i++){const t=rand()*TAU,k=Math.sqrt(rand())*rr*.8,px=x+Math.cos(t)*k,py=y+Math.sin(t)*k*.85,lit=py<y&&px<x+rr*.3;g.beginPath();g.ellipse(px,py,rr*.13,rr*.07,rand()*3,0,TAU);g.fillStyle=lit?'rgba(205,235,120,.55)':'rgba(6,26,14,.4)';g.fill()}};
  // one flat face with its own outward normal (a wall, a roof slope, a gable): painted only when it can be seen
  const facing=n=>{const v=norm(n),[rx,ry]=rot(v[0],v[1],th);return rx*view[0]+ry*view[1]+v[2]*view[2]};
  const face=(pts,m,n,o={})=>{if(facing(n)<=.02)return;const v=norm(n),[rx,ry]=rot(v[0],v[1],th),flatTop=Math.hypot(v[0],v[1])<.02,t=flatTop?[1,0,0]:norm([-v[1],v[0],0]);let b=cross(v,t);if(b[2]>0)b=b.map(q=>-q);
    fill(pts.map(P),m,SV(t),SV(b),P(pts[0]),rx*LIGHT[0]+ry*LIGHT[1]+v[2]*LIGHT[2]-.5,o.line)};
  const litLine=(p,n,col,w)=>{if(facing(n)>.02)line(p[0],p[1],col,w)};
  return {face,facing,litLine,P,SV,solid,ring,bridge,frustum,box,rock,spike,line,limb,dot,flat,glow,shadow,patch,leaves};
}
const WET=new Set(['marsh','swamp','fen']),GRASSY=new Set(['plains','meadow','forest','deepwood','highland','wheat','camp','marsh','fen','swamp']),
  LEAFY={deepwood:['leafdk','leafdk'],swamp:['leafdk','leaf'],highland:['leafdk','leaf'],wheat:['leaf','leaf'],camp:['leaf','leaf']};
MAT.leaf=['grass','#3f7d45','rgba(20,90,40,.3)',1];MAT.leafdk=['grass_dark','#2a5a34','rgba(10,60,40,.28)',1];

const ART={
'{'(K,E,r){const f=E.flip||1,X=v=>v*f;K.shadow(1.35,.34,.05,.05); // a grain wagon under a Syndicate seal (no team drawn for now)
  const wheel=(x,y)=>{const Z=.34,at=a=>[X(x)+Math.cos(a)*.33,y,Z+Math.sin(a)*.33];for(let i=0;i<10;i++){const a=i*TAU/10;K.line(at(a),at(a+TAU/10),'#2a1a0c',.09);if(i%2===0)K.line([X(x),y,Z],at(a),'#6b4520',.05)}K.dot([X(x),y,Z],.07,'#caa468')};
  wheel(-1.12,-.46);wheel(-.2,-.46);
  K.box(X(-.66),0,.4,.5,.68,.4,0,'planks');for(const y of [-.4,.4])K.box(X(-.66),y,.5,.82,.68,.035,0,'planks',{top:'planks2'});K.box(X(-1.34),0,.5,.82,.035,.4,0,'planks2');
  for(const [x,y,z,rr] of [[-1.05,-.14,.5,.27],[-.62,.1,.5,.3],[-.2,-.1,.5,.26],[-.84,.05,.84,.25],[-.45,-.08,.82,.23]])K.rock(X(x),y,z,rr,rr*1.2,'sack',r,{line:'rgba(70,46,14,.55)'});
  K.dot([X(-.7),.46,.66],.15,'#d8ac3c');K.dot([X(-.7),.47,.66],.09,'#1f3f6e');K.line([X(-.7),.48,.59],[X(-.7),.48,.73],'#e8c34a',.03);
  K.box(X(.07),0,.5,.8,.12,.36,0,'planks',{top:'planks2'});for(const y of [-.3,.3])K.line([X(.1),y,.55],[X(.95),y,.78],'#4a2e16',.07);
  wheel(-1.12,.46);wheel(-.2,.46)},
'+'(K,E,r){K.shadow(.4,.3,.08,.04);K.box(0,0,0,.18,.26,.26,0,'stone');K.box(0,0,.18,1.05,.09,.09,0,'logs'); // a toll bar, raised
  const A=[-.12,0,.98],B=[.52,0,2.35];K.limb([-.34,0,.52],A,.11,.11,'grey');K.rock(-.4,0,.36,.17,.24,'stone',r);for(let i=0;i<6;i++){const p=A.map((v,j)=>v+(B[j]-v)*i/6),q=A.map((v,j)=>v+(B[j]-v)*(i+1)/6);K.line(p,q,i%2?'#e9e1c6':'#a32a22',.12)}},
'('(K,E,r){K.shadow(.3,.28,.06,.03);K.rock(0,0,0,.24,.16,'stone',r);K.limb([0,0,0],[0,0,1.7],.13,.1,'logs'); // a signpost, three boards
  for(const [z,d,w] of [[1.58,1,.72],[1.3,-1,.66],[1.02,1,.58]]){K.flat([[0,.07,z-.1],[d*w,.07,z-.1],[d*(w+.14),.07,z],[d*w,.07,z+.1],[0,.07,z+.1]],'#9a6c38','#3a2410',.035);K.line([d*.14,.09,z],[d*(w-.08),.09,z],'rgba(40,24,8,.7)',.03)}},
')'(K,E,r){K.shadow(.55,.3,.08,.04);for(const x of [-.46,.46])K.limb([x,0,0],[x,0,1.62],.13,.11,'bark'); // the notice post: a board of papers under a little roof
  K.box(0,0,.72,1.42,.46,.05,0,'planks');for(const [x,z,w,h] of [[-.22,1.1,.16,.24],[.2,1.18,.18,.17],[.14,.88,.14,.12]]){K.flat([[x-w,.07,z-h],[x+w,.07,z-h],[x+w,.07,z+h],[x-w,.07,z+h]],'#e9dfc0','#8a7650',.02);for(let i=0;i<3;i++)K.line([x-w+.04,.08,z+h-.08-i*.08],[x+w-.04,.08,z+h-.08-i*.08],'rgba(60,40,16,.6)',.016)}
  K.dot([-.22,.09,.92],.055,'#8e1f28');K.box(0,0,1.58,1.68,.62,.18,0,'planks',{top:'planks2'})},
'<'(K,E,r){K.shadow(.35,.3,.1,.04);K.limb([0,0,0],[.06,0,2.3],.1,.07,'bark');K.limb([-.05,0,2.18],[.78,0,2.06],.07,.05,'logs'); // a torn banner on a leaning pole
  K.flat([[.08,0,2.14],[.74,0,2.05],[.68,0,1.5],[.78,0,1.12],[.55,0,1.36],[.48,0,.98],[.36,0,1.42],[.22,0,1.18],[.1,0,1.4]],'#4b4a52','#17161c',.04);K.line([.16,.02,1.96],[.6,.02,1.52],'#b9ad92',.06);K.line([.6,.02,1.96],[.16,.02,1.52],'#b9ad92',.06)},
'|'(K,E,r){K.patch(0,0,.98,'soil',r,.8);for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){const x=i*.25+(r()-.5)*.1,y=j*.22;if(x*x+y*y>.72)continue;const h=.34+r()*.14,l=(r()-.5)*.12;K.line([x,y,0],[x+l,y,h],'#b8902f',.035);K.dot([x+l,y,h+.04],.055,r()<.5?'#f0d070':'#d9ae48')}}, // standing wheat
'"'(K,E,r){const lf=LEAFY[E.theme]||['leaf','leafdk'];K.patch(0,0,.6,'soil',r,.25);for(let i=0;i<3;i++){const a=r()*TAU,k=r()*.4;K.leaves([Math.cos(a)*k,Math.sin(a)*k,.14],.2+r()*.1,lf[i%2],r,0)} // low bushes and wildflowers
  for(let i=0;i<16;i++){const a=r()*TAU,k=Math.sqrt(r())*.75,x=Math.cos(a)*k,y=Math.sin(a)*k,h=.1+r()*.22;K.line([x,y,0],[x,y,h],'#4f7a34',.02);K.dot([x,y,h],.042,['#f4ead0','#e8c34a','#c9566a','#8fa4e8'][r()*4|0])}},
E(K,E,r){const x0=E.jl?-.87:-.72,x1=E.jr?.87:.72,t=E.theme,cx=(x0+x1)/2,hw=(x1-x0)/2; // a table; neighbours in the row join into one long board
  K.shadow(.8,.3,.05,.04);for(const [x,on] of [[x0+.1,!E.jl],[x1-.1,!E.jr]])if(on)for(const y of [-.26,.26])K.limb([x,y,0],[x,y,.55],.12,.12,'logs');
  K.box(cx,0,.55,.66,hw,.38,0,'planks',{top:'planks2',line:0});
  const quad=(a,b,c,d,col,st)=>K.flat([[a,c,.665],[b,c,.665],[b,d,.665],[a,d,.665]],col,st,.02);
  const candle=(x,y)=>{K.frustum(x,y,.66,.72,.1,.07,7,'gold');K.line([x,y,.72],[x,y,.98],'#f1e9cf',.07);K.glow([x,y,1.08],.42,'255,185,90',.6);K.dot([x,y,1.07],.055,'#ffd36a')};
  const plate=(x,y)=>{K.flat(K.ring(x,y,.67,.13,10),'#cfc8b4','#6d6656',.02);K.flat(K.ring(x,y,.675,.07,8),'#8a5a2c')};
  if(t==='hall'||t==='greenroom'){quad(x0,x1,-.13,.13,t==='hall'?'#8e1f28':'#1d5a3c');for(const y of [-.13,.13])K.line([x0,y,.67],[x1,y,.67],'#e0b04a',.035);
    for(const x of [-.45,.35]){plate(x,-.25);plate(x,.25)}for(const [x,y] of [[-.1,-.2],[.62,.18]]){K.frustum(x,y,.66,.84,.03,.07,7,'gold')}candle(0,0);K.rock(.5,-.05,.66,.09,.1,'sack',r)}
  else if(t==='library'||t==='circle'||t==='counting'){for(let i=0;i<3;i++){const x=x0+.2+r()*(hw*2-.4),y=(r()-.5)*.4;quad(x-.16,x+.16,y-.12,y+.12,'#e6dcc0','#8a7c58');for(const d of [-.05,.02])K.line([x-.1,y+d,.67],[x+.1,y+d,.67],'rgba(60,44,20,.55)',.015)}
    K.box(x0+.24,-.16,.66,.76,.14,.1,.3,'red');K.box(x0+.24,-.16,.76,.84,.12,.09,-.2,'planks');candle(x1-.22,-.14)}
  else if(t==='undercroft'){quad(-.46,.42,-.27,.27,'#c9b48a','#5a4624');K.line([-.3,-.1,.675],[.1,.06,.675],'#7a2418',.025);K.line([.1,.06,.675],[.28,-.12,.675],'#7a2418',.025);K.dot([.28,-.12,.68],.05,'#7a2418');K.line([-.2,.2,.68],[.12,.18,.68],'#9aa0aa',.05);candle(.55,-.16)}
  else if(t==='chapel'){if(!E.jl){K.frustum(x0+.4,0,.66,.98,.2,.27,10,'iron',{top:'soil'});K.glow([x0+.4,0,1.15],.4,'235,235,225',.3)}else{for(const x of [-.5,-.1,.3])plate(x,(r()-.5)*.3);candle(.62,-.1)}K.rock(.2,.2,.66,.1,.09,'sack',r)}
  else{plate(-.3,.12);plate(.3,-.12);K.rock(0,.08,.66,.12,.12,'sack',r);K.frustum(.45,.18,.66,.94,.1,.06,8,'sack');candle(-.45,-.14)}},
O(K,E,r){K.shadow(.55,.3,.08,.04);K.box(0,0,0,.1,.32,.28,0,'planks');K.limb([0,0,.1],[0,0,.86],.16,.14,'logs'); // a lectern with an open book
  const A=[[-.42,-.2,1.14],[.42,-.2,1.14],[.42,.24,.88],[-.42,.24,.88]];K.flat(A,'#5a3a1c','#241407',.04);
  for(const [a,b] of [[-.36,-.01],[.01,.36]])K.flat([[a,-.17,1.15],[b,-.17,1.15],[b,.19,.93],[a,.19,.93]],'#efe6cc','#9a8a62',.02);
  for(let i=1;i<5;i++){const y=-.17+i*.072,z=1.155-i*.044;for(const [a,b] of [[-.31,-.06],[.06,.31]])K.line([a,y,z],[b,y,z],'rgba(60,44,20,.6)',.014)}
  K.line([.46,-.18,.9],[.46,-.18,1.32],'#f1e9cf',.07);K.glow([.46,-.18,1.42],.4,'255,185,90',.55);K.dot([.46,-.18,1.4],.05,'#ffd36a')},
P(K,E,r){K.shadow(.45,.3,.07,.04);for(const [x,y] of [[-.27,-.24],[.27,-.24],[-.27,.24],[.27,.24]])K.limb([x,y,0],[x,y,.45],.09,.09,'logs'); // a high-backed chair
  K.box(0,0,.45,.55,.33,.3,0,'planks',{top:'planks2'});K.box(0,.02,.55,.62,.28,.25,0,'red');K.box(0,-.27,.55,1.42,.31,.05,0,'planks');K.box(0,-.22,.78,1.24,.2,.02,0,'red');for(const x of [-.28,.28])K.dot([x,-.27,1.5],.075,'#d8ac3c')},
V(K,E,r){K.shadow(.85,.34,.1,.06);const barrel=(cx,cy,z,k)=>{K.frustum(cx,cy,z,z+.36*k,.25*k,.33*k,11,'logs',{top:'planks2'});K.frustum(cx,cy,z+.36*k,z+.72*k,.33*k,.25*k,11,'logs',{top:'planks2'});for(const [dz,rr] of [[.12,.295],[.58,.295]])K.frustum(cx,cy,z+dz*k,z+(dz+.06)*k,rr*k,(rr+.004)*k,11,'iron',{open:1})}; // casks, one stacked
  barrel(-.34,-.18,0,1);barrel(.34,-.2,0,1);barrel(0,-.2,.72,.85);barrel(.1,.36,0,.72)},
'!'(K,E,r){K.shadow(.8,.2,0,0);K.glow([0,0,.7],1.5,'255,130,40',.55); // a blaze: timbers alight and smoke going up
  K.limb([-.5,-.1,.05],[.4,.2,.35],.14,.12,'bark');K.limb([.5,-.2,.05],[-.3,.25,.28],.12,.1,'bark');
  const R=E.R*E.s,g=E.g,t=Date.now()/220+E.x*3+E.y;for(let i=0;i<4;i++){const [sx,sy]=K.P([Math.sin(i*2+t*.2)*.2+i*.08,0,1.3+i*.36]),rr=R*(.22+i*.09);g.fillStyle=`rgba(40,34,36,${.42-i*.08})`;g.beginPath();g.arc(sx,sy,rr,0,TAU);g.fill()}
  for(const [dx,dy,k] of [[-.34,0,.8],[.32,-.1,.95],[0,.1,1.3]]){const [x,y]=K.P([dx,dy,.12]),f=k*(1+Math.sin(t+dx*9)*.08);for(const [w,h,col] of [[.26,.78,'#c93a12'],[.18,.6,'#ff7f24'],[.1,.4,'#ffd15a'],[.04,.2,'#fff3c0']]){g.beginPath();g.moveTo(x-w*R,y);g.quadraticCurveTo(x-w*R*1.2,y-h*R*f*.55,x+w*R*.3,y-h*R*f);g.quadraticCurveTo(x+w*R*1.4,y-h*R*f*.4,x+w*R,y);g.closePath();g.fillStyle=col;g.fill()}}},
$(K,E,r){K=pen(Object.assign({},E,{s:E.s*1.05}));const y=-.3;K.shadow(1,.35,.05,.05); // the tithe door: an iron door in a stone arch, a lit slot where the books go in
  K.box(0,y+.12,0,.12,1,.46,0,'dstone');for(const x of [-.78,.78]){K.box(x,y,0,.2,.28,.34,0,'stone');K.box(x,y,.2,1.95,.2,.24,0,'ashlar')}
  K.box(0,y-.08,.12,1.95,.6,.08,0,'iron');for(const z of [.45,1.45])K.line([-.56,y+.02,z],[.56,y+.02,z],'#15131a',.09);K.line([0,y+.02,.14],[0,y+.02,1.93],'#0c0a10',.04);
  for(const x of [-.44,-.2,.2,.44])for(const z of [.45,1.45])K.dot([x,y+.03,z],.035,'#8d8a96');
  K.glow([0,y+.05,.98],.75,'90,235,200',.5);K.line([-.3,y+.05,.98],[.3,y+.05,.98],'#08090c',.17);K.line([-.25,y+.07,.98],[.25,y+.07,.98],'#b8ffe8',.055);
  K.box(0,y,1.95,2.24,.98,.28,0,'pale');K.box(0,y,2.24,2.46,.56,.22,0,'stone');K.dot([0,y+.24,2.34],.09,'#5fd3b0')},
'&'(K,E,r){K.shadow(.95,.35,.05,.05);const y=-.34; // a hearth: stone jambs, a deep fire, a mantel and the breast above it
  K.box(0,y,0,.14,.92,.5,0,'stone');K.box(0,y-.22,.14,1.2,.58,.14,0,'dstone');for(const x of [-.68,.68])K.box(x,y,.14,1.2,.18,.34,0,'ashlar');
  K.box(0,y,1.2,1.44,.94,.4,0,'pale');K.box(0,y-.1,1.44,2.6,.62,.26,0,'ashlar');
  K.line([-.4,y+.06,.22],[.4,y+.12,.22],'#3a2210',.13);K.line([-.3,y+.16,.2],[.34,y,.3],'#2a1608',.12);K.glow([0,y+.1,.5],1.25,'255,140,50',.55);
  const [px,py]=K.P([0,y+.1,.24]),R=E.R*E.s,g=E.g;for(const [w,h,col,o] of [[.4,.85,'#d8461c',0],[.26,.68,'#ff8a2a',-.12],[.2,.6,'#ff8a2a',.2],[.14,.46,'#ffd15a',0],[.06,.24,'#fff3c0',0]]){const cx=px+o*R;g.beginPath();g.moveTo(cx-w*R,py);g.quadraticCurveTo(cx-w*R,py-h*R*.5,cx+w*R*.2,py-h*R);g.quadraticCurveTo(cx+w*R*1.3,py-h*R*.4,cx+w*R,py);g.closePath();g.fillStyle=col;g.fill()}
  for(const x of [-.6,.55]){K.line([x,y,1.44],[x,y,1.72],'#f1e9cf',.07);K.glow([x,y,1.82],.34,'255,185,90',.6);K.dot([x,y,1.81],.05,'#ffd36a')}K.frustum(.1,y+.05,1.44,1.66,.08,.13,8,'gold')},
Y(K,E,r){K.shadow(.8,.3,.12,.05);K.box(0,0,0,.16,.8,.34,0,'stone'); // a gallows: two posts, a braced beam and an empty rope
  for(const x of [-.62,.62])K.limb([x,0,.14],[x,0,2.15],.15,.13,'bark');K.limb([-.82,0,2.12],[.82,0,2.12],.16,.16,'logs');
  for(const [x,d] of [[-.62,.4],[.62,-.4]])K.limb([x,0,1.66],[x+d,0,2.08],.08,.08,'logs');K.line([0,.02,2.08],[0,.02,1.38],'#c8ad72',.045);
  for(let i=0;i<8;i++){const a=i*Math.PI/4,b=a+Math.PI/4;K.line([Math.sin(a)*.13,.02,1.24+Math.cos(a)*.15],[Math.sin(b)*.13,.02,1.24+Math.cos(b)*.15],'#c8ad72',.045)}},
Q(K,E,r){K.shadow(.8,.32,.1,.06);const log=(y,z)=>{K.limb([-.68,y,z],[.68,y,z],.3,.3,'bark');K.dot([.69,y,z],.13,'#caa468');K.dot([.69,y,z],.05,'#8a6232')}; // a stack of felled logs, end grain showing
  log(-.28,.17);log(.28,.17);log(0,.46);log(.02+r()*.06,.74)},
U(K,E,r){K.shadow(.55,.3,.08,.04);K.patch(0,0,.62,'soil',r,.45);for(let i=0;i<5;i++){const a=i*1.25+r();K.limb([0,0,.2],[Math.cos(a)*.62,Math.sin(a)*.62,0],.2,.04,'bark')}
  K.frustum(0,0,0,.42,.34,.28,9,'bark',{top:'planks2'});K.line([.05,0,.43],[.3,.14,.82],'#5a3a1c',.06);K.flat([[0,-.02,.42],[.16,.02,.44],[.14,.04,.62],[.02,0,.58]],'#aeb6bc')},
D(K,E,r){K.shadow(.8,.32,.08,.05);K.patch(0,0,.8,'snow',r,.5); // a freight sledge, one load slipping off
  for(const y of [-.34,.34]){K.limb([-.75,y,.07],[.55,y,.07],.09,.09,'grey');K.limb([.55,y,.07],[.82,y,.38],.09,.06,'grey')}
  K.box(-.08,0,.16,.28,.6,.38,0,'planks');K.box(-.3,0,.28,.66,.24,.28,.1,'planks',{top:'planks2'});K.box(.25,-.04,.28,.52,.2,.24,-.15,'sack');K.line([-.55,.36,.28],[.5,.36,.28],'#3a2410',.04)},
A(K,E,r){K.shadow(.85,.36,.14,.07);K.spike(0,0,0,.46,1.9+r()*.5,'rock',5,[(r()-.5)*.3,0],r); // a crag: a crown of grey stone teeth
  for(const [x,y,h,w] of [[-.46,.16,1.05,.3],[.48,-.1,1.35,.28],[.14,.46,.6,.26]])K.spike(x,y,0,w,h+r()*.2,'rock',5,[x*.35,y*.35],r);K.rock(-.3,-.36,0,.24,.24,'stone',r)},
X(K,E,r){K.shadow(.8,.34,.12,.06);K.patch(0,0,.7,'soil',r,.6); // a pit headframe: leaning timbers, a wheel and a chain
  for(const [x,y] of [[-.55,-.3],[.55,-.3],[-.55,.3],[.55,.3]])K.limb([x,y,0],[x*.35,y*.5,2.1],.14,.11,'bark');K.limb([-.42,0,2.1],[.42,0,2.1],.14,.14,'logs');
  for(let i=0;i<10;i++){const a=i*Math.PI/5,b=a+Math.PI/5;K.line([Math.cos(a)*.3,.2,2.02+Math.sin(a)*.3],[Math.cos(b)*.3,.2,2.02+Math.sin(b)*.3],'#2a2830',.08);if(i%2===0)K.line([0,.2,2.02],[Math.cos(a)*.3,.2,2.02+Math.sin(a)*.3],'#4a4652',.04)}
  K.line([.3,.22,2.02],[.3,.22,.55],'#55505c',.05);K.frustum(.3,.22,.2,.55,.15,.2,8,'iron',{top:'soil'})},
B(K,E,r){ART.F(K,{y:8},r)},
F(K,E,r){const side=E.y!==8,at=(t,z)=>side?[(t*.5),t,z]:[t,0,z];K.shadow(.7,.2,.05,.03); // a hurdle fence: along the row on the pen's top, down the slant on its side
  for(const t of [-.78,0,.78])K.limb(at(t,0),at(t,.72),.13,.11,'logs');for(const z of [.3,.58])K.limb(at(-.84,z),at(.84,z+(r()-.5)*.06),.09,.09,'planks')},
T(K,E,r){const lf=LEAFY[E.theme]||['leaf','leafdk'];K.shadow(1.05,.45,.2,.08);K.patch(0,0,.95,'soil',r,.5); // kept under about 2.6 high: taller art is cut off
  for(let i=0;i<6;i++){const a=i*TAU/6+r()*.5;K.limb([0,0,.4],[Math.cos(a)*.9,Math.sin(a)*.9,0],.36,.05,'bark')}
  K.frustum(0,0,0,.95,.5,.3,9,'bark');K.limb([0,0,.7],[-.55,0,1.4],.26,.12,'bark');K.limb([0,0,.75],[.6,0,1.45],.26,.12,'bark');
  for(const [x,y,z,rr] of [[0,-.4,1.95,.68],[-.72,0,1.55,.64],[.76,0,1.6,.64],[0,.3,1.65,.86]])K.leaves([x,y,z],rr,lf[rr>.66?0:1],r,.08)},
R(K,E,r){K=pen(Object.assign({},E,{s:E.s*1.3}));K.shadow(.8,.3,.08,.04);const arch=(ax,ay,bx,by,h,w)=>{let p=[ax,ay,0];for(let i=1;i<=8;i++){const t=i/8,q=[ax+(bx-ax)*t,ay+(by-ay)*t,Math.sin(t*Math.PI)*h];K.limb(p,q,w,w*.9,'bark');p=q}};
  arch(-.8,-.2,.75,.25,1.05,.26);arch(-.3,.65,.45,-.6,.6,.18);K.leaves([.05,0,1.1],.17,'moss',r,0)},
M(K,E,r){K.shadow(.6,.25,.08,.04);for(const [x,y,h,w] of [[-.18,-.1,.95,.42],[.34,.14,.6,.3],[-.3,.36,.36,.2]]){K.frustum(x,y,0,h,w*.28,w*.2,8,'bone');K.frustum(x,y,h,h+w*.22,w,w*.78,10,'red');K.frustum(x,y,h+w*.22,h+w*.55,w*.78,.06,10,'red');
    for(let i=0;i<5;i++){const a=i*1.3+r();K.dot([x+Math.cos(a)*w*.55,y+Math.sin(a)*w*.55,h+w*.34],.035,'#f4ead0')}}K.glow([0,0,.7],.7,'255,120,90',.16)},
S(K,E,r){K.shadow(.5,.32,.14,.06);const lean=(r()-.5)*.18,A=K.ring(0,0,0,.34,6,.4),B=K.ring(lean,0,1.55+r()*.35,.19,6,.4).map((p,i)=>[p[0],p[1],p[2]+(i%3)*.12]);
  K.solid(K.bridge(A,B).concat([B]),'rock',{top:'moss',topAt:.7});for(const [z,x] of [[.62,0],[.92,.07],[1.18,-.06]]){K.dot([lean*z+x,.3,z],.05,'#9ff0ff');K.glow([lean*z+x,.31,z],.22,'110,225,255',.55)}},
H(K,E,r){K.shadow(.75,.3,.1,.05);K.frustum(0,0,0,.55,.52,.62,11,'sack');K.frustum(0,0,.55,1.2,.66,.1,11,'sack');K.line([0,0,1.1],[0,0,1.5],'#5a4220',.06);for(let i=0;i<8;i++){const a=r()*TAU;K.line([Math.cos(a)*.5,Math.sin(a)*.5,.05],[Math.cos(a)*.86,Math.sin(a)*.86,0],'#c9a95a',.03)}},
G(K,E,r){K.shadow(.6,.3,.1,.05);K.glow([0,0,.9],1.1,'120,255,205',.3);K.spike(0,0,0,.34,2.3+r()*.4,'crystal',6,[(r()-.5)*.2,0],r);
  for(const [x,y,h] of [[-.42,.12,1.15],[.44,-.08,1.4],[.12,.46,.7]])K.spike(x,y,0,.19,h,'ice',5,[x*.5,y*.5],r);K.dot([0,.1,1.5],.05,'#eafff6')},
L(K,E,r){K.shadow(.3,.25,.08,.04);K.frustum(0,0,0,.1,.24,.2,7,'stone');K.frustum(0,0,.1,1.2,.07,.06,6,'dstone');K.box(0,0,1.2,1.5,.16,.16,0,'iron');K.dot([0,.17,1.34],.08,'#bdf7e0');K.glow([0,0,1.34],.7,'150,255,215',.5);K.frustum(0,0,1.5,1.68,.26,.03,6,'dstone')},
N(K,E,r){K.shadow(.8,.32,.1,.05);for(const x of [-.62,.62]){K.box(x,0,0,.14,.22,.24,0,'stone');K.box(x,0,.14,1.55,.15,.17,0,'pale')}
  for(const [x,z,w] of [[-.5,1.55,.24],[-.24,1.8,.22],[.06,1.9,.2]])K.box(x,0,z,z+.24,w,.18,0,'pale');K.box(.62,0,1.55,1.74,.17,.19,0,'stone');K.rock(.2,.3,0,.18,.2,'pale',r)},
I(K,E,r){K.shadow(.85,.42,.2,.08);for(const [x,y] of [[-.42,-.42],[.42,-.42],[.42,.42],[-.42,.42]])K.limb([x,y,0],[x*.55,y*.55,1.7],.17,.13,'bark');
  K.box(0,0,.8,.9,.38,.38,0,'planks');K.box(0,0,1.65,1.8,.46,.46,0,'planks');K.frustum(0,0,1.8,2.15,.3,.5,10,'iron',{top:'soil'});K.glow([0,0,2.6],1.5,'255,150,50',.4);
  const [x,y]=K.P([0,0,2.1]),R=E.R*E.s,g=E.g;for(const [w,h,col] of [[.4,1.05,'#d8461c'],[.28,.82,'#ff8a2a'],[.16,.54,'#ffd15a'],[.07,.28,'#fff3c0']]){g.beginPath();g.moveTo(x-w*R,y);g.quadraticCurveTo(x-w*R,y-h*R*.5,x+w*R*.2,y-h*R);g.quadraticCurveTo(x+w*R*1.4,y-h*R*.4,x+w*R,y);g.closePath();g.fillStyle=col;g.fill()}},
C(K,E,r){K.shadow(.7,.34,.12,.06);let z=0;for(const rr of [.55,.43,.33,.25,.17]){K.rock((r()-.5)*.1,(r()-.5)*.1,z,rr,rr*.62,'rock',r);z+=rr*.5}K.line([0,0,z],[0,0,z+.6],'#4a2e16',.05);K.flat([[0,0,z+.6],[.4,0,z+.48],[0,0,z+.36]],'#a8362c')},
J(K,E,r){K=pen(Object.assign({},E,{s:E.s*1.3}));K.shadow(.9,.4,.2,.08);for(let i=0;i<5;i++){const a=i*TAU/5;K.rock(Math.cos(a)*.55,Math.sin(a)*.55,0,.26,.3,'rock',r)}
  let p=[0,0,0],w=.9;for(let i=1;i<=7;i++){const t=i/7,q=[t*t*.85,0,t*1.95];K.limb(p,q,w,w*.76,'bone');p=q;w*=.76}K.line([0,.35,.4],[.22,.2,1.7],'rgba(90,70,40,.6)',.04)},
W(K,E,r){K=pen(Object.assign({},E,{s:E.s*1.35}));K.shadow(.9,.25,.05,.03);K.limb([-.8,0,.12],[.8,0,.12],.2,.16,'bone');for(const x of [-.55,-.05,.45])for(const sd of [-1,1]){let p=[x,0,.15];for(let i=1;i<=6;i++){const t=i/6,q=[x+t*.12,sd*Math.sin(t*2.2)*.62,.15+t*1.35-x*.2*t];K.limb(p,q,.15*(1-t*.55),.15*(1-(t+.15)*.55),'bone');p=q}}},
K(K,E,r){K.shadow(.85,.6,.05,.04);K.box(0,0,0,.42,.38,.38,0,'stone');K.box(0,0,.42,.72,.28,.28,0,'stone');K.box(0,0,.72,.96,.16,.16,0,'stone');K.box(0,0,.96,1.3,.07,.07,0,'iron');
  K.box(0,.39,0,.24,.13,.02,0,'iron');K.glow([0,.44,.12],.3,'255,150,60',.75);K.glow([0,0,1.4],.28,'225,225,215',.35)},
q(K,E,r){const R=.86,Z=.9,n=10,at=(a,y,k=1)=>[Math.cos(a)*R*k,y,Z+Math.sin(a)*R*k];K.shadow(.85,.3,.05,.04);K.box(0,.34,0,Z+.1,.1,.08,0,'planks');
  for(const y of [-.16,.16])for(let i=0;i<n;i++){const a=i*TAU/n;K.line(at(a,y),at(a+TAU/n,y),'#4a2e16',.11);K.line([0,y,Z],at(a,y),'#6b4520',.07)}
  for(let i=0;i<n;i++){const a=i*TAU/n;K.line(at(a,-.2,1.1),at(a,.2,1.1),'#8a5a2c',.14)}K.box(0,0,Z-.08,Z+.08,.09,.36,0,'iron')},
m(K,E,r){K.shadow(.8,.3,.08,.05);for(const x of [-.66,.66])K.box(x,0,0,.5,.08,.27,0,'planks');K.box(0,.06,.24,.34,.7,.19,0,'planks',{top:'planks2'});K.box(0,-.2,.34,.84,.74,.06,0,'planks')},
s(K,E,r){K.shadow(.35,.22,.08,.04);K.frustum(0,0,0,.08,.3,.22,8,'iron');K.frustum(0,0,.08,1.15,.06,.05,6,'gold');K.box(0,0,1.15,1.22,.4,.05,0,'gold');
  for(const [x,z] of [[-.36,1.22],[0,1.36],[.36,1.22]]){K.frustum(x,0,1.18,z+.22,.055,.05,6,'bone');K.glow([x,0,z+.34],.3,'255,190,90',.55);K.dot([x,0,z+.31],.055,'#ffd36a')}},
z(K,E,r){K.shadow(.55,.32,.14,.06);K.box(0,0,0,.22,.4,.4,0,'stone');K.frustum(0,0,.22,2.1,.27,.23,10,'pale');K.frustum(0,0,2.1,2.28,.25,.38,10,'stone');K.box(0,0,2.28,2.45,.4,.4,0,'stone')},
t(K,E,r){const snow=E.theme==='snow',lf=LEAFY[E.theme]||['leaf','leafdk'],pine=snow||E.theme==='highland'||r()<(E.theme==='deepwood'?.55:.3),big=.9+r()*.22;
  K.shadow(.62,.38,.16,.06);
  if(!snow){K.patch(0,0,.7,'soil',r,.5)}
  for(let i=0;i<4;i++){const a=i*TAU/4+r();K.limb([0,0,.16],[Math.cos(a)*.36,Math.sin(a)*.36,0],.14,.03,'bark')}
  if(pine){K.frustum(0,0,0,.6*big,.14,.1,7,'bark');
    for(let i=0;i<4;i++){const z=(.38+i*.34)*big,rr=(.62-i*.12)*big,A=K.ring(0,0,z,rr,14,i*.9).map((p,j)=>j%2?[p[0]*.72,p[1]*.72,z+.06]:p),tip=[0,0,z+.62*big];
      K.solid(A.map((p,j)=>[p,A[(j+1)%14],tip]),lf[1],{line:'rgba(6,20,14,.35)'});
      if(snow){const B=K.ring(0,0,z+.3*big,rr*.55,9,i),t2=[0,0,z+.63*big];K.solid(B.map((p,j)=>[p,B[(j+1)%9],t2]),'snow',{line:0})}}}
  else{const lean=(r()-.5)*.2;K.frustum(0,0,0,.35,.17,.11,7,'bark');K.limb([0,0,.3],[lean,0,1.05*big],.22,.12,'bark');K.limb([lean/2,0,.6],[lean-.3,.05,1*big],.1,.05,'bark');K.limb([lean/2,0,.7],[lean+.32,-.05,1.1*big],.1,.05,'bark');
    K.leaves([lean-.05,-.22,1.5*big],.4*big,lf[1],r,.1);K.leaves([lean-.32,0,1.12*big],.37*big,lf[0],r,.04);K.leaves([lean+.34,0,1.2*big],.36*big,lf[0],r,.06);K.leaves([lean,.14,1.34*big],.48*big,lf[0],r)}},
d(K,E,r){K.shadow(.4,.3,.12,.05);K.patch(0,0,.5,'soil',r,.45);const lean=(r()-.5)*.3,m=E.theme==='ash'||E.theme==='volcanic'?'bark':'grey';
  for(let i=0;i<4;i++){const a=i*TAU/4+r();K.limb([0,0,.18],[Math.cos(a)*.4,Math.sin(a)*.4,0],.13,.02,m)}
  K.frustum(0,0,0,.3,.18,.12,7,m);K.limb([0,0,.25],[lean,0,1.05],.24,.13,m);K.limb([lean,0,1.0],[lean*1.7,0,1.55],.13,.03,m);
  for(const [h,dx,up,len] of [[.62,-1,.34,.46],[.85,1,.4,.5],[1.05,-1,.38,.3]]){const a=lean*h,tip=[a+dx*len,(r()-.5)*.3,h+up];K.limb([a,0,h],tip,.11,.025,m);K.limb([a+dx*len*.55,tip[1]*.55,h+up*.55],[a+dx*len*.5,tip[1],h+up+.2],.05,.015,m)}
  K.dot([lean*.4,.12,.5],.05,'#140e0a')},
b(K,E,r){const snow=E.theme==='snow',mossy=GRASSY.has(E.theme)&&r()<.7,m=['crypt','cave','obsidian','volcanic'].includes(E.theme)?'dstone':'rock',o=snow?{top:'snow',topAt:.55}:mossy?{top:'moss',topAt:.8}:{};
  K.shadow(.66,.38,.12,.06);const big=.85+r()*.3,a=r()*TAU;
  K.rock(Math.cos(a)*.14,Math.sin(a)*.14,0,.46*big,.8*big,m,r,o);K.rock(-Math.cos(a)*.34,-Math.sin(a)*.34,0,.27,.44,m,r,o);K.rock(Math.cos(a+1.9)*.45,Math.sin(a+1.9)*.45,0,.17,.2,m,r,o);
  for(let i=0;i<4;i++){const t=r()*TAU;K.rock(Math.cos(t)*.66,Math.sin(t)*.66,0,.07,.07,m,r,{line:0})}},
p(K,E,r){const m=['crypt','cave','obsidian','volcanic','ash'].includes(E.theme)?'stone':'pale';K.shadow(.6,.34,.14,.06);
  K.box(0,0,0,.13,.46,.46,.52,m);K.box(0,0,.13,.23,.37,.37,.52,m);
  const top=.95+r()*.55,A=K.ring(0,0,.23,.27,10),B=K.ring(0,0,top,.235,10).map((p,i)=>[p[0],p[1],top+(r()-.5)*.34+(i<5?.1:-.1)]);K.solid(K.bridge(A,B).concat([B]),m,{line:'rgba(40,34,24,.35)'});
  K.frustum(0,0,.23,.33,.32,.29,10,m);
  const a=r()*TAU,x=Math.cos(a)*.6,y=Math.sin(a)*.6;K.frustum(x,y,0,.2,.2,.19,9,m,{a:1});K.rock(-x*.9,-y*.9,0,.14,.14,m,r);K.rock(x*.4-y*.6,y*.4+x*.6,0,.08,.09,m,r)},
c(K,E,r){K.shadow(.68,.34,.1,.06);K.patch(0,0,.76,'dirt',r,.55);
  const crate=(cx,cy,z,h,a)=>{const at=K.box(cx,cy,z,z+h*1.05,h/2,h/2,a,'planks',{top:'planks2'}),q=h/2,w=.045,col='#3a2410';
    for(const zz of [z+.02,z+h*1.03])for(const [u0,v0,u1,v1] of [[-q,-q,q,-q],[q,-q,q,q],[q,q,-q,q],[-q,q,-q,-q]]){const A=at(u0,v0,zz),B=at(u1,v1,zz),mx=(A[0]+B[0])/2-cx,my=(A[1]+B[1])/2-cy,[,fy]=E.rot(mx,my,E.th);if(fy>-.02||zz>z+h*.5)K.line(A,B,col,w)}};
  const barrel=(cx,cy)=>{K.frustum(cx,cy,0,.27,.17,.22,10,'logs',{top:'planks2'});K.frustum(cx,cy,.27,.55,.22,.17,10,'logs',{top:'planks2'});for(const [z,rr] of [[.09,.2],[.45,.2]])K.frustum(cx,cy,z,z+.05,rr,rr+.002,10,'iron',{open:1})};
  const v=Math.floor(r()*3),a=r()*.9;
  if(v===0){crate(-.2,-.16,0,.52,a);crate(-.2,-.16,.55,.34,a+.5);barrel(.36,.06);crate(-.08,.42,0,.3,a+1)}
  else if(v===1){barrel(-.3,-.2);barrel(.2,-.3);crate(.1,.24,0,.46,a)}
  else{ // a handcart
    const at=K.box(0,-.04,.24,.36,.46,.27,a,'planks2');for(const sd of [-1,1]){K.box(...at(0,sd*.27,0).slice(0,2),.36,.54,.46,.03,a,'planks')}
    for(const sd of [-1,1]){const c=at(0,sd*.35,.24),rim=[];for(let i=0;i<10;i++){const t=i*TAU/10;rim.push(at(Math.cos(t)*.22,sd*.35,.23+Math.sin(t)*.22))}K.flat(rim,'#5a3a1c','#241407',.07);for(let i=0;i<5;i++)K.line(rim[i],rim[i+5],'#2e1c0c',.035);K.dot(c,.05,'#15100c')}
    K.limb(at(.44,0,.3),at(.82,0,.03),.09,.07,'logs');crate(...at(-.14,0,0).slice(0,2),.36,.3,a)}
  const sx=.5,sy=.36;K.rock(sx,sy,0,.15,.3,'sack',r,{line:'rgba(60,40,10,.5)'});K.dot([sx,sy,.31],.035,'#5a4220')},
f(K,E,r){K.shadow(.46,.3);K.patch(0,0,.55,'cobble',r,.9);
  K.frustum(0,0,0,.12,.3,.26,8,'stone');K.frustum(0,0,.12,.46,.11,.09,8,'iron');for(let i=0;i<3;i++){const a=i*TAU/3+.4;K.limb([Math.cos(a)*.3,Math.sin(a)*.3,.08],[Math.cos(a)*.08,Math.sin(a)*.08,.4],.05,.05,'iron')}
  K.glow([0,0,.85],.95,'255,150,50',.34);K.frustum(0,0,.44,.66,.17,.33,10,'iron',{top:'soil'});
  const f=1+Math.sin(Date.now()/160+E.x*5+E.y)*.08,[x,y]=K.P([0,0,.66]),R=E.R*E.s,g=E.g;
  for(const [w,h,col] of [[.28,.66,'#d8461c'],[.2,.52,'#ff8a2a'],[.11,.34,'#ffd15a'],[.05,.17,'#fff3c0']]){g.beginPath();g.moveTo(x-w*R,y);g.bezierCurveTo(x-w*R*1.1,y-h*R*.5*f,x-w*R*.1,y-h*R*.55,x+w*R*.15,y-h*R*f);g.bezierCurveTo(x+w*R*.15,y-h*R*.5,x+w*R*1.25,y-h*R*.45,x+w*R,y);g.quadraticCurveTo(x,y+w*R*.35,x-w*R,y);g.fillStyle=col;g.fill()}
  K.dot([.12,0,1.4*f],.03,'#ffbe55');K.dot([-.15,0,1.2],.022,'#ff9a3a')},
g(K,E,r){const a=(r()-.5)*.7,v=Math.floor(r()*3),m=E.theme==='crypt'||E.theme==='volcanic'?'stone':'pale',c=Math.cos(a),s=Math.sin(a),at=(u,v2,z)=>[u*c-v2*s,u*s+v2*c,z];
  const mx=-s*.2,my=c*.2;{const A=K.ring(0,0,0,1,10).map(p=>at(p[0]*.24,.22+p[1]*.42,0)),B=A.map(p=>[mx+(p[0]-mx)*.55,my+(p[1]-my)*.55,.13]);K.shadow(.5,.26,mx,my);K.solid(K.bridge(A,B).concat([B]),'soil',{line:0})}
  const h=at(0,-.34,0);K.box(h[0],h[1],0,.08,.3,.14,a,m);
  if(v===2){K.box(h[0],h[1],.08,.86,.075,.065,a,m);K.box(h[0],h[1],.5,.66,.27,.065,a,m)}
  else{const W=.23,H=v?.58:.7,T=.065,out=[[-W,.08],[W,.08],[W,H],[W*.62,H+(v?.03:.17)],[0,H+(v?.06:.24)],[-W*.62,H+(v?.03:.17)],[-W,H]],lean=(r()-.5)*.1,F=out.map(([u,z])=>at(u+lean*z,-.34+T,z)),B=out.map(([u,z])=>at(u+lean*z,-.34-T,z));
    K.solid(K.bridge(F,B).concat([F,B]),m);const [,fy]=E.rot(-s,c,E.th),dp=fy>0?-.34+T+.004:-.34-T-.004,col='rgba(38,40,46,.75)';K.line(at(0,dp,H+.04),at(0,dp,H-.28),col,.045);K.line(at(-.1,dp,H-.05),at(.1,dp,H-.05),col,.045);K.line(at(-.12,dp,.3),at(.12,dp,.3),col,.025)}
  for(let i=0;i<5;i++){const x=h[0]+(r()-.5)*.6,y=h[1]+(r()-.5)*.25;K.line([x,y,0],[x+(r()-.5)*.1,y,.1+r()*.08],GRASSY.has(E.theme)?'#5f7a35':'#6a6256',.022)}},
r(K,E,r){K.shadow(.6,.2,0,0);K.patch(0,0,.72,'soil',r,.55);const B=[];for(let i=0;i<30;i++){const a=r()*TAU,k=Math.sqrt(r())*.62;B.push([Math.cos(a)*k,Math.sin(a)*k,.45+r()*.6,(r()-.5)*.34,r()])}
  B.sort((p,q)=>E.rot(p[0],p[1],E.th)[1]-E.rot(q[0],q[1],E.th)[1]);
  for(const [x,y,h,lean,k] of B){const p=K.P([x,y,0]),m=K.P([x+lean*.2,y,h*.7]),q=K.P([x+lean,y,h]),g=E.g;g.beginPath();g.moveTo(...p);g.quadraticCurveTo(...m,...q);g.strokeStyle=k<.33?'#6c8038':k<.66?'#8fa04c':'#b0ae62';g.lineWidth=Math.max(1,E.R*E.s*.05);g.lineCap='round';g.stroke();
    if(k>.78){K.line([x+lean*.8,y,h*.93],[x+lean*1.05,y,h*1.12],'#4e2f16',.09)}}},
i(K,E,r){K.shadow(.62,.26);K.patch(0,0,.72,'snow',r,.9);K.glow([0,0,.5],1,'140,210,255',.2);
  const L=[[0,-.1,.24,1.35+r()*.35]];for(let i=0;i<4;i++){const a=i*TAU/4+r();L.push([Math.cos(a)*.36,Math.sin(a)*.36,.1+r()*.06,.35+r()*.45])}
  L.sort((p,q)=>E.rot(p[0],p[1],E.th)[1]-E.rot(q[0],q[1],E.th)[1]);for(const [x,y,w,h] of L){K.spike(x,y,0,w,h,'ice',5,[x*.45,y*.45],r,{line:'rgba(40,100,140,.55)'});K.line([x*1.06,y,h*.2],[x*1.4,y*1.4,h*.9],'rgba(255,255,255,.65)',.022)}},
k(K,E,r){K.shadow(.6,.34);K.glow([0,0,.45],1.05,'80,255,170',.3);K.rock(0,0,0,.42,.18,'dstone',r);
  const L=[[0,-.08,.15,1.05]];for(let i=0;i<4;i++){const a=i*TAU/4+r()*1.2;L.push([Math.cos(a)*.27,Math.sin(a)*.27,.075+r()*.04,.4+r()*.35])}
  L.sort((p,q)=>E.rot(p[0],p[1],E.th)[1]-E.rot(q[0],q[1],E.th)[1]);
  for(const [x,y,w,h] of L){const a=r()*TAU,lx=x*.8,ly=y*.8,A=K.ring(x,y,.08,w,6,a),B=K.ring(x+lx*.6,y+ly*.6,.08+h*.7,w,6,a),tip=[x+lx,y+ly,.08+h];K.solid(K.bridge(A,B).concat(B.map((p,i)=>[p,B[(i+1)%6],tip])),'crystal',{line:'rgba(10,80,50,.7)'});K.line([x+lx*.1,y+ly*.1,.16],[x+lx*.55,y+ly*.55,.08+h*.62],'rgba(220,255,235,.8)',.025)}},
v(K,E,r){K.patch(0,0,.7,E.theme==='volcanic'||E.theme==='ash'?'soil':'dirt',r,.85);
  const L=[];for(let i=0;i<8;i++){const a=i*TAU/8+r()*.4;L.push([Math.cos(a)*.38,Math.sin(a)*.38,.13+r()*.06])}
  K.flat(K.ring(0,0,.02,.36,12),'#140c08');K.glow([0,0,.05],.45,'255,120,40',E.theme==='snow'?0:.5);
  L.sort((p,q)=>E.rot(p[0],p[1],E.th)[1]-E.rot(q[0],q[1],E.th)[1]);for(const [x,y,w] of L)K.rock(x,y,0,w,w*1.1,'dstone',r,{top:'soil'});
  const t=Date.now()/300+E.x+E.y;for(let i=0;i<4;i++)K.glow([Math.sin(i*1.7+t*.3)*.14,0,.35+i*.34],.24+i*.08,'222,226,220',.5-i*.09)},
x(K,E,r){K.shadow(.6,.3);K.patch(0,0,.68,'soil',r,.45);
  const bone=(a,b,w)=>{K.line(a,b,'#6b654f',w+.035);K.line(a,b,'#e9e3cc',w);for(const p of [a,b]){K.dot(p,w*.9,'#6b654f');K.dot(p,w*.62,'#f1ebd6')}};
  K.rock(0,0,0,.34,.22,'bone',r,{line:'rgba(80,70,45,.55)'});
  for(let i=0;i<7;i++){const a=r()*TAU,k=.15+r()*.4,x=Math.cos(a)*k,y=Math.sin(a)*k,t=a+1.4+r();bone([x-Math.cos(t)*.17,y-Math.sin(t)*.17,.04+r()*.14],[x+Math.cos(t)*.17,y+Math.sin(t)*.17,.04+r()*.2],.05)}
  for(let i=0;i<3;i++){const x=-.3+i*.12,p=K.P([x,-.2,.05]),m=K.P([x-.05,-.15,.58-i*.06]),q=K.P([x+.2,-.05,.34-i*.06]),g=E.g;g.beginPath();g.moveTo(...p);g.quadraticCurveTo(...m,...q);g.strokeStyle='#ded7bd';g.lineWidth=Math.max(1,E.R*E.s*.045);g.stroke()}
  const skull=(x,y,z,k)=>{const [sx,sy]=K.P([x,y,z]),rr=E.R*E.s*k,g=E.g,el=(dx,dy,a,b,c)=>{g.beginPath();g.ellipse(sx+dx*rr,sy+dy*rr,a*rr,b*rr,0,0,TAU);g.fillStyle=c;g.fill()};
    el(0,0,1.1,1,'#5f5940');el(0,-.04,.98,.9,'#ede7d1');el(0,.66,.62,.46,'#ddd6bc');el(-.38,.08,.27,.29,'#241d14');el(.38,.08,.27,.29,'#241d14');el(0,.45,.1,.16,'#241d14');el(-.25,-.45,.35,.2,'#fbf7e8')};
  skull(.06,.14,.36,.17);skull(-.42,.24,.12,.11)},
n(K,E,r){K.shadow(.42,.3,.14,.05);K.rock(0,0,0,.28,.2,'rock',r);for(let i=0;i<4;i++){const a=i*TAU/4+r();K.rock(Math.cos(a)*.27,Math.sin(a)*.27,0,.12,.12,'rock',r)}
  K.frustum(0,0,.05,1.9,.055,.04,6,'logs');K.limb([-.05,0,1.82],[.62,0,1.82],.06,.045,'logs');
  const w=Math.sin(E.x*2+E.y)*.04,F=[[.06,0,1.8],[.56,w,1.8],[.58,w*2,1.0],[.45,w,1.14],[.31,0,.94],[.18,-w,1.12],[.06,0,1.02]],S=F.map(K.P),pt=E.pat('awning_red');
  if(pt){const k=1.6/128,u=K.SV([1,0,0]);pt.setTransform(new DOMMatrix([u[0]*k,u[1]*k,0,E.R*E.s*k,...S[0]]))}
  poly(E.g,S,pt||'#a02a22','#3a0f0c',Math.max(1,E.R*.04));poly(E.g,S,'rgba(110,0,0,.22)');
  K.flat([[.31,w,1.65],[.43,w,1.47],[.31,w,1.29],[.19,w,1.47]],'#e8c34a','#6a4a10',.025);K.dot([0,0,1.95],.065,'#e8c34a')},
e(K,E,r){const a=[.35,-.35,1.1,-1.1][Math.floor(r()*4)],c=Math.cos(a),s=Math.sin(a),at=(u,v,z)=>[u*c-v*s,u*s+v*c,z];
  K.patch(0,0,.82,'dirt',r,.7);K.shadow(.68,.3,.12,.06);
  const L=.52,W=.46,H=.92,F=[at(-W,L,0),at(W,L,0),at(0,L,H)],B=[at(-W,-L,0),at(W,-L,0),at(0,-L,H)];
  for(const e of [-1,1])for(const sd of [-1,1]){const peg=at(sd*.6,e*.74,0);K.line(at(0,e*L,H),peg,'#7a6a48',.018);K.line(peg,[peg[0],peg[1],.1],'#4a3418',.045)}
  K.solid([[F[0],F[2],B[2],B[0]],[F[1],F[2],B[2],B[1]],F,B],'canvas',{line:'rgba(60,45,18,.6)'});
  for(const [e,G] of [[1,F],[-1,B]]){const [,fy]=E.rot(-s*e,c*e,E.th);if(fy<=.05)continue;K.flat([at(-.2,e*(L+.005),0),at(0,e*(L+.005),H*.7),at(.2,e*(L+.005),0)],'#241a0e');K.flat([at(-.2,e*(L+.01),0),at(0,e*(L+.01),H*.7),at(-.33,e*(L+.12),.04)],'rgba(214,196,150,.92)','rgba(60,45,18,.7)',.02)}
  K.line(at(0,-L,H),at(0,L,H),'#5a4426',.05);for(const e of [-1,1])K.line(at(0,e*L,H),at(0,e*L,H+.2),'#5a4426',.05)},
j(K,E,r){K.shadow(.7,.34);K.frustum(0,0,0,.14,.74,.7,6,'cobble',{a:Math.PI/6});K.frustum(0,0,.14,.24,.56,.53,6,'pale',{a:Math.PI/6});
  const side=x=>{K.box(x,.02,.24,.72,.09,.3,0,'pale');K.box(x,.3,.72,.8,.11,.07,0,'gold')};
  const back=()=>{K.box(0,-.24,.24,1.55,.34,.09,0,'dstone');K.flat([[-.22,-.14,.68],[.22,-.14,.68],[.22,-.14,1.4],[0,-.14,1.56],[-.22,-.14,1.4]],'#8a1f2a','#e8c34a',.035);for(const x of [-.34,.34]){K.box(x,-.24,1.55,1.66,.07,.1,0,'gold');K.spike(x,-.24,1.66,.07,.24,'gold',4,[0,0],r)}K.spike(0,-.24,1.55,.1,.3,'gold',4,[0,0],r)};
  const seat=()=>{K.box(0,.03,.24,.56,.26,.25,0,'pale');K.box(0,.05,.56,.64,.23,.22,0,'red')};
  const front=E.rot(0,1,E.th)[1]>=0;if(front){back();side(-.34);seat();side(.34)}else{side(.34);seat();side(-.34);back()}},
a(K,E,r){K.shadow(.7,.34);K.frustum(0,0,0,.12,.76,.72,6,'cobble',{a:Math.PI/6});
  K.box(0,0,.12,.5,.4,.24,0,'ashlar');K.box(0,0,.5,.66,.54,.33,0,'pale');
  K.box(0,0,.66,.675,.15,.332,0,'red',{line:0});for(const sd of [-1,1])if(E.rot(0,sd,E.th)[1]>.05)K.flat([[-.15,sd*.337,.66],[.15,sd*.337,.66],[.15,sd*.337,.34],[0,sd*.337,.25],[-.15,sd*.337,.34]],'#7a1822','#e8c34a',.025);
  K.glow([0,0,.95],.8,'170,120,255',.42);
  for(const x of [-.4,.4]){K.frustum(x,0,.66,.9,.05,.045,7,'bone');K.glow([x,0,1.0],.2,'255,190,80',.7);K.dot([x,0,.97],.04,'#ffd76a')}
  K.rock(0,0,.67,.13,.2,'crystal',r,{line:'rgba(60,20,90,.6)'});K.glow([0,0,.8],.3,'200,150,255',.5)},
u(K,E,r){K.shadow(.72,.34);K.patch(0,0,.8,'cobble',r,.8);
  K.frustum(0,0,0,.78,.48,.58,12,'logs',{top:'bark'});for(const [z,rr] of [[.13,.505],[.58,.568]])K.frustum(0,0,z,z+.08,rr,rr+.008,12,'iron',{open:1});
  K.flat(K.ring(0,0,.785,.5,14),'#274c16','#171510',.05);K.flat(K.ring(0,0,.79,.41,14),'#5fbf3a');K.glow([0,0,.9],.75,'150,255,90',.34);
  const bb=(Date.now()/350+E.x*7+E.y)%3;K.dot([-.18+bb*.08,0,.82],.075,'#a8f472');K.dot([.17,.08,.82+bb*.03],.05,'#d2ffa0');K.dot([.02,-.16,.81],.04,'#8ae05c')},
o(K,E,r){K.shadow(.66,.4,.22,.08);K.frustum(0,0,0,.14,.7,.66,4,'dstone',{a:.78});K.frustum(0,0,.14,.28,.52,.48,4,'obsidian',{a:.78});
  K.glow([0,0,1.2],1.2,'190,100,255',.26);
  K.frustum(0,0,.28,1.95,.33,.2,4,'obsidian',{a:.78,line:'rgba(150,110,200,.45)'});K.spike(0,0,1.95,.2,.34,'obsidian',4,[0,0],()=>.125,{line:'rgba(150,110,200,.5)'});
  const al=.55+.25*Math.sin(Date.now()/500+E.x*7+E.y);for(let q=0;q<4;q++){const a=q*TAU/4+Math.PI/2,nx=Math.cos(a),ny=Math.sin(a);if(E.rot(nx,ny,E.th)[1]<.2)continue;
    for(let i=0;i<4;i++){const z=.5+i*.34,off=(.23-i*.022),tx=-ny,ty=nx,w=.07;K.line([nx*off+tx*w,ny*off+ty*w,z],[nx*off-tx*w,ny*off-ty*w,z+(i%2?.13:.03)],`rgba(214,140,255,${al})`,.04);if(i%2)K.line([nx*off,ny*off,z-.03],[nx*off,ny*off,z+.14],`rgba(214,140,255,${al})`,.03)}}},
};

// What lies on bare ground: small and flat, so it never reads as an obstacle.
function ground(E){
  const r=rng(E.x,E.y,5),roll=r(),th=E.theme;if(roll>.5)return;
  const K=pen({...E,s:1}),spot=()=>{const a=r()*TAU,k=Math.sqrt(r())*.6;return[Math.cos(a)*k,Math.sin(a)*k]};
  const tuft=(cols,h)=>{const [x,y]=spot();for(let i=-2;i<=2;i++)K.line([x+i*.035,y,0],[x+i*.085+(r()-.5)*.05,y,h*(1-Math.abs(i)*.18)*(.8+r()*.4)],cols[(i+2)%2],.028)};
  const pebbles=(m,n)=>{const [x,y]=spot();for(let i=0;i<n;i++)K.rock(x+(r()-.5)*.3,y+(r()-.5)*.3,0,.045+r()*.05,.05+r()*.04,m,r,{line:'rgba(10,10,12,.35)'})};
  const crack=col=>{let [x,y]=spot(),a=r()*TAU;for(let i=0;i<4;i++){a+=(r()-.5)*1.4;const nx=x+Math.cos(a)*.15,ny=y+Math.sin(a)*.15;K.line([x,y,0],[nx,ny,0],col,.022);x=nx;y=ny}};
  if(GRASSY.has(th)){const dry=th==='wheat'||th==='camp',cols=dry?['#b59a48','#8f7a34']:WET.has(th)?['#7d8c42','#54662c']:th==='deepwood'?['#4f7c3c','#2f5a30']:['#77a343','#4d7d34'];
    if(roll<.24){tuft(cols,dry?.26:.17);if(roll<.1)tuft(cols,.13)}
    else if(roll<.3&&!WET.has(th)){const [x,y]=spot(),col=['#f2ecd2','#f2c64a','#c78ae0','#e8746a'][Math.floor(r()*4)];for(let i=0;i<5;i++){const fx=x+(r()-.5)*.36,fy=y+(r()-.5)*.36;K.line([fx,fy,0],[fx,fy,.09],cols[1],.018);K.dot([fx,fy,.1],.032,col)}}
    else if(roll<.35)pebbles('rock',2+Math.floor(r()*3));
    else if(roll<.4)K.patch(...spot(),.2+r()*.16,WET.has(th)?'soil':'dirt',r,.55)}
  else if(th==='snow'){if(roll<.18)K.patch(...spot(),.2+r()*.2,'snow',r,.5,.01);else if(roll<.25)pebbles('rock',2);else if(roll<.31)tuft(['#8d8660','#6c6848'],.14)}
  else if(th==='volcanic'||th==='obsidian'){if(roll<.16)pebbles('dstone',3);else if(roll<.3){crack(th==='obsidian'?'rgba(170,150,220,.35)':'rgba(255,120,40,.65)')}}
  else if(th==='salt'){if(roll<.2)crack('rgba(120,130,130,.45)');else if(roll<.27)pebbles('pale',3)}
  else if(th==='cave'||th==='crypt'){if(roll<.18)crack('rgba(6,6,10,.5)');else if(roll<.3)pebbles('dstone',3);else if(roll<.34){const [x,y]=spot();K.line([x-.1,y,.02],[x+.1,y+.05,.02],'#cfc8ae',.035);K.dot([x+.1,y+.05,.02],.035,'#cfc8ae')}}
  else if(th==='chapel'){}
  else{if(roll<.17)crack('rgba(10,10,12,.42)');else if(roll<.28)pebbles(th==='ash'?'dstone':'rock',3);else if(roll<.34)tuft(['#8a8a56','#66683c'],.13)}
}
// Turf, snow or sand hanging over a ledge: a and b are the screen ends of the face's top edge, tex the tile's top texture.
const LIP={grass:'#4c7a30',grass_dry:'#a08a3a',grass_dark:'#2f5a2c',grass_wet:'#556b2c',snow:'#dfe9f0',sand:'#c8b078',ash:'#6e6862'};
function fringe(E,a,b,tex){
  if(!LIP[tex]||E.KY>=1)return;const {g,R}=E,r=rng(E.x,E.y,Math.round(a[0]*3)%97+11),n=6,pts=[a];
  for(let i=1;i<=n*2;i++){const f=i/(n*2),x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,h=i%2?R*(tex==='snow'?.14:.12)*(.5+r()):R*.035;pts.push([x,y+(i===n*2?0:h)])}
  const pt=E.pat(tex);if(pt){pt.setTransform(new DOMMatrix().translateSelf(a[0],a[1]).scaleSelf(R*1.2/128));poly(g,pts,pt)}else poly(g,pts,LIP[tex]);
  poly(g,pts,tex==='snow'?'rgba(120,150,190,.12)':'rgba(8,24,6,.22)');g.beginPath();pts.slice(1).forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle='rgba(6,12,6,.45)';g.lineWidth=Math.max(.7,R*.025);g.stroke();
}
// A stone wall's coping: a lip of dressed stone round the top, with a merlon or two.
function cap(E,C,open){
  const {g,R}=E;for(let i=0;i<6;i++){if(!open(i))continue;const p=C[i],q=C[(i+1)%6],up=R*.09,S=[p,q,[q[0],q[1]-up],[p[0],p[1]-up]],pt=E.pat('stone');
    if(pt){pt.setTransform(new DOMMatrix().translateSelf(p[0],p[1]).scaleSelf(R*1.2/128));poly(g,S,pt)}else poly(g,S,'#a8a28f');
    poly(g,S,'rgba(255,240,210,.12)','rgba(20,18,12,.6)',Math.max(.7,R*.03))}
  const r=rng(E.x,E.y,9);if(r()<.55){const K=pen({...E,s:1});const a=r()*TAU;K.box(Math.cos(a)*.45,Math.sin(a)*.45,0,.24,.18,.13,a+Math.PI/2,'ashlar',{top:'stone'})}
}
// Each prop is painted once into its own small canvas and stamped from there: the board redraws tiles over units every sprite
// frame. The cache is emptied whenever the view changes (turn, zoom, 2D, theme, textures arriving).
let CKEY='';const CACHE=new Map();
// Painted props (props/<name>.png, cut by tools/props/build.py): strips of equal frames, each prop standing on the middle of its frame's
// bottom edge. They face the viewer however the board turns, and big ones reach over the tiles beside and behind them (a picture only: the
// prop still blocks its one tile). Until its strip has loaded a prop is drawn from ART above; ?props=0 keeps ART.
const PIC_ON=typeof location==='undefined'||!/[?&]props=0/.test(location.search),PICT={};
function strip(n){let i=PICT[n];if(!i){i=PICT[n]=new Image();i.onload=()=>{i.ok=1;CACHE.clear();if(window.PROPART.onload)window.PROPART.onload()};i.src='props/'+n+'.png'}return i.ok?i:null}
const DARK=new Set(['crypt','cave','obsidian','volcanic','undercroft']),STONY='rgba(24,20,40,.34)',COURT=new Set(['hall','wardhall','library','parlor','counting','chapel','greenroom','circle']);
const TREES={snow:()=>'snowpine',highland:()=>'pine',deepwood:r=>r()<.55?'pine':'oak'},WETT=r=>r()<.5?'birch':'oak';
// How tall the tallest version of each stands, in hex units. A person is 2.3 of them, a hex 1.7 across.
const TALL={oak:5.6,bush:1.9,pine:6.6,birch:5.6,snowpine:6.3,dead:4.6,boulder:1.9,boulder_snow:1.9,reeds:1.8,stump:1.15,barrels:1.55,brazier:1.75,tent:3.5,banner:4,signpost:2.7,lantern:4,hay:3,logs:1.9,
  pillar:3.2,column:4.5,grave:1.6,bones:.95,standing:3.6,obelisk:4.7,cairn:2.3,ice:3.5,crystal:2.3,table:1.5,table_rough:1.45,table_round:1.45,table_stone:1.45,armchair:1.75,chair:1.6,stool:.85,altar:2,lectern:2.05,candles:2.75,throne:2.75,cupboard:2.1,wagon:3.9,
  fountain:2.3,fountain_top:2.3,fountain_lion:2.7,crates_a:1.95,crates_b:2,well_tile:3.5,well_moss:3.5,well_iron:3.6,well_brick:3.7,cart_pies:4.55,cart_fruit:4.41,cart_soup:4.25,cart_spice:4.46,cart_bread:4.25,handcart:2.53,goose:1.75,elk:3.3,frozen:1.9,brazier_cold:4.2,chest:1.25,sprout:1.5,sack:1.9,wagon_cover:4.98,stall_red:4.63,stall_blue:4.63,winch:1.42,winch_iron:1.46,holy_well:2.5,lamp_pillar:4,broken_arch:3.9,burned_house:4.4,left_behind:1.05,relic_things:.85},NV={wagon:3,elk:3,brazier_cold:1,chest:1,sprout:1,sack:1}; // NV: versions, where a strip has another number than its letter
// Props that turn with the board (user, 2026-12-24): a strip of three views of one thing, its front to the lower left, straight left and to the
// upper left; the right-hand views are these mirrored. The number: where in the frame's height the middle of its tile lies (printed by build.py).
const TURN={fountain:.712,fountain_top:.712,fountain_lion:.783,crates_a:.759,crates_b:.759,well_tile:.858,well_moss:.826,well_iron:.861,well_brick:.819,cart_pies:0.791,cart_fruit:0.799,cart_soup:0.831,cart_spice:0.793,handcart:0.806,
  wagon_cover:0.746,cart_bread:0.831,stall_red:0.781,stall_blue:0.781,winch:.761,winch_iron:.773};
for(const n in TURN)NV[n]=3;NV.stall_red=NV.stall_blue=4;
// things that take up several hexes (data/big_props.js): which one this tile belongs to; the whole is one picture, painted a slice a tile
const S3=Math.sqrt(3),bigOf=E=>E.ride===undefined&&typeof LOFM!=='undefined'&&LOFM&&LOFM.big&&LOFM.big[E.x+','+E.y]||null,food=(E,r)=>window.GAME_BIG?GAME_BIG.food(E.x,E.y):r()<.5;
const FOOD=['cart_bread','cart_fruit','cart_pies','cart_soup','cart_spice'],one=(L,r)=>L[Math.floor(r()*L.length)],meal=(E,r)=>window.GAME_BIG?FOOD[Math.floor(GAME_BIG.rnd(E.x,E.y,11)*5)]:one(FOOD,r);
// The way a thing's front points on the board: along the row or one of the slants (0 to 5, 60 degrees each, 0 along the row). Toward open
// ground no more than a level away, and rather to the near side, where its front is seen when a map opens.
function facing(E,r){const B=bigOf(E);if(B)return B.d;const w=[2,3,4,2,1,1],W=typeof HT==='undefined'?null:HT,o=E.y&1;let best=0,top=-1;
  [[1,0],[o,1],[o-1,1],[-1,0],[o-1,-1],[o,-1]].forEach(([dx,dy],d)=>{const x=E.x+dx,y=E.y+dy,k=x+','+y,h=W&&W[y]&&W[y][x];
    const open=!W||h!==undefined&&!VOID.has(k)&&!ROCKS.includes(k)&&Math.abs(h-W[E.y][E.x])<=1,s=(open?10:0)+w[d]*r();if(s>top){top=s;best=d}});return best}
// letter: [versions in the strip, foot (hex units the base reaches in front of the tile's middle), (E, r) => strip or [strip, versions allowed], {sh: shadow, glow, dark: darker underground, k: scale}]
const against=E=>window.ROOMS&&(ROOMS.furn(E)||{}).wall; // stands with its back to a leaning wall: built and turned by rooms.js
const PICS={t:[6,.2,(E,r)=>(TREES[E.theme]||(WET.has(E.theme)?WETT:r=>{const k=r();return k<.2?'pine':k<.42?'birch':'oak'}))(r),{sh:.85}],
  T:[6,.3,()=>['oak',[1,2]],{sh:1.2,k:1.2}],'^':[6,.3,()=>['dead',[4]],{sh:1.1,k:1.75}],'*':[6,.42,()=>['bush',[0,1,2,3]],{sh:.8}], // ^ the palace's great bare tree, * a clipped hedge
 d:[6,.22,()=>'dead',{sh:.6}],b:[6,.45,E=>E.theme==='snow'?'boulder_snow':'boulder',{sh:.95,dark:1}],r:[6,.4,()=>'reeds',{sh:.65}],U:[6,.38,()=>'stump',{sh:.7}],
  c:[3,0,(E,r)=>!DARK.has(E.theme)&&!COURT.has(E.theme)&&r()<.22?'handcart':r()<.5?'crates_a':'crates_b',{sh:.95}],
  // elk that stand in a scene (tools/props/elk.py): grazing, head up with a torn ear, a bull
  elk:[3,.3,()=>['elk',[0]],{sh:1}],elk_up:[3,.3,()=>['elk',[1]],{sh:1}],elk_bull:[3,.3,()=>['elk',[2]],{sh:1}],
  hay_cart:[3,.9,()=>['wagon',[2]],{sh:1.7}],
  // first-visit scenes (tools/props/frozen.py): people who sat down in the snow, and the great brazier with its fire gone
  frozen:[4,.45,E=>['frozen',[(E.x*2+E.y)%4]],{sh:.9,nf:1}],brazier_cold:[1,.5,()=>'brazier_cold',{sh:1.6,nf:1}],
  // the Keep's petition queue (tools/props/goose.py)
  goose:[1,.3,()=>'goose',{sh:.5,nf:1}],
  // (tools/props/fens.py) a shut chest, the Burnt Fields' one turnip, a sack with somebody in it
  chest:[1,.42,()=>'chest',{sh:.9,nf:1}],sprout:[1,.3,()=>'sprout',{sh:.4,nf:1}],sack:[1,.35,()=>'sack',{sh:.8,nf:1}],
  // a wagon that moves in a scene (seen from one side only) is the hay one, or the covered one under its driver
  '{':[3,.9,(E,r)=>E.ride!==undefined?['wagon',[E.ride?1:2]]:'wagon_cover',{sh:1.7}],
  1:[3,0,(E,r)=>WET.has(E.theme)||E.theme==='forest'||E.theme==='deepwood'?'well_moss':E.theme==='city'?one(['well_iron','well_brick','well_tile'],r):one(['well_tile','well_moss','well_brick'],r),{sh:.95}],
  2:[3,0,(E,r)=>bigOf(E)?'fountain_top':r()<.4?'fountain':'fountain_lion',{sh:1.15}],3:[3,0,(E,r)=>food(E,r)?meal(E,r):'stall_red',{sh:1.5}],4:[3,0,(E,r)=>food(E,r)?meal(E,r):'stall_blue',{sh:1.5}],
  winch:[3,0,E=>E.theme==='city'?'winch_iron':'winch',{sh:.68}],V:[4,.48,()=>'barrels',{sh:.85}],f:[4,.32,()=>'brazier',{sh:.55,glow:[1,1.3,'255,150,50',.32]}],e:[4,.72,E=>bigOf(E)?['tent',[1]]:'tent',{sh:1.35}],n:[4,.12,()=>['banner',[0,2,3]],{sh:.35}],'<':[4,.12,()=>['banner',[1]],{sh:.35}],
  '(':[4,.12,()=>'signpost',{sh:.35}],L:[4,.14,()=>typeof LOFM!=='undefined'&&LOFM&&LOFM.courts?['lantern',[0,2]]:'lantern',{sh:.35,glow:[2.4,1.1,'255,190,100',.34]}],H:[4,.55,()=>'hay',{sh:1.05}],Q:[4,.55,()=>'logs',{sh:.95}],
  p:[4,.48,()=>'pillar',{sh:.8,dark:1}],z:[4,.45,()=>'column',{sh:.75,dark:1}],g:[4,.34,()=>'grave',{sh:.6,dark:1}],x:[4,.4,()=>'bones',{sh:.7}],S:[4,.42,()=>'standing',{sh:.75}],o:[4,.48,()=>'obelisk',{sh:.85}],
  C:[4,.42,()=>'cairn',{sh:.8}],i:[4,.5,()=>'ice',{sh:.95,glow:[.9,1.4,'140,210,255',.2]}],k:[4,.48,()=>'crystal',{sh:.85,glow:[.8,1.4,'70,235,215',.28]}],
  E:[4,.5,E=>E.jl||E.jr||window.ROOMS&&ROOMS.furn(E)?null:DARK.has(E.theme)?'table_stone':E.theme==='hall'||E.theme==='wardhall'?'table':COURT.has(E.theme)?'table_round':'table_rough',{sh:.8}], // tables in a row stay one long board
  // seen straight on (user, 2026-12-24), so never flipped: nf
  a:[4,.42,(E,r)=>['altar',[DARK.has(E.theme)?3:E.theme==='chapel'?0:Math.floor(r()*3)]],{sh:1,nf:1,glow:[1.7,1.1,'255,190,100',.26]}],O:[4,.3,(E,r)=>['lectern',DARK.has(E.theme)?[2,3]:[0,1]],{sh:.5,nf:1}],
  s:[4,.24,E=>['candles',DARK.has(E.theme)?[2,3]:[0,1]],{sh:.42,nf:1,glow:[2.3,1.2,'255,190,100',.36]}],j:[4,.42,(E,r)=>against(E)?null:['throne',DARK.has(E.theme)?[3]:E.theme==='city'?[2]:[0,1]],{sh:.85,nf:1}],Z:[4,.4,E=>against(E)?null:'cupboard',{sh:.95,nf:1}],
  P:[4,.4,(E,r)=>COURT.has(E.theme)?'armchair':r()<.6?'chair':'stool',{sh:.5}],N:[4,.5,()=>'broken_arch',{sh:.95}],
  // the two relic boss fights: a broken lamp-pillar (whole ones are drawn by boss.js), what is left of Harrowmere's houses, what the healed left at the well, the saint's bowl and the Lamplighter's lamp
  stair_column:[4,.45,()=>['column',[0]],{sh:.75,dark:1,nf:1}], // one and the same column each time (the Stair Bull's floor)
  lamp_ruin:[4,.3,()=>['lamp_pillar',[3]],{sh:.9,nf:1}],ruin_corner:[4,.95,()=>['burned_house',[0]],{sh:1.3}],ruin_hearth:[4,.5,()=>['burned_house',[1]],{sh:1}],ruin_door:[4,.6,()=>['burned_house',[2]],{sh:.9}],ruin_heap:[4,.75,()=>['burned_house',[3]],{sh:1.2}],
  left_behind:[4,.3,E=>['left_behind',[((E.x>>1)+E.y)%4]],{sh:.5}],bowl_spilt:[4,.25,()=>['relic_things',[1]],{sh:.4,nf:1}],lamp_fallen:[4,.25,()=>['relic_things',[3]],{sh:.4,nf:1,glow:[.3,.7,'90,150,255',.35]}]};
// the Pilgrim's Well, one letter a state: 0 dry, 1 still black water, 2 running over, 3 lit from below
for(const i of [0,1,2,3])PICS['holy_well'+i]=[4,.72,()=>['holy_well',[i]],Object.assign({sh:1.1,nf:1},i===3?{glow:[1.4,1.9,'120,205,255',.5]}:i===2?{glow:[1,1.5,'120,205,255',.22]}:{})];
const POOL=2.18; // a pool seven hexes wide, against a fountain on one
const HIGH={hay_cart:4.6,brazier_cold:4.4,elk:3.6,elk_up:3.6,elk_bull:3.6,'{':4.6,1:3.6,2:3,3:4,4:4,t:6.7,T:7,'^':8.4,d:4.7,e:4.4,n:4.1,'<':4.1,L:4.1,z:4.6,stair_column:4.6,o:4.8,S:3.7,i:3.6,p:3.3,H:3,N:3.6,ruin_corner:3.7,ruin_hearth:4,ruin_door:3.6}; // letters that stand over a person's head: how high
for(const k in PICS){const h=HIGH[k]||(k==='c'?3.3:2.8);PICS[k].box=[k==='T'||k==='^'?4.8:k==='t'?4:k==='d'?3.1:k==='e'?2.5:k==='{'||k==='hay_cart'||k==='brazier_cold'?3.1:'234'.includes(k)?2.8:k==='c'?2.4:k==='H'?1.9:k==='N'?2:/^elk/.test(k)?2.6:/^ruin/.test(k)?2.6:/^holy/.test(k)?2.2:1.6,h+.2,1.1]}
// paints letter k's picture; false when it has none ready
// a strip's picture for the way the thing faces: [frame, mirrored]
const viewOf=(E,d)=>{const a=d*Math.PI/3,q=E.rot(Math.cos(a),Math.sin(a),E.th);return[[1,1],[0,1],[0,0],[1,0],[2,0],[2,1]][(Math.round(Math.atan2(q[1],q[0])*3/Math.PI)+6)%6]};
// a stall's counter lies along the hexes, so its front points between two of their directions: [slanted, slanted from behind, straight on, from behind]
const stallOf=(E,d)=>{const a=(d+.5)*Math.PI/3,q=E.rot(Math.cos(a),Math.sin(a),E.th);return[[0,1],[2,0],[0,0],[1,0],[3,0],[1,1]][(Math.round(Math.atan2(q[1],q[0])*3/Math.PI-.5)+6)%6]};
// a turning strip painted by city.js as part of the ground (crates, handcarts, pools): `s` hex units to a pixel of the strip, `at` the point of each frame that goes to P
function stamp(E,name,d,P,s,at){const im=strip(name);if(!im)return false;const [i,fl]=viewOf(E,d),fw=im.width/3,g=E.g,u=s*E.R,[ax,ay]=at?at[i]:[0,0],x0=fw/2+ax,y0=(TURN[name])*im.height+ay;g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.translate(P[0],P[1]);if(fl)g.scale(-1,1);g.drawImage(im,i*fw,0,fw,im.height,-x0*u,-y0*u,fw*u,im.height*u);g.restore();return true}
const GROWN={wagon_cover:{3:6.11,2:5.38},stall_red:{2:5.18},stall_blue:{2:5.18},tent:{3:5,2:4.2}}; // height on so many hexes
const colsOf=(E,B)=>B.cols=B.tiles.map(([x,y])=>{const p=E.P2((x+.5*(y&1))*S3,y*1.5,0);return[p[0],p[2]===undefined?p[1]:p[2]]});
// winches (user, 2026-12-25: "Center them on their hexes"): the pixel of each view that goes on the middle of the hex, the middle of the whole base as it is seen, its thickness too
const FOOT={winch:[[171,187],[172,192],[170,187]],winch_iron:[[160,180],[168,182],[160,180]]};
function picture(E,k){
  const D=PICS[k];if(!D||!PIC_ON)return false;
  const B=bigOf(E);if(B&&!B.pool&&B.tiles.length>1&&!E.whole){ // one slice: what lies nearest this tile across the screen; of two tiles in line the nearer to the camera has it all
    const [rx,ry]=B.tiles[0],C=colsOf(E,B),me=C[B.i],px=v=>Math.round(v*E.dpr)/E.dpr,eps=E.R*.3;let lo=-1e5,hi=1e5;
    for(let j=0;j<C.length;j++){if(j===B.i)continue;const dx=C[j][0]-me[0];if(Math.abs(dx)<eps){if(C[j][1]>me[1])return true;continue}if(dx<0)lo=Math.max(lo,px((C[j][0]+me[0])/2));else hi=Math.min(hi,px((C[j][0]+me[0])/2))}
    const mx=B.tiles.reduce((a,[x,y])=>a+(x+.5*(y&1))*S3,0)/B.tiles.length,my=B.tiles.reduce((a,t)=>a+t[1]*1.5,0)/B.tiles.length,g=E.g;
    g.save();g.beginPath();g.rect(lo,-1e5,hi-lo,2e5);g.clip();const r=picture({...E,x:rx,y:ry,wx:mx,wy:my,whole:B.tiles.length},k);g.restore();return r}
  const r=rng(E.x,E.y,k.charCodeAt(0)+31),w=D[2](E,r);if(!w)return false;
  const [name,only]=Array.isArray(w)?w:[w],im=strip(name);if(!im)return false;
  const o=D[3],K=pen(E),g=E.g,n=NV[name]||D[0],mid=TURN[name],view=mid?(n===4?stallOf:viewOf)(E,facing(E,r)):null,i=view?view[0]:only?only[Math.floor(r()*only.length)]:Math.floor(r()*n),fw=im.width/n,flat=E.s<1&&HIGH[k]?2.4/HIGH[k]:1, // the flat top-down view keeps tall things small: it has no height to show them in
    u=E.R*E.s*flat*(o.k||1)*(.93+r()*.1)*(E.whole&&GROWN[name]&&GROWN[name][E.whole]||TALL[name]*(B&&B.pool?POOL:1))/im.height,fn=window.ROOMS&&ROOMS.furn(E),flip=view?!!view[1]:o.nf?false:E.ride!==undefined?E.flip<0:fn&&fn.flip!==undefined?fn.flip:r()<.5,[x,y]=K.P([0,0,0]);
  if((E.own||E.ride!==undefined)&&!(B&&B.pool))K.shadow(o.sh*flat,.34,.06,.04); // on open ground the board lays it (shade)
  if(o.glow)K.glow([0,0,o.glow[0]*flat],...o.glow.slice(1));
  let src=im,sx=i*fw;
  if(o.dark&&DARK.has(E.theme)){const c=document.createElement('canvas');c.width=fw;c.height=im.height;const q=c.getContext('2d');q.drawImage(im,sx,0,fw,im.height,0,0,fw,im.height);q.globalCompositeOperation='source-atop';q.fillStyle=STONY;q.fillRect(0,0,fw,im.height);src=c;sx=0} // stone underground is darker
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const at=mid&&FOOT[name]&&FOOT[name][i];g.translate(x,y+(at?(im.height-at[1])*u:mid?(1-mid)*im.height*u:D[1]*flat*E.R*E.s));if(flip)g.scale(-1,1);g.drawImage(src,sx,0,fw,im.height,-(at?at[0]:fw/2)*u,-im.height*u,fw*u,im.height*u);g.restore();
  return true}
// the shadow of a painted thing: circles on the ground, [u, v, radius]; under a big one, the hexes it takes
const shade=(t,k)=>{const D=PIC_ON&&PICS[k];if(!D)return null;const B=bigOf(t);if(B&&B.pool)return null;if(B)return B.i?null:B.tiles.map(([x,y])=>[(x+.5*(y&1))*S3,y*1.5,.98]);return[[t.wx,t.wy,D[3].sh]]};
const boxOf=k=>PIC_ON&&PICS[k]?PICS[k].box:BOX[k];
function draw(E,k){
  if(!ART[k])return;const paint=e=>picture(e,k)||ART[k](pen(e),e,rng(e.x,e.y,k.charCodeAt(0)));
  const BG=PICS[k]&&bigOf(E),[bw,up,dn]=BG?[5.4,7,3]:boxOf(k)||[1.4,2.8,1.1];
  if(E.draft)return paint(E);
  if(E.key!==CKEY){CKEY=E.key;CACHE.clear()}
  const R=E.R,[cx,cy]=E.P2(E.wx,E.wy,E.d),dpr=E.dpr,ox=Math.floor((cx-R*bw)*dpr)/dpr,oy=Math.floor((cy-R*up)*dpr)/dpr,id=E.x+','+E.y+k;
  let c=CACHE.get(id);
  if(!c){c=document.createElement('canvas');c.width=Math.ceil(R*bw*2*dpr)+2;c.height=Math.ceil(R*(up+dn)*dpr)+2;const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,-ox*dpr,-oy*dpr);paint({...E,g});if(E.haze){g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-atop';g.fillStyle=`rgba(150,178,214,${E.haze})`;g.fillRect(0,0,c.width,c.height)}CACHE.set(id,c)} // far things fade toward the sky
  const see=E.fade&&PIC_ON&&HIGH[k];if(see){E.g.save();E.g.globalAlpha*=E.fade}E.g.drawImage(c,ox,oy,c.width/dpr,c.height/dpr);if(see)E.g.restore(); // fade: something behind it must be seen
}
const BOX={},add=(k,fn,box)=>{ART[k]=fn;BOX[k]=box},wrap=(k,fn)=>{const old=ART[k];ART[k]=(K,E,r)=>fn(K,E,r,old)}; // wrap: draw letter k another way, with the old way at hand
add('^',(K,E,r)=>ART.d(K,E,r),[3,4.6,1.1]);add('*',(K,E,r)=>{for(let i=0;i<5;i++)K.leaves([(r()-.5)*.8,(r()-.5)*.5,.35+r()*.3],.4,i%2?'leaf':'leafdk',r,0)},[1.4,1.6,1]); // until their pictures have loaded
for(const k in PICS)if(!ART[k])add(k,/^holy/.test(k)?(K=>{K.shadow(1);K.frustum(0,0,0,.6,.8,.8,12,'stone',{});K.flat(K.ring(0,0,.61,.55,14),'#0e1a24')}):/^(left|bowl|lamp_f|elk)/.test(k)?()=>{}:(K,E,r)=>ART.C(K,E,r)); // until their pictures have loaded
window.PROPART={shade,stamp,viewOf,POOL,bigOf,pen,mat:(k,v)=>MAT[k]=v,draw,ground,fringe,cap,add,wrap,box:boxOf,pics:PIC_ON?PICS:{},high:k=>PIC_ON&&HIGH[k]||0,TALL,versions:n=>NV[n],TURN,strip,arrived:()=>Object.values(PICT).filter(i=>i.ok).length};
})();
