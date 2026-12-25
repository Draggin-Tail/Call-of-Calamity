// Straight edges for what people built (user, 2026-12-25: "any zig zag hex issues we can reasonably fix"; design/city_maps.md): stone walls, wooden decks, bridges, paved
// terraces and quays, and the raised floors of rooms. Wherever a run of their hexes ends at a drop along one of the three hex directions, the corners along that
// edge are moved on to one line. The hexes that share a corner all move with it, so nothing gaps or overlaps. Natural ground keeps its hexes. Pictures only: no rule reads this.
(function(){
const S3=Math.sqrt(3),key=(x,y)=>x+','+y,U=(x,y)=>(x+.5*(y&1))*S3;
const ROOMS_=new Set(['hall','counting','wardhall','library','parlor','greenroom','chapel','circle']),DECK=new Set(['scaffold','barge','palisade','terrace','tower','steps','paving','field','bridge','octw','octg','veined','synodstone','synodrune']);
const NB=(x,y)=>y&1?[[x+1,y-1],[x+1,y],[x+1,y+1],[x,y+1],[x-1,y],[x,y-1]]:[[x,y-1],[x+1,y],[x,y+1],[x-1,y+1],[x-1,y],[x-1,y-1]]; // side i lies between corners i and i + 1; its outward angle is 60i - 60
const ang=d=>d*Math.PI/180,vk=(u,v)=>Math.round(u*50)+'|'+Math.round(v*50);
let A=null,AH=null,OUT=new Map();const FLAT=new Set(),WHERE=new Map(); // corners in the middle of a straight edge
function plan(){
  const out=new Map();FLAT.clear();WHERE.clear();if(!LOFM||ARENA||RAILS||LOFM.boss||SHELL&&SHELL.rough&&!PAVE.size&&!BLDG.size)return out;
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
window.EDGES={at,flat:(u,v)=>WHERE.size>0&&WHERE.has(vk(u,v)),count:()=>(at(0,0),OUT.size)};
})();
