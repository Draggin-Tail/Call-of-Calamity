// Draws the blocks of a city map (data/city_maps.js): straight walls with doors, windows and timbers, and roofs units stand on. Pictures only.
// CITY.items gives the paint order (ground, block, its roof hexes, what stands in front), so nothing is drawn over the foot of a wall.
(function(){
const P=window.PROPART,S3=Math.sqrt(3),DARK='rgba(34,18,10,.85)',IMG={};let CKEY='';const CACHE=new Map();
const img=n=>{let i=IMG[n];if(!i){i=IMG[n]=new Image();i.onload=()=>{i.ok=1;CKEY='';if(P.onload)P.onload()};i.src='tex/front_'+n+'.png'}return i.ok?i:null};
for(const [k,v] of Object.entries({brick:['brick','#a3553c',null,2],siding:['siding','#a07a48',null,1.8],plas:['plaster','#e2d2a8',null,2],ash:['ashlar','#a39a84',null,2],rtile:['rooftile','#a04a34',null,1.9],rslate:['slate','#565a6c',null,1.9],rshin:['shingle','#7a4a2c',null,1.8],rthat:['thatch','#d2a850',null,2],cream:['ashlar','#d6c494','rgba(246,226,180,.52)',2],ctop:['stone','#dccb9c','rgba(246,222,170,.5)',2],rdeep:['slate','#35614f','rgba(34,96,72,.62)',1.8],rgreen:['slate','#4f8a72','rgba(70,160,115,.55)',1.6],deck:['planks','#8a6238',null,2],crate:['planks','#8a5630','rgba(150,62,18,.42)',1.1],crate2:['planks','#a06a3a','rgba(206,120,48,.42)',1],cask:['planks','#7a4426','rgba(132,40,14,.5)',.8],rsnow:['snow','#eef4f8',null,2],pool:['water','#3d7fa8',null,1.2],dash:['stone_dark','#4a4750',null,1.8]}))P.mat(k,v);
P.add('#',K=>{K.box(0,0,-.3,1.7,.3,.3,0,'ash');K.box(0,0,1.7,1.88,.39,.39,0,'stone');for(const q of [-.12,.12])K.box(q,0,1.88,2.12,.08,.08,0,'tile');for(let i=0;i<5;i++)K.dot([.13*i,0,2.4+i*.32],.13+i*.05,`rgba(232,232,240,${.32-i*.055})`)},[1.4,4.6,1.1]);
P.add('1',K=>{K.shadow(.62);K.frustum(0,0,0,.52,.52,.5,10,'ash',{open:1});K.frustum(0,0,.5,.56,.4,.4,10,'pool',{});K.frustum(0,0,.44,.58,.56,.56,10,'stone',{open:1});for(const q of [-.44,.44])K.box(q,0,.4,1.75,.055,.055,0,'logs');K.box(0,0,1.3,1.38,.44,.04,0,'logs');K.line([.1,0,1.3],[.1,0,.8],'#2a2018',.03);K.box(.1,0,.62,.82,.1,.1,0,'planks');const at=(x,y,z)=>[x,y,z];K.solid([[at(-.62,-.42,1.7),at(.62,-.42,1.7),at(.62,0,2.1),at(-.62,0,2.1)],[at(-.62,.42,1.7),at(.62,.42,1.7),at(.62,0,2.1),at(-.62,0,2.1)],[at(-.62,-.42,1.7),at(-.62,.42,1.7),at(-.62,0,2.1)],[at(.62,-.42,1.7),at(.62,.42,1.7),at(.62,0,2.1)]],'rshin')},[1.1,2.6,1]);
P.add('2',K=>{K.shadow(.9);K.frustum(0,0,0,.42,.86,.82,8,'ash',{});K.frustum(0,0,.42,.44,.7,.7,8,'pool',{});K.frustum(0,0,.4,1.15,.17,.12,8,'stone',{});K.frustum(0,0,1.1,1.28,.2,.42,8,'stone',{});K.frustum(0,0,1.28,1.3,.34,.34,8,'pool',{});K.frustum(0,0,1.28,1.7,.08,.05,6,'stone',{});for(let i=0;i<8;i++){const a=i*Math.PI/4+.2;K.line([Math.cos(a)*.4,Math.sin(a)*.4,1.26],[Math.cos(a)*.55,Math.sin(a)*.55,.46],'rgba(190,226,246,.8)',.035)}},[1.3,2.3,1.1]);
for(const [k,c] of [['3','#9c2f2b'],['4','#2f5d8a']])P.add(k,K=>{K.shadow(.8);K.box(0,.12,0,.62,.7,.3,0,'siding');K.box(0,.12,.62,.7,.76,.36,0,'planks');for(const [x,y,q] of [[-.45,.1,'#b8402c'],[-.25,.2,'#d9902c'],[-.05,.05,'#7a9a3a'],[.2,.2,'#c9b04a'],[.45,.1,'#8a4a7a']])for(const [i,j] of [[0,0],[.1,.05],[.04,-.08]])K.dot([x+i,y+j,.76],.075,q);
  for(const x of [-.72,.72]){K.box(x,-.45,0,2.05,.045,.045,0,'logs');K.box(x,.5,0,1.7,.045,.045,0,'logs')}
  for(let i=0;i<6;i++){const a=-.84+i*.28,b=a+.28;K.flat([[a,-.58,2.1],[b,-.58,2.1],[b,.72,1.66],[a,.72,1.66]],i%2?'#e9dcb8':c,'rgba(30,10,8,.5)',.02);K.flat([[a,.72,1.66],[b,.72,1.66],[b,.74,1.46],[(a+b)/2,.74,1.4],[a,.74,1.46]],i%2?'#d9caa2':c,'rgba(30,10,8,.5)',.02)}},[1.3,2.8,1.2]);
const map=()=>LOFM&&LOFM.city||null,key=(x,y)=>x+','+y,edges=b=>b.E||(b.E=b.poly.map((p,i)=>{const q=b.poly[(i+1)%b.poly.length],dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy);return{p,q,len:l,n:[dy/l,-dx/l],poly:b.poly}}));
const off=(e,u,v)=>(u-e.p[0])*e.n[0]+(v-e.p[1])*e.n[1];
// the wall of b that a point outside it lies beyond, and how far
const beyond=(b,u,v)=>{let best=null,d=-1e9;for(const e of edges(b)){const o=off(e,u,v);if(o>d){d=o;best=e}}return[best,d]};
// what is drawn as a solid block: the buildings, and every flight of stairs (stairs.js), on any map
let AK=null,AH=null,AC=null;
// props that are ground (data/big_props.js): a crate stack or a handcart on its hex (on a leaning board its sides lean with the walls beside it), a fountain's pool on seven
const props=()=>(LOFM.solids||[]).map((s,i)=>{const [x,y]=s.tiles[0],u=(x+.5*(y&1))*S3,v=y*1.5,p=s.k==='pool',r=p?2.598:1,a0=p?-120:-90;return{prop:s.k,i:'p'+i,at:[u,v],x,y,poly:!p&&LOFM.city?(c=>[[u-.866+c,v-.75],[u+.866+c,v-.75],[u+.866-c,v+.75],[u-.866-c,v+.75]])(LOFM.upright?0:.433):[0,1,2,3,4,5].map(i=>{const a=(a0+60*i)*Math.PI/180;return[u+Math.cos(a)*r,v+Math.sin(a)*r]}),tiles:s.tiles,lo:s.base,hi:s.h,z:()=>s.h}});
const all=()=>{if(AK===LOFM&&AH===HT)return AC;AK=LOFM;AH=HT;const c=map(),S=(STAIR.size||FLIGHTS.length?STAIRS.of():[]).concat(props());if(!S.length)return AC=c;const r={blocks:(c?c.blocks:[]).concat(S),tileOf:Object.assign({},c&&c.tileOf),under:Object.assign({},c&&c.under)};
  S.forEach((b,i)=>b.tiles.forEach(([x,y])=>{r.tileOf[key(x,y)]=(c?c.blocks.length:0)+i;r.under[key(x,y)]=b.prop?b.lo:STAIRS.under(b)}));return AC=r};
const solid=(x,y)=>{const c=all(),i=c?c.tileOf[key(x,y)]:undefined;return i===undefined?null:c.blocks[i]};
const block=(x,y,any)=>{const c=any?all():map(),i=c?c.tileOf[key(x,y)]:undefined;return i===undefined?null:c.blocks[i]};
const ground=(x,y)=>{const c=all(),g=c?c.under[key(x,y)]:undefined;return g===undefined?null:g};
// where units stand: beside a side wall they keep clear of it (world units)
let NK=null,NUDGE=new Map();
function nudge(x,y){const c=map();if(!c)return[0,0];if(NK!==c){NK=c;NUDGE.clear()}const k=key(x,y);let r=NUDGE.get(k);if(r)return r;const u=(x+.5*(y&1))*S3,v=y*1.5,own=block(x,y);r=[0,0];
  for(const b of c.blocks){if(b===own){for(const e of edges(b)){const o=-off(e,u,v);if(o<.6){r[0]-=e.n[0]*(.6-o);r[1]-=e.n[1]*(.6-o)}}continue}if(own)continue;const [e,d]=beyond(b,u,v);if(d<.62&&d>0){r[0]+=e.n[0]*(.62-d);r[1]+=e.n[1]*(.62-d)}}
  NUDGE.set(k,r);return r}
// how a point outside a block stands to it, seen from the camera: 1 in front (it may cover the block), -1 behind (the block may cover it),
// 0 beside it, -2 past two walls at once, so that neither can cover the other
function rel(b,u,v,way){let f=0,a=0;for(const e of edges(b))if(off(e,u,v)>0){const w=way(e);if(w>0)f=1;else if(w<0)a=1}return f&&a?-2:f?1:a?-1:0}
// paint order for a view angle: tiles by depth where they can overlap; blocks against tiles and each other by the wall that parts them
let OK='',OA=null,ORDER=null,ORDER_LOOPS=0;
function items(tiles,th){const c=all();if(!c)return tiles;const id=MAPKEY+'|'+Math.round(th*2);if(id===OK&&ORDER&&OA===c)return ORDER;OA=c;
  const T=th*Math.PI/180,co=Math.cos(T),si=Math.sin(T),rx=(u,v)=>u*co-v*si,ry=(u,v)=>u*si+v*co,front=e=>ry(e.n[0],e.n[1])>-1e-6,way=e=>{const q=ry(e.n[0],e.n[1]);return q>1e-6?1:q<-1e-6?-1:0};
  const L=[],first=[]; // first: bare ground under and beside the buildings, laid before anything else
  for(const t of tiles){const b=solid(t.x,t.y);if(b&&b.room){first.push({...t,under:true,cut:c.blocks.filter(q=>q.room).flatMap(q=>LOFM.upright||q.room.side==='right'?[ROOMS.inner(q)]:[ROOMS.inner(q),ROOMS.rim(q)])});continue}if(b){if(b.prop&&b.prop!=='pool')L.push({t:{...t,under:true},k:0,own:b,x:rx(t.wx,t.wy),y:ry(t.wx,t.wy)});else first.push({...t,under:true});L.push({t:{...t,roof:b},k:2,b,x:0,y:ry(t.wx,t.wy)});continue}
    const near=c.blocks.filter(q=>!q.prop||q.prop==='pool').map(q=>[q,beyond(q,t.wx,t.wy)]).filter(([q,[e,d]])=>d<1.05&&front(e));
    if(near.length)first.push({...t,under:true});
    L.push({t:{...t,cut:near.length?near.map(([,[e]])=>e):null,fit:LOFM.scene?null:near.map(([q])=>q).filter(q=>q.room)},k:0,real:1,x:rx(t.wx,t.wy),y:ry(t.wx,t.wy)})}
  for(const b of c.blocks)L.push({t:{block:b,x:-9,y:-9,depth:Math.max(...b.poly.map(p=>ry(p[0]-CEN.x,p[1]-CEN.y)))},k:1,b,y:Math.max(...b.tiles.map(([x,y])=>ry((x+.5*(y&1))*S3,y*1.5)))});
  for(const q of L)if(q.k===1)q.pile=L.find(t=>t.own===q.b)||null;
  const n=L.length,out=L.map(()=>[]),need=new Array(n).fill(0),link=(a,b)=>{out[a].push(b);need[b]++};
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const A=L[i],B=L[j];
    if(A.k===0&&B.k===0){if(Math.abs(A.x-B.x)<1.75){if(Math.abs(A.y-B.y)>1e-4)A.y<B.y?link(i,j):link(j,i);else if(window.EDGES){const d=EDGES.lean(A.t,B.t,th);d>0?link(i,j):d<0&&link(j,i)}}}
    else if(A.k===1&&B.k===1&&(A.pile||B.pile)){if(A.pile&&B.pile){if(Math.abs(A.pile.x-B.pile.x)<1.75&&Math.abs(A.pile.y-B.pile.y)>1e-4)A.pile.y<B.pile.y?link(i,j):link(j,i)}
      else{const [q,p,qi,pi]=A.pile?[B,A,j,i]:[A,B,i,j],s=rel(q.b,p.pile.t.wx,p.pile.t.wy,way);s>=0?link(qi,pi):s===-1&&link(pi,qi)}}
    else if(A.k===1&&B.k===1){const s=new Set();for(const e of edges(A.b))if(B.b.poly.every(p=>off(e,...p)>-.02))s.add(way(e));for(const e of edges(B.b))if(A.b.poly.every(p=>off(e,...p)>-.02))s.add(-way(e));
      s.has(1)&&!s.has(-1)?link(i,j):s.has(-1)&&!s.has(1)&&link(j,i)}
    else if(A.k===2||B.k===2){const [r,o,ri,oi]=A.k===2?[A,B,i,j]:[B,A,j,i];if(o.k===1&&o.b===r.b)link(oi,ri);else if(o.k===2&&o.b===r.b)o.y<r.y?link(oi,ri):o.y>r.y?link(ri,oi):0;}
    else{const [q,t,qi,ti]=A.k===1?[A,B,i,j]:[B,A,j,i];if(t.own===q.b){link(ti,qi);continue}if(q.pile){if(Math.abs(q.pile.x-t.x)<1.75&&Math.abs(q.pile.y-t.y)>1e-4)t.y<q.pile.y?link(ti,qi):link(qi,ti);continue} // a pile comes where the hex it stands on does
      const s=rel(q.b,t.t.wx,t.t.wy,way);s>=0?link(qi,ti):s===-1&&link(ti,qi)}}
  // roof hexes come straight after their block: whatever must follow the block follows them too
  for(let i=0;i<n;i++)if(L[i].k===2){const q=L.findIndex(a=>a.k===1&&a.b===L[i].b);for(const j of out[q])if(L[j].k!==2)link(i,j)}
  const done=new Array(n).fill(false),res=[];
  for(let s=0;s<n;s++){let m=-1;for(let i=0;i<n;i++)if(!done[i]&&need[i]===0&&(m<0||L[i].y<L[m].y))m=i;if(m<0){ORDER_LOOPS++;for(let i=0;i<n;i++)if(!done[i]&&(m<0||need[i]<need[m]||need[i]===need[m]&&L[i].y<L[m].y))m=i}done[m]=true;need[m]=-1e6;res.push(L[m].t);for(const j of out[m])need[j]--}
  OK=id;return ORDER=first.concat(res)}
