// Siege maps (data/siege_maps.js, design/siege_maps.md): size, 8 spawns a side on free level ground, every open tile reached from both
// sides with Jump 1
// (2 where there is a gate: the side path takes it), and one map per siege stage of the place. Run: cd tests && node tsiege.js
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,M=w.GAME_DATA.maps,S=w.GAME_SIEGE_MAPS;let fails=0;
const ok=(n,c,d)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!d?'':' '+d));if(!c)fails++};
global.window=global.window||{};require('../game/data/terrain.js');const T=w.GAME_TERRAIN||global.window.GAME_TERRAIN;
const nb=(x,y)=>(y&1?[[1,0],[-1,0],[0,-1],[1,-1],[0,1],[1,1]]:[[1,0],[-1,0],[0,-1],[-1,-1],[0,1],[-1,1]]).map(([a,b])=>[x+a,y+b]);
for(const [node,ids] of Object.entries(S)){ok(node+': one map for each stage',ids.length===C.siegeStages(node),ids.length+' of '+C.siegeStages(node));
 for(const id of ids){const m=M[id],H=m.heights.length,W=m.heights[0].length,HT=m.heights.map(r=>r.slice()),Sl=new Set(),V=new Set((m.voids||[]).map(v=>v+'')),R=new Set(m.rocks.map(r=>r+''));
  for(const [x,y,h] of m.slopes||[]){HT[y][x]=h;Sl.add(x+','+y)}
  const EW=new Set();for(const [ax,ay,bx,by,kd] of m.edgeWalls||[])if(kd!=='g'){EW.add(ax+','+ay+'>'+bx+','+by);EW.add(bx+','+by+'>'+ax+','+ay)} // the gate edges stand open for the reach check, as gate tiles do
  const tr=T.make({ht:(x,y)=>HT[y][x],inb:(x,y)=>x>=0&&y>=0&&y<H&&x<W,isSlope:k=>Sl.has(k),noBlend:k=>V.has(k),gapAt:k=>V.has(k)||(m.props||{})[k]==='w',edgeWall:(ax,ay,bx,by)=>EW.has(ax+','+ay+'>'+bx+','+by)}),blocked=k=>V.has(k)||R.has(k);
  const J=m.gate?2:1,reach=s=>{const seen=new Set([s+'']),q=[s];while(q.length){const [x,y]=q.pop();for(const [a,b] of nb(x,y)){const k=a+','+b;if(a<0||b<0||a>=W||b>=H||blocked(k)||seen.has(k)||!tr.canStep(x,y,a,b,J))continue;seen.add(k);q.push([a,b])}for(const l of tr.leaps(x,y,tr.leapLen(J))){const k=l.x+','+l.y;if(!blocked(k)&&!seen.has(k)&&Math.abs(HT[l.y][l.x]-HT[y][x])<=J){seen.add(k);q.push([l.x,l.y])}}}return seen};
  // the capital's inner ward is taller: its palace takes rows of its own behind the top terrace (approved by picture)
  const bad=[],big=id==='sg_crown_keep_3'?[17,32]:[20,20];if(W-(m.city?V.size/H:0)>big[0]||H>big[1])bad.push('size');
  for(const side of ['P','E']){const sp=m.spawns[side];if(sp.length<8)bad.push(side+' spawns');for(const s of sp)if(blocked(s+''))bad.push(side+' blocked '+s);if(new Set(sp.map(([x,y])=>HT[y][x])).size!==1)bad.push(side+' not level')}
  if(!bad.length){const a=reach(m.spawns.P[0]),b=reach(m.spawns.E[0]);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=x+','+y;if(!blocked(k)&&(!a.has(k)||!b.has(k)))bad.push('cut off '+k)}}
  ok(id+' '+W+'x'+H,!bad.length,bad.slice(0,14).join(' | '))}}
// the siege picks the stage's own map, and a fallen capital (three stages) skips the city streets
ok('stage maps are picked in order',[0,1,2,3].map(i=>C.siegeMap('crown_keep',i,4)).join()===S.crown_keep.join());
ok('three stages of a capital: walls, ward, hall',[0,1,2].map(i=>C.siegeMap('crown_keep',i,3)).join()===[0,2,3].map(i=>S.crown_keep[i]).join());
ok('a place without maps of its own has none',C.siegeMap('dunmere_keep',0,3)===null);
console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
