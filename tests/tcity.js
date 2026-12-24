// City maps (game/data/city_maps.js): every hex belongs to one block or to the ground, roofs rise by free half steps, everything can be reached
// climbing 1, the sides start on level ground at different heights, and the board paints them without a loop in its order.
const path=require('path');let bad=0;const ok=(v,m)=>{console.log((v?'ok   ':'FAIL ')+m);if(!v)bad++};
global.window=global.window||{};const w=require('./real_ld.js')();require('../game/data/terrain.js');const GT=w.GAME_TERRAIN||window.GAME_TERRAIN;
const M=w.GAME_DATA.maps,ids=Object.keys(M).filter(k=>M[k].city&&!M[k].placeOf);ok(ids.length>0,'there are city maps: '+ids);
for(const id of ids){const m=M[id],H=m.heights.length,W=m.heights[0].length,HT=m.heights,rock=new Set([...m.rocks,...m.voids].map(r=>r+'')),slope=new Set(m.slopes.map(s=>s[0]+','+s[1]));
  const nb=(x,y)=>GT.nb6(x,y).filter(([a,b])=>a>=0&&b>=0&&a<W&&b<H);
  const {blocks,tileOf,under}=m.city,n=blocks.reduce((a,b)=>a+b.tiles.length,0);
  ok(n===Object.keys(tileOf).length&&Object.keys(under).length===n,id+': each roof hex has one block and its ground');
  let rough=0,sunk=0;for(const b of blocks)for(const [x,y] of b.tiles){if(HT[y][x]<=under[x+','+y])sunk++;for(const [a,c] of nb(x,y))if(tileOf[a+','+c]===b.i&&Math.abs(HT[c][a]-HT[y][x])>.5)rough++}
  ok(!rough,id+': no step inside a roof is over half a level');ok(!sunk,id+': no roof is below its own ground');
  const inb=(x,y)=>x>=0&&y>=0&&x<W&&y<H,tr=GT.make({ht:(x,y)=>HT[y][x],inb,isSlope:k=>slope.has(k),noBlend:()=>false,gapAt:()=>false}),seen=new Set([m.spawns.P[0]+'']),q=[m.spawns.P[0]];
  while(q.length){const [x,y]=q.shift();for(const [a,c] of nb(x,y)){const k=a+','+c;if(seen.has(k)||rock.has(k)||!tr.canStep(x,y,a,c,1))continue;seen.add(k);q.push([a,c])}}
  const miss=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!rock.has(x+','+y)&&!seen.has(x+','+y))miss.push(x+','+y);if(!m.scene&&!m.siege)ok(!miss.length,id+': all of it can be reached with Jump 1 '+miss); // scenes: tscenes.js; sieges: tsiege.js, by their own rules
  for(const t of ['P','E']){const S=m.spawns[t],h=new Set(S.map(([x,y])=>HT[y][x]));ok(S.length===8&&h.size===1&&!S.some(s=>rock.has(s+'')),id+': 8 level '+t+' spawns')}
  // turn 1: after one move (3 hexes, a climb costs 1 more) nobody can shoot 5 hexes (+1 for each 2 levels up) into the other side's start
  const shots=(A,B)=>{let n=0;for(const s of A){const cost=new Map([[s+'',0]]),q=[s];while(q.length){const [x,y]=q.shift(),c0=cost.get(x+','+y);for(const [a,c] of nb(x,y)){const k=a+','+c;if(rock.has(k)||!tr.canStep(x,y,a,c,2))continue;const c1=c0+1+(HT[c][a]-HT[y][x]>.5?1:0);if(c1>3||cost.has(k)&&cost.get(k)<=c1)continue;cost.set(k,c1);q.push([a,c])}}
    for(const k of cost.keys()){const [x,y]=k.split(',').map(Number);for(const [a,c] of B){const ax=x-(y-(y&1))/2,bx=a-(c-(c&1))/2,d=Math.max(Math.abs(ax-bx),Math.abs(y-c),Math.abs(ax+y-bx-c));if(d<=5+Math.max(0,Math.floor((HT[y][x]-HT[c][a])/2)))n++}}}return n};
  if(!m.near&&!m.scene)ok(!shots(m.spawns.E,m.spawns.P)&&!shots(m.spawns.P,m.spawns.E),id+': no shots into a start area on turn 1 '+[shots(m.spawns.E,m.spawns.P),shots(m.spawns.P,m.spawns.E)]);
  const sm=[...m.stairs].every(([x,y])=>slope.has(x+','+y));ok(sm,id+': stairs lie on slopes')}
(async()=>{const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),G=path.join(__dirname,'../game');
  const mime={js:'text/javascript',html:'text/html',png:'image/png'},s=http.createServer((q,r)=>{const f=path.join(G,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,d)=>{r.writeHead(e?404:200,{'Content-Type':mime[f.split('.').pop()]||'application/octet-stream'});r.end(d)})}).listen(0);
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:420,height:900}}),err=[];p.on('pageerror',e=>err.push(String(e)));
  await p.goto('http://localhost:'+s.address().port+'/index.html');await p.waitForTimeout(1500);await p.evaluate(()=>[...document.querySelectorAll('button')].find(x=>/Skirmish/.test(x.innerText)).click());await p.waitForTimeout(300);
  for(const id of ids){const r=await p.evaluate(id=>{const s=document.getElementById('mapSel');if(![...s.options].some(o=>o.value===id))s.add(new Option(id,id));s.value=id;begin();const o=[];for(let a=0;a<360;a+=20){VIEW.a=VIEW.t=a;render()}o.push(CITY.loops());const roof=GAME_DATA.maps[id].city.blocks[0].tiles[0];o.push(HITS.filter(h=>h.x===roof[0]&&h.y===roof[1]).length,HITS.length,W*H);return o},id);
    ok(r[0]===0,id+': the paint order never loops ('+r[0]+')');ok(r[1]===(M[id].city.blocks[0].room?0:1)&&r[2]===r[3]-M[id].voids.length-M[id].city.blocks.filter(b=>b.room).reduce((a,b)=>a+b.tiles.length,0),id+': every hex can be tapped once '+r)}
  ok(!err.length,'no page errors '+err.slice(0,2));await b.close();s.close();process.exit(bad?1:0)})();