const gAt=(u,v)=>{const y=Math.round(v/1.5),x=Math.round(u/S3-.5*(y&1));return x<0||y<0||x>=W||y>=H||VOID.has(x+','+y)?null:HT[y][x]-(WATER.has(x+','+y)?WATER_LIP:0)};
// on a map with water the land is drawn WATER_LIP higher (index.html), so buildings, piles and gates are lifted with it (2026-12-25: whatever stood on a wall
// floated above it). Stairs reckon with it themselves (stairs.js). lifted(): the same view, that much higher; rise(): what to add to a block's own heights
const rise=b=>WATER.size&&!(b&&b.stair)?WATER_LIP:0,lifted=(b,E)=>{const z=rise(b)*E.LV*E.R;if(!z||E.lift===b.i)return E;const p=E.P2;return Object.assign({},E,{lift:b.i,P2:(u,v,h)=>p(u,v,h+z)})};
function box(b,E){E=lifted(b,E);const L=E.LV,Q=[];for(const [u,v] of b.poly)for(const z of [0,b.hi+(b.stair?1:b.prop?2.4:.3+(b.hood||b.nave||[0])[0])])Q.push(E.P2(u,v,z*L*E.R));const xs=Q.map(q=>q[0]),ys=Q.map(q=>q[1]),m=E.R*1.6;return[Math.min(...xs)-m,Math.min(...ys)-m,Math.max(...xs)+m,Math.max(...ys)+m*.6]}
// the block's picture, painted once a view and stamped
function draw(b,E){E=lifted(b,E);const k=E.key+'|'+LAMPLIT+'|'+ROOMS.loaded()+'|'+P.arrived()+'|'+Object.values(IMG).filter(i=>i.ok).length;if(k!==CKEY){CKEY=k;CACHE.clear()}
  const B=box(b,E),dpr=E.dpr,ox=Math.floor(B[0]*dpr)/dpr,oy=Math.floor(B[1]*dpr)/dpr;let c=CACHE.get(b.i);
  if(!c){c=document.createElement('canvas');c.width=Math.max(1,Math.ceil((B[2]-ox)*dpr)+2);c.height=Math.max(1,Math.ceil((B[3]-oy)*dpr)+2);const g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,-ox*dpr,-oy*dpr);paint(b,{...E,g,wx:0,wy:0,d:0,s:1,oy:0,gx:0,gy:0});CACHE.set(b.i,c)}
  E.g.drawImage(c,ox,oy,c.width/dpr,c.height/dpr)}
