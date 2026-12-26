// Props as terrain (game/data/big_props.js): crates, handcarts and pools are ground at their height, wagons, stalls and tents block every hex
// they take, nothing stands on a start, a zone or a tile a scene uses, and both sides can still walk to each other. Run: cd tests && node tprop_ground.js
global.window=global.window||{};const w=require(process.env.LD||'./real_ld.js')(),M=w.GAME_DATA.maps;require('../game/data/terrain.js');const T=w.GAME_TERRAIN||window.GAME_TERRAIN;
let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||!i?'':' ['+i+']'));if(!c)fails++},bad=[],n={};
for(const id in M){const m=M[id];if(!m.solids&&!m.big)continue;const R=new Set((m.rocks||[]).map(String)),S=new Map((m.slopes||[]).map(s=>[s[0]+','+s[1],s[2]])),h=(x,y)=>S.has(x+','+y)?S.get(x+','+y):m.heights[y][x],start=new Set([...m.spawns.P,...m.spawns.E].map(String)),zone=new Set(Object.values(m.zones||{}).flat().map(String)),V=new Set((m.voids||[]).map(String));
  for(const s of m.solids||[]){n[s.k]=(n[s.k]||0)+1;s.tiles.forEach(([x,y],i)=>{const k=x+','+y;if(h(x,y)!==s.h)bad.push(id+' '+s.k+' height '+k);if(R.has(k)!==(s.k==='pool'&&i===0))bad.push(id+' '+s.k+' open '+k);if(start.has(k)||zone.has(k))bad.push(id+' '+s.k+' on a start or zone '+k)})
    if(!s.tiles.some(([x,y])=>T.nb6(x,y).some(([a,b])=>m.heights[b]&&m.heights[b][a]!==undefined&&!R.has(a+','+b)&&!V.has(a+','+b)&&Math.abs(h(a,b)-s.h)<=1)))bad.push(id+' '+s.k+' out of reach '+s.tiles[0])}
  for(const k in m.big||{}){const b=m.big[k],[x,y]=k.split(',').map(Number);if(b.i===0)n[m.props[k]]=(n[m.props[k]]||0)+1;if(!R.has(k)||start.has(k)||zone.has(k))bad.push(id+' big '+k);if(m.props[k]!==m.props[b.tiles[0]+''])bad.push(id+' letter '+k);if(!b.pool&&b.tiles.some(([a,c])=>h(a,c)!==h(x,y)))bad.push(id+' uneven '+k)}}
ok('props that are terrain sit right '+JSON.stringify(n),!bad.length,bad.length+': '+bad.slice(0,8).join('; '));
ok('there are climbable crates and carts, pools, and wagons, stalls and tents on several hexes',n.crates>200&&n.cart>40&&n.pool>2&&/* no wide pool at the head of a stair, 2026-12-25 */n['{']>40&&(n['3']||0)+(n['4']||0)>40&&n.e>15);
// not cluttered (user, 2026-12-25): on settlement and siege maps, props and pools take at most a sixth of the open ground
const full=[];for(const id in M){const m=M[id];if(!m.place&&!m.gate&&!m.siege)continue;const V=new Set((m.voids||[]).map(String)),roof=(m.city&&m.city.tileOf)||{},sol=new Set((m.solids||[]).flatMap(s=>s.tiles.map(String)));let open=0,k0=0;
  m.heights.forEach((r,y)=>r.forEach((h,x)=>{const k=x+','+y;if(V.has(k)||roof[k]!==undefined||(m.water||{})[k])return;open++;if(m.props[k]&&!'wlyh'.includes(m.props[k])||sol.has(k))k0++}));if(k0>open/6)full.push(id+' '+Math.round(100*k0/open)+'%')}
ok('no settlement or siege map is crowded',!full.length,full.slice(0,8));
process.exit(fails?1:0);
