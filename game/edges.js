// Straight edges for what people built (user, 2026-12-25: "any zig zag hex issues we can reasonably fix"; design/city_maps.md): stone walls, wooden decks, bridges, paved
// terraces and quays, and the raised floors of rooms. Wherever a run of their hexes ends at a drop along one of the three hex directions, the corners along that
// edge are moved on to one line. The hexes that share a corner all move with it, so nothing gaps or overlaps. Natural ground keeps its hexes. Pictures only: no rule reads this.
(function(){
const S3=Math.sqrt(3),key=(x,y)=>x+','+y,U=(x,y)=>(x+.5*(y&1))*S3;
const ROOMS_=new Set(['hall','counting','wardhall','library','parlor','greenroom','chapel','circle']),DECK=new Set(['scaffold','barge','palisade','terrace','tower','steps','paving','field','bridge','octw','octg','veined','synodstone','synodrune','court','street','lawn']);
const NB=(x,y)=>y&1?[[x+1,y-1],[x+1,y],[x+1,y+1],[x,y+1],[x-1,y],[x,y-1]]:[[x,y-1],[x+1,y],[x,y+1],[x-1,y+1],[x-1,y],[x-1,y-1]]; // side i lies between corners i and i + 1; its outward angle is 60i - 60
const ang=d=>d*Math.PI/180,vk=(u,v)=>Math.round(u*50)+'|'+Math.round(v*50);
let A=null,AH=null,OUT=new Map();const FLAT=new Set(),WHERE=new Map(); // corners in the middle of a straight edge
function plan(){
  const out=new Map();FLAT.clear();WHERE.clear();if(!LOFM||ARENA||RAILS&&!LOFM.city||LOFM.boss||SHELL&&SHELL.rough&&!PAVE.size&&!BLDG.size)return out;
  const inside=ROOMS_.has(THEME),wallOf=(x,y)=>{const b=window.CITY&&CITY.block(x,y,1);return!!(b&&b.room)},there=(x,y)=>inb(x,y)&&!VOID.has(key(x,y))&&!wallOf(x,y),block=(x,y)=>{const b=window.CITY&&CITY.block(x,y,1);return!!b&&!(b.prop&&b.prop!=='pool')},ramp=k=>SLOPES_.has(k)&&!STAIR.has(k)&&!FLIGHT.has(k);
  const SLOPES_=new Set((LOFM.slopes||[]).map(([x,y])=>key(x,y))),z=(x,y)=>{const c=window.CITY?CITY.ground(x,y):null;return c===null?HT[y][x]:c};
  const built=(x,y)=>{const k=key(x,y);if(WATER.has(k)||ramp(k)||block(x,y))return null;if(PROPS[k]==='h')return'wall';const b=BLDG.get(k);if(b)return DECK.has(b.kind)?b.kind:null;return PAVE.has(k)||inside||THEME==='city'&&!PATH.has(k)?'floor':null};
  // side i of a built hex: 1 a drop to straighten, 0 more of the same, -1 no matter (steps or a building stand there and hide it)
  const side=(x,y,i,kind)=>{const [a,b]=NB(x,y)[i];if(!there(a,b))return kind==='wall'?1:rims?-1:0;const k=key(a,b);if(STAIR.has(k)||FLIGHT.has(k)||block(a,b))return -1;if(ramp(k))return 0;
    if(kind==='bridge')return BLDG.get(k)&&BLDG.get(k).kind==='bridge'?0:WATER.has(k)||z(x,y)-z(a,b)>=.4?1:-1;if(WATER.has(k))return 1;return z(x,y)-z(a,b)>=.4?1:0};
  const rims=!!LOFM.city||inside,T=new Map(); // rims: the board itself is cut straight, whatever stands or grows at its edge
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(!there(x,y))continue;const kind=built(x,y);if(kind)T.set(key(x,y),{x,y,kind,h:z(x,y),s:[0,1,2,3,4,5].map(i=>side(x,y,i,kind))})}
  const lines=[]; // [the hexes of a run, the angle its edge faces]
  const rim=new Map();if(rims)for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(there(x,y))rim.set(key(x,y),{x,y,kind:'rim',h:0,s:NB(x,y).map(([a,b])=>there(a,b)?0:1)});
  const up=rims&&!LOFM.city||LOFM.upright; // an upright board leans nowhere: its rims run along the rows and straight up the board
  for(const T1 of [T,rim])for(let d=0;d<6;d++){if(T1===rim&&up&&d%3!==2)continue; // the edge made of sides d and d + 1 faces 60d - 30; the run goes along side d + 2's direction and back
    const ok=t=>{const p=t.s[d],q=t.s[(d+1)%6];return p&&q&&(p>0||q>0)},on=(d+2)%6,back=(d+5)%6,seen=new Set();
    for(const [k,t] of T1){if(seen.has(k)||!ok(t))continue;const same=(p,i)=>{const n=T1.get(NB(p.x,p.y)[i]+'');return n&&ok(n)&&Math.abs(n.h-p.h)<(p.kind==='bridge'?.6:.1)&&(n.kind==='bridge')===(p.kind==='bridge')&&(n.kind==='wall')===(p.kind==='wall')?n:null};
      const run=[t];for(let n=t;n=same(n,on);)run.push(n);for(let n=t;n=same(n,back);)run.unshift(n);run.forEach(q=>seen.add(key(q.x,q.y)));if(run.length>1||t.kind==='bridge'&&[0,1,3,4].every(i=>t.s[(d+i)%6]>0))lines.push([run,60*d-30,d])}}
  const at=new Map(); // corner -> the lines it lies on
  for(const [run,a,d] of lines){const n=[Math.cos(ang(a)),Math.sin(ang(a))];for(const t of run)for(const i of [d,d+1,d+2]){const q=ang(-90+60*(i%6)),u=U(t.x,t.y)+Math.cos(q),v=t.y*1.5+Math.sin(q),k=vk(u,v),L=at.get(k)||{u,v,n:[]};at.set(k,L);
      L.c=(L.c||0)+(i===d+1?2:1);const c=U(t.x,t.y)*n[0]+t.y*1.5*n[1]+.75;if(!L.n.some(m=>Math.abs(m[0]-n[0])+Math.abs(m[1]-n[1])<.01&&Math.abs(m[2]-c)<.01))L.n.push([...n,c])}}
  for(const [k,L] of at){let p=null;const drop=m=>{const o=m[2]-L.u*m[0]-L.v*m[1];return[L.u+m[0]*o,L.v+m[1]*o]};
    if(L.n.length===1&&L.c>1)FLAT.add(k);
    if(L.n.length===1)p=drop(L.n[0]);else{const [a,b]=L.n,D=a[0]*b[1]-a[1]*b[0];if(L.n.length===2&&Math.abs(D)>.1){p=[(a[2]*b[1]-a[1]*b[2])/D,(a[0]*b[2]-a[2]*b[0])/D];if(Math.hypot(p[0]-L.u,p[1]-L.v)>.8)p=null}
      if(!p){const q=L.n.map(drop);p=[0,1].map(i=>q.reduce((s,r)=>s+r[i],0)/q.length)}}
    out.set(k,p);if(FLAT.has(k))WHERE.set(vk(...p),1)}
  if(up)for(const s of [0,3])for(const t of rim.values())if(t.s[s?4:1]&&t.x===(s?0:W-1))for(const i of s?[4,5]:[1,2]){const q=ang(-90+60*i),u=U(t.x,t.y)+Math.cos(q),v=t.y*1.5+Math.sin(q),k=vk(u,v),was=out.get(k);out.set(k,[s?-S3/4:(W-1+.25)*S3+S3/2,was?was[1]:v])}
  // a natural slope's corners stay where its incline was worked out
  for(const [x,y] of LOFM.slopes||[])if(ramp(key(x,y)))for(let i=0;i<6;i++){const q=ang(-90+60*i);out.delete(vk(U(x,y)+Math.cos(q),y*1.5+Math.sin(q)))}
  return out}
// where a corner of the board is drawn
function at(u,v){if(A!==LOFM||AH!==HT){A=LOFM;AH=HT;OUT=plan()}return OUT.size&&OUT.get(vk(u,v))||[u,v]}
// the ground of a hex as it is painted (level[i]: the ground goes on at the same height past side i). Two hexes on one level part along their true
// side; only where the ground ends does it follow the moved corners (Q). null: no corner of it was moved
function top(u,v,Q,level,high,scr){const T=trueHex(u,v);if(Q.every((q,i)=>Math.hypot(q[0]-T[i][0],q[1]-T[i][1])<.01))return null;
  // the side from corner j to corner i, as far as the ground goes: the other two sides that meet at corner i run from its drawn place m to their own ends
  const P=[],seam=(i,j)=>{const t=T[i],m=Q[i],o=T[j],dx=t[0]-o[0],dy=t[1]-o[1],n=T[2*i-j<0?2*i-j+6:(2*i-j)%6],q=[3*t[0]-o[0]-n[0],3*t[1]-o[1]-n[1]];
    if(Math.abs(dx*(m[1]-o[1])-dy*(m[0]-o[0]))<.01&&Math.hypot(m[0]-o[0],m[1]-o[1])<=Math.hypot(dx,dy))return; // it simply stops short: no second corner
    let f=1;for(const e of [n,q]){const z=at(...e),ex=z[0]-m[0],ey=z[1]-m[1],D=dx*ey-dy*ex;if(Math.abs(D)<1e-6)continue;const w=((m[0]-o[0])*ey-(m[1]-o[1])*ex)/D,r=((m[0]-o[0])*dy-(m[1]-o[1])*dx)/D;if(w>.01&&w<f&&r>-1e-6&&r<1.000001)f=w}
    // ground that lies behind the corner of something taller is left out: that has been painted already (high[i]: past side i it stands higher; scr: a point on the screen)
    if(high&&high[j===(i+5)%6?i:(i+5)%6]){const a=scr(o),b=scr(t),c=scr(m),w=(c[0]-a[0])/(b[0]-a[0]);if(b[1]<c[1]-.01&&w>0&&w<f)f=w}
    P.push([o[0]+dx*f,o[1]+dy*f])};
  for(let i=0;i<6;i++){const g=(i+5)%6;if(level[g])seam(i,g);P.push(Q[i]);if(level[i])seam(i,(i+1)%6)}
  return P.filter((p,n)=>{const q=P[(n+1)%P.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>.01})}
const trueHex=(u,v)=>[0,1,2,3,4,5].map(i=>[u+Math.cos(ang(-90+60*i)),v+Math.sin(ang(-90+60*i))]);
// and the hex itself, for its outline and its marks: its true shape, cut only by the straight edge
function hex(u,v,P){const T=trueHex(u,v);
  for(let i=0;i<6;i++){const a=T[i],b=T[(i+1)%6],s=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]),out=[];P.forEach((p,n)=>{const q=P[(n+1)%P.length],x=s(p),y=s(q);if(x>=-1e-6)out.push(p);if(x>1e-6&&y<-1e-6||x<-1e-6&&y>1e-6){const f=x/(x-y);out.push([p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f])}});P=out}
  return P}
// two hexes side by side on the screen (th: the view's turn): 1 when a lies behind the edge they share as it is drawn, -1 when b does, 0 when it runs straight up the screen
function lean(a,b,th){const mx=(a.wx+b.wx)/2,my=(a.wy+b.wy)/2,dx=(b.wx-a.wx)/S3,dy=(b.wy-a.wy)/S3,p=at(mx-dy/2,my+dx/2),q=at(mx+dy/2,my-dx/2);let nx=p[1]-q[1],ny=q[0]-p[0];if(nx*dx+ny*dy<0){nx=-nx;ny=-ny}const r=nx*Math.sin(ang(th))+ny*Math.cos(ang(th));return r>.01?1:r<-.01?-1:0}
window.EDGES={lean,hex,top,at,flat:(u,v)=>WHERE.size>0&&WHERE.has(vk(u,v)),count:()=>(at(0,0),OUT.size)};
})();