// the outline of its roof on the screen (for clipping what lies on it)
function roofPath(b,E){E=lifted(b,E);const L=E.LV*E.R;if(b.stair||b.prop){const g=E.g;g.beginPath();b.poly.map(([u,v])=>E.P2(u,v,b.z(v,u)*L)).forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();return}const at=(u,v)=>E.P2(u,v,b.z(v)*L),V=b.kind==='gable'?[b.v0,b.vm,b.v1]:[b.v0,b.v1];const g=E.g;g.beginPath();[...V.map(v=>at(b.right(v),v)),...V.slice().reverse().map(v=>at(b.left(v),v))].forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath()}
// a heap to climb (user, 2026-12-24): every level of it another material, and on top crates and barrels to stand on, their lids at the block's height.
// Real geometry, so it turns with the board; everything stays inside the block's outline.
// the painted crate stacks and the handcart (user, 2026-12-25): the middle of what touches the ground goes on the middle of the hex, whichever way they are seen.
// foot and lid: pixels of each view (front bottom-left, straight left, top-left) of the ground's middle and of where a unit's feet go; s: hex units to a pixel
const PILE={crates_a:{s:.0057,foot:[[171,217],[170,191],[186,200]],lid:[[161,39],[208,25],[228,68]]},crates_b:{s:.0057,foot:[[162,215],[160,188],[173,195]],lid:[[177,35],[230,22],[212,63]]},handcart:{s:.0084,foot:[[245,258],[252,280],[254,265]],lid:[[244,118],[252,124],[256,122]]}},wayOf=(x,y)=>window.GAME_BIG?Math.floor(GAME_BIG.rnd(x,y,5)*6):2,pileOf=(k,x,y)=>k==='cart'?'handcart':(x*5+y*3)%2?'crates_a':'crates_b';
const pile=(E,n,K,u,v,z,x,y)=>{const D=PILE[n],m=P.strip(n);return!!m&&P.stamp(E,n,wayOf(x,y),K.P([u,v,z]),D.s*(E.top?.75:1),D.foot.map(q=>[q[0]-m.width/6,q[1]-P.TURN[n]*m.height]))};
// where a unit on a pile stands off the middle of its hex, so that its feet are on the lid: world units
function lid(x,y,rot,th){const b=solid(x,y);if(!b||!b.heap&&b.prop!=='crates'&&b.prop!=='cart')return null;const D=PILE[pileOf(b.prop,x,y)],[i,fl]=P.viewOf({rot,th},wayOf(x,y)),dx=(D.lid[i][0]-D.foot[i][0])*D.s*(fl?-1:1),dy=(D.lid[i][1]-D.foot[i][1])*D.s+(b.heap?1:b.hi-b.lo)*LV_ISO,a=-th*Math.PI/180,ry=dy/.6;return[dx*Math.cos(a)-ry*Math.sin(a),dx*Math.sin(a)+ry*Math.cos(a)]}
function thing(b,E,K,at){const [u,v]=b.at,L=E.LV,lo=b.lo*L,hi=b.hi*L;
  if(b.prop==='pool'){P.stamp(E,'fountain',2,K.P([u,v,lo]),P.TALL.fountain*P.POOL*(E.top?.9:1)/272);return}
  if(E.top)K.flat(Array.from({length:14},(_,i)=>[u+Math.cos(i*Math.PI/7)*.95,v+.1+Math.sin(i*Math.PI/7)*.9,lo+.01]),'rgba(0,0,0,.3)');
  pile(E,pileOf(b.prop,b.x,b.y),K,u,v,lo,b.x,b.y)}
const LAYER=['ash','logs','siding','brick'];
function heap(b,E,K,at){const L=E.LV,[x,y]=b.tiles[0],base=ground(x,y),mu=(x+.5*(y&1))*S3,mv=y*1.5,H=b.hi,n=Math.max(1,Math.round(H-base)),floor=H-1,seed=(x*7+y*13)%4,P4=k=>b.poly.map(([u,v])=>[mu+(u-mu)*k,mv+(v-mv)*k]);
  if(!E.top)for(let i=0;i<n-1;i++){const Q=P4(i%2?.9:.98),z0=i?floor-(n-1-i):base,z1=floor-(n-2-i);K.solid([0,1,2,3].map(j=>{const p=Q[j],q=Q[(j+1)%4];return[at(...p,z0),at(...q,z0),at(...q,z1),at(...p,z1)]}).concat([Q.map(p=>at(...p,z1))]),LAYER[i%4],{top:'deck',line:DARK})}
  if(E.top)K.face(P4(1).map(p=>at(...p,floor)),'deck',[0,0,1],{line:DARK});
  if(P.strip('crates_a')&&P.strip('crates_b')){pile(E,pileOf('crates',x,y),K,mu,mv,floor*L,x,y);return}
  // until the pictures have loaded. Each thing: across the row, up the lean, half size, turn, kind (0 and 1 crates, 2 a barrel)
  const T=[[[-.41,.36,.38,.05,0],[.41,.36,.36,-.08,2],[-.41,-.36,.36,0,2],[.41,-.36,.38,.06,1]],[[-.4,.35,.37,0,2],[.41,.35,.38,.07,1],[0,-.37,.37,-.03,0,.74]],[[-.4,.36,.38,-.06,1],[.42,.36,.38,.04,0],[-.4,-.36,.38,.05,0],[.42,-.36,.36,0,2]],[[0,.37,.37,.03,1,.74],[-.41,-.36,.36,0,2],[.41,-.36,.38,-.05,1]]][seed]
    .map(([a,c,r,w,k,q])=>({u:mu+a-c*S3/3,v:mv+c,r,w,k,q:q||r})),T0=E.th*Math.PI/180,z0=floor*L,z1=H*L;
  T.sort((p,q)=>p.u*Math.sin(T0)+p.v*Math.cos(T0)-q.u*Math.sin(T0)-q.v*Math.cos(T0));
  for(const {u,v,r,w,k,q:hw} of T){
    if(k===2){const m=(z0+z1)/2;K.frustum(u,v,z0,m,r*.86,r,12,'cask',{open:1,line:0});K.frustum(u,v,m,z1,r,r*.86,12,'cask',{line:0});for(const z of [.2,.8]){const a=z0+(z1-z0)*z,R0=r*(.93);K.frustum(u,v,a-.035,a+.035,R0+.02,R0+.02,12,'iron',{open:1,line:0})}
      const N=14,ring=Array.from({length:N},(_,i)=>[u+Math.cos(i*2*Math.PI/N)*r*.84,v+Math.sin(i*2*Math.PI/N)*r*.84,z1+.005]);for(let i=0;i<N;i++)K.line(ring[i],ring[(i+1)%N],'#2a2430',.045)}
    else{const m=k?'crate2':'crate',tr=k?'crate':'crate2',hd=r*.93,c=Math.cos(w),q=Math.sin(w),pt=(a,o,z)=>[u+a*c-o*q,v+a*q+o*c,z];K.box(u,v,z0,z1,hw,hd,w,m,{line:DARK}); // a boarded box, battens round each face and across it
      const e=.075,frame=(f,N,l)=>{for(const [a0,a1,b0,b1] of [[-1,1,0,e],[-1,1,1-e,1],[-1,-1+2*e/l,0,1],[1-2*e/l,1,0,1]])K.face([f(a0,b0),f(a1,b0),f(a1,b1),f(a0,b1)],tr,N,{line:DARK})},zz=t=>z0+(z1-z0)*t;
      if(!E.top)for(const [nx,ny] of [[0,1],[0,-1],[1,0],[-1,0]]){const N=[nx*c-ny*q,nx*q+ny*c,0];if(K.facing(N)<.02)continue;const l=nx?hd:hw,f=(a,t)=>nx?pt(nx*(hw+.012),a*hd,zz(t)):pt(a*hw,ny*(hd+.012),zz(t));
        if(hw>r&&!nx)K.face([f(-e/l,0),f(e/l,0),f(e/l,1),f(-e/l,1)],tr,N,{line:DARK});const d=e/l;K.face([f(-.9,.06),f(-.9+3*d,.06),f(.9,.94),f(.9-3*d,.94)],tr,N,{line:DARK});frame(f,N,l)}
      for(const [a0,a1,o0,o1] of [[-hw,hw,-hd,-hd+e],[-hw,hw,hd-e,hd],[-hw,-hw+e,-hd,hd],[hw-e,hw,-hd,hd]])K.face([pt(a0,o0,z1+.006),pt(a1,o0,z1+.006),pt(a1,o1,z1+.006),pt(a0,o1,z1+.006)],tr,[0,0,1],{line:DARK})}}
}
function paint(b,E){const K=P.pen(E),g=E.g,L=E.LV,at=(u,v,z)=>[u,v,z*L];if(b.prop)return thing(b,E,K,at);if(b.stair)return STAIRS.paint(b,E,K);if(b.heap)return heap(b,E,K,at);if(b.room)return ROOMS.wall(b,E,K);const mid0=b.poly.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]);
  const base0=b.pier?-rise(b):Math.min(...b.tiles.map(([x,y])=>ground(x,y))); // a pier stands in the water
  const pic=(nm,A,Bq,C)=>{const i=img(nm);if(!i)return;const [a,q,c]=[A,Bq,C].map(K.P);g.save();g.imageSmoothingQuality='high';g.transform((q[0]-a[0])/i.width,(q[1]-a[1])/i.width,(c[0]-a[0])/i.height,(c[1]-a[1])/i.height,a[0],a[1]);g.drawImage(i,0,0);g.restore()};
  const walls=E.top?[]:edges(b).map(e=>({e,y:K.facing([e.n[0],e.n[1],0])})).filter(w=>w.y>.02).sort((a,c)=>a.y-c.y);
  for(const {e} of walls){const base=b.footed&&e.n[1]<.9?Math.max(...b.tiles.map(([x,y])=>ground(x,y))):base0; // footed: only its front stands on the lower ground there
    const n=[e.n[0],e.n[1],0],flip=true,A=e.q,D=e.p,len=e.len,pt=(s,z,o=0)=>at(A[0]+(D[0]-A[0])*s+n[0]*o,A[1]+(D[1]-A[1])*s+n[1]*o,z),pv=s=>A[1]+(D[1]-A[1])*s,top=s=>b.z(Math.max(b.v0,Math.min(b.v1,pv(s)))),
      out=s=>gAt(A[0]+(D[0]-A[0])*s+n[0]*.8,A[1]+(D[1]-A[1])*s+n[1]*.8);
    const br=b.kind==='gable'&&Math.abs(A[1]-D[1])>1?[0,.5,1]:[0,1],prof=br.map(s=>[s,top(s)]),minTop=Math.min(...prof.map(r=>r[1])),og=[.08,.25,.42,.58,.75,.92].map(out).filter(h=>h!==null&&h<minTop-.4),floor=og.length?Math.max(base,Math.min(...og)):base,tall=minTop-floor;
    const two=b.up&&tall>=3.1,mid=two?floor+Math.min(2.4,tall-1.35):null,face=(s0,s1,a,c,m,o)=>K.face([pt(s0,a,o),pt(s1,a,o),pt(s1,c,o),pt(s0,c,o)],m,n,{line:0});
    K.face([pt(0,base),pt(1,base),...prof.slice().reverse().map(([s,z])=>pt(s,z))],two?b.up:b.low,n);
    const wet=[.08,.25,.42,.58,.75,.92].map(s=>[A[0]+(D[0]-A[0])*s+n[0]*.8,A[1]+(D[1]-A[1])*s+n[1]*.8]).filter(([u,v])=>{const y=Math.round(v/1.5);return WATER.has(Math.round(u/S3-.5*(y&1))+','+y)}).map(q=>gAt(...q)).filter(h=>h!==null&&h<base-.1);
    if(wet.length)face(0,1,Math.min(...wet),base,'ash',.01); // at the water's edge its stone foundation goes down into the water
    if(two){face(0,1,base,mid,b.low,.01);K.face([pt(0,mid-.09,.12),pt(1,mid-.09,.12),pt(1,mid+.07,.12),pt(0,mid+.07,.12)],'logs',n,{line:DARK})}
    if(og.length||b.low!=='logs'){face(0,1,base,floor+.2,'ash',.07);K.line(pt(0,floor+.2,.08),pt(1,floor+.2,.08),'rgba(240,228,198,.55)',.035)} // a stone footing standing proud of the wall (not under the end of a log wall at the board's rim)
    if(b.gothic&&window.PALACE){PALACE.wall(b,E,K,{e,n,A,D,len,floor:b.gothic==='tower'?base:floor,minTop,out,lit:LAMPLIT||0});continue}
    const beam=(s,a,c,x=.085)=>K.face([pt(s-x/len,a,.05),pt(s+x/len,a,.05),pt(s+x/len,c,.05),pt(s-x/len,c,.05)],'logs',n,{line:DARK}),bar=(z,x=.07)=>K.face([pt(0,z-x,.05),pt(1,z-x,.05),pt(1,z+x,.05),pt(0,z+x,.05)],'logs',n,{line:DARK});
    const bays=Math.max(1,Math.round(len/1.75));
    if(b.beam){const a=two?mid:floor+.2;for(let i=0;i<=bays;i++){const q=.085/len;beam(Math.min(1-q,Math.max(q,i/bays)),a,top(i/bays)-.02)}bar(minTop-.09);if(!two)bar(floor+.25);
      if(br.length>2){K.limb(pt(.22,minTop,.06),pt(.5,top(.5)-.1,.06),.12,.12,'logs');K.limb(pt(.78,minTop,.06),pt(.5,top(.5)-.1,.06),.12,.12,'logs')}
      for(let z=a+2.35;z<minTop-.8;z+=2.35)bar(z)}
    const show=(nm,s,w,a,c)=>{const q=[pt(s-w/2/len,c,.08),pt(s+w/2/len,c,.08),pt(s-w/2/len,a,.08)];pic(nm,...q);if(LAMPLIT&&nm===b.win){const x=w*.3/len,z=(c-a)*.16;K.flat([pt(s-x,a+z,.1),pt(s+x,a+z,.1),pt(s+x,c-z,.1),pt(s-x,c-z,.1)],`rgba(255,190,84,${.62*LAMPLIT})`)}};
    if(b.gate&&Math.abs(n[0])<.2){const f=out(.5);if(f!==null){show('arch_door',.5,1.5,f,f+2.6)}continue}
    const south=e.n[1]>.9,di=south&&b.door&&tall>2.1?Math.max(0,Math.min(bays-1,Math.floor(b.at*bays))):-1,ww=b.win==='shutters'?1.4:b.win==='arch_window'?1:.92,wh=(b.win==='arch_window'?1.45:1.12)/L;
    if(south&&b.rose){const c=pt(.5,b.hi-1.1,.1),ring=(r,o)=>Array.from({length:28},(_,i)=>{const a=i/14*Math.PI;return[c[0]+Math.cos(a)*r,c[1]+n[1]*o,c[2]+Math.sin(a)*r]}),q=(a,r,o)=>[c[0]+Math.cos(a)*r,c[1]+n[1]*o,c[2]+Math.sin(a)*r]; // the round window over the door
      K.flat(ring(1.22,0),'#efe4c2','#8a734a',.07);K.flat(ring(1.02,.01),'#2f4358','#8a734a',.05);for(let i=0;i<8;i++){const a=i*Math.PI/4;K.flat(Array.from({length:12},(_,j)=>{const m=q(a,.66,.02),w=j/6*Math.PI;return[m[0]+Math.cos(w)*.22,m[1],m[2]+Math.sin(w)*.22]}),['#8d6f9e','#6f8fb0','#c49a58','#6f9c86'][i%4],'#efe4c2',.05);K.line(q(a+Math.PI/8,.24,.02),q(a+Math.PI/8,1.02,.02),'#efe4c2',.06)}K.flat(ring(.26,.03),'#d9a43a','#efe4c2',.06)}
    if(south&&b.drape){const w=.62,z=minTop-1.1,e=z-b.drape,x=(d,h)=>{const p=pt(.5,h,.12);return[p[0]+d,p[1],p[2]]};K.flat([x(-w,z),x(w,z),x(w,e),x(0,e+.55),x(-w,e)],'#2b3a55','#d9a43a',.1);K.line(x(-w-.15,z),x(w+.15,z),'#3a2a14',.1)} // a long cloth down the tower
    for(let i=0;i<bays;i++){const s=(i+.5)/bays,o=out(s),f=o===null?floor:Math.max(base,o),T=top(s);let z=f;
      if(i===di&&T-f>2.15){K.box(...(q=>[q[0],q[1]])(pt(s,f,.22)),f*L,f*L+.14,.62,.22,Math.atan2(n[0],n[1])*-1,'stone');show(b.door,s,1.35,f+.1,f+.1+2.3/L);z=f+2.3}
      else if(b.awn&&south&&i===(di+1)%bays&&T-f>2.2){const a=f+1.95,s0=s-.46/bays,s1=s+.46/bays;show(b.win,s,ww,f+.7,f+.7+wh);for(let q=0;q<6;q++){const q0=s0+(s1-s0)*q/6,q1=s0+(s1-s0)*(q+1)/6;K.flat([pt(q0,a,.05),pt(q1,a,.05),pt(q1,a-.4,.8),pt(q0,a-.4,.8)],q%2?'#e9dcb8':b.awn,'rgba(30,10,8,.5)',.02)}z=f+2.3}
      if(!b.win||south&&(b.rose&&i===(bays-1)/2||b.drape&&i===(bays-1)/2))continue;for(let a=z===f?f+.95:z+.25;a+wh<T-.22;a+=2.35){if(two&&a<mid+.15&&a+wh>mid-.12)a=mid+.25;if(a+wh>=T-.2)break;show(b.win,s,Math.min(ww,len/bays*.8),a,a+wh)}}
    if(b.sign&&south){const s=(di+1)/bays,z=floor+2.7,q=pt(s,z,.05),r=pt(s,z,.75);K.line(q,r,'#26201c',.05);const c=pt(s,z-.32,.45);K.box(c[0],c[1],c[2]-.26,c[2]+.2,.05,.26,0,'planks');K.dot([c[0]+.06,c[1],c[2]-.02],.12,'#d8ac3c')}
    // a banner on a bracket, square to the wall: the painted one, laid on its own plane
    if(b.hang===undefined)b.hang=b.door&&!b.gate?(b.tiles[0][0]*5+b.tiles[0][1]*3+b.i)%7:9;
    if(south&&b.hang<4&&tall>2.7){const s=(di>bays/2?.35:bays-.35)/bays,z=Math.min(floor+3.6,minTop-.25),o=1.45,nm='hang_'+(LOFM.hang||['sun','spears','oak','stripes'][b.hang]);pic(nm,pt(s,z,o),pt(s,z,0),pt(s,z-o*.92/L,o))}
    if(b.cloth&&south){const z=minTop-.12;for(const [s0,s1,dz,c] of [[.1,.24,1.1,b.cloth],[.42,.58,1.35,'#c9a24a'],[.76,.9,1.1,b.cloth]])K.flat([pt(s0,z,.12),pt(s1,z,.12),pt(s1,z-dz,.14),pt((s0+s1)/2,z-dz+.18,.14),pt(s0,z-dz,.14)],c,'rgba(20,8,6,.7)',.03)}
  }
  // the roof: its planes reach out over lower ground
  const low=(u,v)=>{const h=gAt(u,v);return h!==null&&h<b.lo-.9},vm=b.vm,eS=low(...[b.left(b.v1)*.5+b.right(b.v1)*.5,b.v1+.6])?.36:0,eN=low(b.left(b.v0)*.5+b.right(b.v0)*.5,b.v0-.6)?.36:0,eL=low(b.left(vm)-.7,vm)?.24:0,eR=low(b.right(vm)+.7,vm)?.24:0,zx=v=>{const k=.5/1.5;return v>b.v1?b.z(b.v1)-(b.kind==='n'?-k:k)*(v-b.v1):v<b.v0?b.z(b.v0)-(b.kind==='s'?-k:k)*(b.v0-v):b.z(v)};
  if(b.nave){ // a steep roof whose ridge runs from front to back, a gable at either end
    const [up,m]=b.nave,Z=(b.hi)*L,[lb,rb,rf,lf]=b.poly,mid=(p,q)=>[(p[0]+q[0])/2,(p[1]+q[1])/2],B0=mid(lb,rb),F0=mid(lf,rf),T=(b.hi+up)*L,wide=Math.hypot(rb[0]-lb[0],rb[1]-lb[1]),out=(p,c)=>[p[0]+(p[0]-c[0])*.07,p[1]+(p[1]-c[1])*.07],nr=(p,q)=>{const d=Math.hypot(q[0]-p[0],q[1]-p[1]);return[(q[1]-p[1])/d,-(q[0]-p[0])/d]};
    const F=[];for(const [a,c,s] of [[lb,lf,-1],[rb,rf,1]]){let n=nr(a,c);if((n[0]*(rb[0]-lb[0])+n[1]*(rb[1]-lb[1]))*s<0)n=[-n[0],-n[1]];const A=out(a,B0),C=out(c,F0),zz=Z-up*L*.07;F.push([[n[0]*up*L,n[1]*up*L,wide/2],[[...A,zz],[...C,zz],[...F0,T],[...B0,T]],m])}
    for(const [p,q,t,s] of [[lb,rb,B0,-1],[lf,rf,F0,1]])F.push([[0,s,0],[[...p,Z],[...q,Z],[...t,T]],b.low]);
    F.sort((p,q)=>K.facing(p[0])-K.facing(q[0])).forEach(([n,Q,m])=>{K.face(Q,m,n,{line:DARK});if(b.gothic&&n[1]===1&&n[0]===0&&K.facing(n)>.02&&!E.top)PALACE.gable(b,E,K,lf[0]<rf[0]?lf:rf,lf[0]<rf[0]?rf:lf,up)});K.limb([...B0,T+.04],[...F0,T+.04],.13,.13,m);K.line([...F0,T],[...F0,T+.7],'#5a4a28',.09);K.dot([...F0,T+.75],.14,'#e2b24c');return}
  if(b.hood){const ps=b.gothic==='pier'?.55:1,lean=b.gothic==='tower'?-.16:b.gothic==='pier'?-.2:.14,[up,m]=b.hood,q=b.poly.map(([u,v])=>{const c=b.poly.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]);return[u+(u-c[0])*lean,v+(v-c[1])*lean,(b.hi-.05)*L]}),c=b.poly.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]),T=[c[0],c[1],(b.hi+up)*L],T0=E.th*Math.PI/180,deep=p=>p[0]*Math.sin(T0)+p[1]*Math.cos(T0),pins=lean<0?PALACE.corners(b).sort((a,d)=>deep(a)-deep(d)):[]; // a pointed hood on four sides
    if(pins.length){K.face(b.poly.map(([u,v])=>at(u,v,b.hi)),'ctop',[0,0,1],{line:DARK});for(const p of pins)if(deep(p)<deep(c)-.1)PALACE.pinnacle(K,p[0],p[1],b.hi,L,ps)} // a walk round the spire, a pinnacle at each corner
    q.map((p,i)=>{const r=q[(i+1)%4],N=[r[1]-p[1],p[0]-r[0],0],w=Math.hypot(...N);return{p,r,n:[N[0]/w,N[1]/w,.5]}}).sort((a,d)=>K.facing(a.n)-K.facing(d.n)).forEach(({p,r,n})=>K.face([p,r,T],m,n,{line:DARK}));
    K.line(T,[T[0],T[1],T[2]+.55],'#5a4a28',.08);K.dot([T[0],T[1],T[2]+.6],.13,'#e2b24c');for(const p of pins)if(deep(p)>=deep(c)-.1)PALACE.pinnacle(K,p[0],p[1],b.hi,L,ps);return}
  if(b.kind==='flat'){const Z=b.poly.map(([u,v])=>at(u,v,b.hi+.01));K.face(Z,b.m,[0,0,1],{line:DARK});if(b.gothic==='post'){PALACE.cap(K,b,L);return}
    const lip=b.crenel?.2:.1,wt=LOFM.gate&&LOFM.gate.winch,wq=wt&&[(wt[0]+.5*(wt[1]&1))*S3,wt[1]*1.5];/* no battlements where the winch stands */for(let i=0;i<4;i++){const A=b.poly[i],C=b.poly[(i+1)%4],e=edges(b)[i],o=low((A[0]+C[0])/2+e.n[0]*.8,(A[1]+C[1])/2+e.n[1]*.8)||gAt((A[0]+C[0])/2+e.n[0]*.8,(A[1]+C[1])/2+e.n[1]*.8)===null;
      if(b.crenel){const m=Math.max(2,Math.round(e.len/.62));for(let q=0;q<m;q++){const s=(q+.5)/m;if(q%2)continue;const u=A[0]+(C[0]-A[0])*s-e.n[0]*.09,v=A[1]+(C[1]-A[1])*s-e.n[1]*.09;if(wq&&Math.abs(u-wq[0])<1.05&&Math.abs(v-wq[1])<1)continue;K.box(u,v,b.hi*L,b.hi*L+.42,e.len/m/2,.11,Math.atan2(C[1]-A[1],C[0]-A[0]),'ash')}}
      else if(o){K.line(at(A[0],A[1],b.hi+.03),at(C[0],C[1],b.hi+.03),'#3a3026',.16);K.line(at(A[0],A[1],b.hi+.05),at(C[0],C[1],b.hi+.05),b.m==='ash'||b.m==='dash'||b.m==='ctop'?'#cbbf9f':'#8a6238',lip)}}}
  else{const V=b.kind==='gable'?[[b.v0-eN,vm],[vm,b.v1+eS]]:[[b.v0-eN,b.v1+eS]],k=.5/1.5*L;
    for(const [va,vb] of V){const dz=(zx(vb)-zx(va))/(vb-va)*L,n=[0,-dz,1],Q=[[b.left(va)-eL,va],[b.right(va)+eR,va],[b.right(vb)+eR,vb],[b.left(vb)-eL,vb]].map(([u,v])=>[u,v,zx(v)]),TK=.12;
      for(let i=0;i<4;i++){const A=Q[i],C=Q[(i+1)%4];if(b.kind==='gable'&&Math.abs(A[1]-vm)<.01&&Math.abs(C[1]-vm)<.01)continue;const nn=[C[1]-A[1],-(C[0]-A[0]),0];if(K.facing(nn)>.02)K.face([at(A[0],A[1],A[2]-TK),at(C[0],C[1],C[2]-TK),at(C[0],C[1],C[2]+.05),at(A[0],A[1],A[2]+.05)],b.m==='rthat'?'rthat':'logs',nn,{line:DARK})}
      if(K.facing(n)>.02)K.face(Q.map(q=>at(q[0],q[1],q[2]+.02)),b.m,n,{line:DARK})}
    if(b.kind==='gable')K.limb(at(b.left(vm)-eL,vm,b.hi+.06),at(b.right(vm)+eR,vm,b.hi+.06),.18,.18,b.m)}
}
// the doors of a siege gate: two leaves hung across the lane, in line with the front of the walls beside it
function gate(T,H,E,h){E=lifted({i:'gate'},E);const L=E.LV,look=(LOFM.gate||{}).look,K=P.pen(E),[a,z]=[T[0],T[T.length-1]],X=([x,y])=>(x+.5*(y&1))*S3,v=a[1]*1.5+.7,u0=X(a)-S3/2-.42,u1=X(z)+S3/2-.42,um=(u0+u1)/2,z0=(h=HT[a[1]][a[0]])*L,z1=(h+H)*L; // one height, whichever of the tiles beside it is being painted
  if(look){const back=K.facing([0,1,0])<.02,i=img('gate_'+look+(back?'_back':'_front'));if(i){const [a,q,c]=(back?[[u1,v,z1],[u0,v,z1],[u1,v,z0]]:[[u0,v,z1],[u1,v,z1],[u0,v,z0]]).map(K.P),g=E.g;
    K.flat([[u0,v-.25,z0],[u1,v-.25,z0],[u1,v+.25,z0],[u0,v+.25,z0]],'rgba(0,0,0,.35)');g.save();g.imageSmoothingQuality='high';g.transform((q[0]-a[0])/i.width,(q[1]-a[1])/i.width,(c[0]-a[0])/i.height,(c[1]-a[1])/i.height,a[0],a[1]);g.drawImage(i,0,0);g.restore();K.box((u0+u1)/2,v,z1,z1+.16,(u1-u0)/2,.14,0,'logs',{line:DARK});return}}
  for(const n of [[0,1,0],[0,-1,0]]){if(K.facing(n)<.02)continue;const o=n[1]*.07,q=(s,t,d=0)=>[u0+(u1-u0)*s,v+o+n[1]*d,z0+(z1-z0)*t];
    for(const [s0,s1] of [[0,.497],[.503,1]]){K.face([q(s0,0),q(s1,0),q(s1,1),q(s0,1)],'planks',n,{line:DARK});
      for(const t of [.14,.5,.84])K.face([q(s0,t-.035,.03),q(s1,t-.035,.03),q(s1,t+.035,.03),q(s0,t+.035,.03)],'iron',n,{line:DARK});
      for(const t of [.14,.5,.84])for(let i=0;i<4;i++)K.dot(q(s0+(s1-s0)*(i+.5)/4,t,.05),.045,'#c9a24a')}
    K.dot(q(.44,.4,.06),.09,'#c9a24a');K.dot(q(.56,.4,.06),.09,'#c9a24a')}
  K.box((u0+u1)/2,v,z1,z1+.16,(u1-u0)/2,.14,0,'logs',{line:DARK})}
window.CITY={gate,rise,loaded:()=>Object.values(IMG).filter(i=>i.ok).length,loops:()=>ORDER_LOOPS,on:()=>!!map(),items,block,ground,nudge,lid,draw,box,roofPath};
})();
