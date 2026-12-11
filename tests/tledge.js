// Pushes and pulls: any drop (cliffs too), fall damage as a share of max HP that grows per level (8, 19, 32, 47 on 100 HP; user decision in Phase 2) but none for drops within the unit's jump, straight-line pushes, blocked pushes hurt.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');
const r=await p.evaluate(()=>{Math.random=()=>0.99;const o=[],ok=(n,c)=>o.push((c?'PASS ':'FAIL ')+n);
start();over=false;
const setup=()=>{for(const row of HT)row.fill(0);ROCKS.length=0;units.length=0;corpses.length=0;const u=mk('warrior','P',1,3),t=mk('squire','E',2,3);units.push(u,t);units.forEach(x=>x.hp=x.max=100);active=u;return[u,t]};
let u,t;
for(const [drop,exp] of [[1,0],[2,19],[3,32],[4,47]]){[u,t]=setup();HT[3][3]=-drop;forcedMove(t,u,1,'push',{src:u});ok('push down '+drop+' level(s) (jump 1): '+exp+' fall damage, lands on the low tile ('+(100-t.hp)+')',t.x===3&&100-t.hp===exp)}
[u,t]=setup();HT[3][3]=-5;forcedMove(t,u,1,'push',{src:u});ok('a 5-level cliff can be pushed off',t.x===3&&t.hp<100);
[u,t]=setup();HT[3][3]=1;forcedMove(t,u,1,'push',{src:u});ok('pushing up one level within the climb is fine, no damage',t.x===3&&t.hp===100);
[u,t]=setup();HT[3][3]=3;forcedMove(t,u,1,'push',{src:u});ok('pushing up a 3-level wall does not move the unit and does not hurt it',t.x===2&&t.hp===100);
[u,t]=setup();const w=mk('squire','E',3,3);units.push(w);w.hp=w.max=100;forcedMove(t,u,1,'push',{src:u});ok('push into another unit: pushed unit takes 8% max HP, the other none ('+t.hp+','+w.hp+')',t.x===2&&t.hp===92&&w.hp===100);
[u,t]=setup();ROCKS.push('3,3');forcedMove(t,u,1,'push',{src:u});ok('push into a rock: 8 damage on 100 HP ('+t.hp+')',t.x===2&&t.hp===92);
[u,t]=setup();t.x=5;t.y=3;HT[3][6]=-2;HT[3][7]=-4;forcedMove(t,u,2,'push',{src:u});ok('2-hex push over two 2-level drops: two falls of 19 ('+(100-t.hp)+')',t.x===7&&100-t.hp===38);
[u,t]=setup();t.x=5;t.y=3;HT[3][6]=-1;HT[3][7]=-2;forcedMove(t,u,2,'push',{src:u});ok('2-hex push over two 1-level drops: free within jump ('+(100-t.hp)+')',t.x===7&&100-t.hp===0);
[u,t]=setup();t.jump=2;HT[3][3]=-2;forcedMove(t,u,1,'push',{src:u});ok('jump-2 unit: a 2-level drop is free ('+(100-t.hp)+')',100-t.hp===0);
[u,t]=setup();t.jump=2;HT[3][3]=-3;forcedMove(t,u,1,'push',{src:u});ok('jump-2 unit: a 3-level drop does full damage 32 ('+(100-t.hp)+')',100-t.hp===32);
[u,t]=setup();u.x=4;u.y=3;t.x=2;t.y=3;HT[3][3]=-2;forcedMove(t,u,1,'pull',{src:u});ok('a pull down a 2-level drop hurts: '+(100-t.hp),100-t.hp===19);
[u,t]=setup();t.hp=5;HT[3][3]=-2;forcedMove(t,u,1,'push',{src:u});ok('a fall can kill',t.hp<=0);
[u,t]=setup();t.st.root=2;HT[3][3]=-2;forcedMove(t,u,1,'push',{src:u});ok('rooted units cannot be pushed off a ledge',t.x===2&&t.hp===100);
// straight lines: from every side the unit ends two hexes from the pusher, in line with it
const px=(x,y)=>[x+(y&1?0.5:0),y*0.8660254];let allStraight=true;
for(const y of [3,4]){for(const [dx,dy] of (y&1?[[1,0],[-1,0],[0,-1],[1,-1],[0,1],[1,1]]:[[1,0],[-1,0],[0,-1],[-1,-1],[0,1],[-1,1]])){
  [u,t]=setup();u.x=4;u.y=y;t.x=4+dx;t.y=y+dy;const P=pushPath(t,u,2,'push');const e=P.steps[P.steps.length-1];
  const a=px(u.x,u.y),bb=px(t.x,t.y),c=e&&px(e[0],e[1]);if(!(e&&P.steps.length===2&&Math.abs((bb[0]-a[0])*(c[1]-a[1])-(bb[1]-a[1])*(c[0]-a[0]))<1e-6))allStraight=false}}
ok('a push goes in a straight line from all six sides',allStraight);
// gaps, pulls and leaps (design/visual_pass.md, 2026-11-28)
const water=k=>{ROCKS.push(k);PROPS[k]='w'},dry=()=>{for(const k of Object.keys(PROPS))delete PROPS[k]};
[u,t]=setup();dry();water('3,3');forcedMove(t,u,2,'push',{src:u});ok('a push stops at deep water and does not hurt',t.x===2&&t.hp===100);
[u,t]=setup();dry();u.x=0;t.x=4;water('2,3');forcedMove(t,u,3,'pull',{src:u});ok('a 3-hex pull drags across deep water to beside the puller ('+t.x+','+t.y+')',t.x===1&&t.y===3);
[u,t]=setup();dry();u.x=0;t.x=3;ROCKS.push('2,3');const before=dist(t,u);forcedMove(t,u,2,'pull',{src:u});ok('a pull goes around a rock instead of stopping ('+t.x+','+t.y+')',(t.x!==3||t.y!==3)&&dist(t,u)<before);
[u,t]=setup();dry();u.x=1;water('2,3');u.jump=2;units.length=1;const m2=reach(u,3);u.jump=1;const m1=reach(u,3);dry();ROCKS.length=0;
ok('Jump 2 leaps a 1-hex pond (move 3 reaches 3,3 in one leap); Jump 1 cannot leap it',m2.has('3,3')&&m2.get('3,3').length===1&&!(m1.get('3,3')||[]).some(p=>p[0]===2&&p[1]===3));
[u,t]=setup();units.length=1;HT[3][3]=2;u.jump=1;ok('Jump 1 cannot drop 2 levels, Jump 2 can',(()=>{HT[3][1]=0;u.x=3;u.y=3;const a=reach(u,1).has('2,3');u.jump=2;const b2=reach(u,1).has('2,3');return !a&&b2})());
// climbing costs moves (user, 2026-11-29): a step costs 1, plus a flat 1 for climbing up any ledge within Jump; slopes and drops cost 1; above Jump stays blocked
const R=(mv)=>reach(u,mv);
[u,t]=setup();units.length=1;u.x=1;u.y=3;ok('flat step costs 1',R(1).has('2,3'));
HT[3][2]=1;ok('a 1-level ledge up costs 2 (move 1 cannot, move 2 can)',!R(1).has('2,3')&&R(2).has('2,3'));
u.jump=2;ok('Jump 2 pays the same: a 1-level ledge still costs 2',!R(1).has('2,3')&&R(2).has('2,3'));
HT[3][2]=2;ok('the penalty is flat: Jump 2 climbs a 2-level ledge for 2 moves',!R(1).has('2,3')&&R(2).has('2,3'));
u.jump=1;ok('Jump 1 cannot climb a 2-level ledge at any cost',!R(9).has('2,3'));
[u,t]=setup();units.length=1;u.x=1;u.y=3;HT[3][1]=1;ok('stepping down a 1-level ledge costs 1',R(1).has('2,3'));
[u,t]=setup();units.length=1;u.x=1;u.y=3;HT[3][2]=.5;SLOPE.add('2,3');ok('a slope costs 1, like flat ground',R(1).has('2,3'));SLOPE.clear();
[u,t]=setup();units.length=1;u.x=1;u.y=3;HT[3][2]=1;HT[3][3]=1;ok('once up, walking along the top costs 1 (3,3 on the ledge: move 2 cannot, move 3 can)',!R(2).has('3,3')&&R(3).has('3,3'));
// half blocks and gentle slopes (user, 2026-11-29): a flat tile at a half level is a free half step; slopes at x.25 / x.75 rise half a level a tile; a 1½ edge is Jump 2 only
[u,t]=setup();units.length=1;u.x=1;u.y=3;HT[3][2]=.5;HT[3][3]=1;ok('a flat half block is a free half step: 0, ½, 1 for 2 moves',R(2).has('3,3'));
[u,t]=setup();units.length=1;u.x=0;u.y=3;HT[3][1]=.25;HT[3][2]=.75;HT[3][3]=1.25;HT[3][4]=1.75;HT[3][5]=2;['1,3','2,3','3,3','4,3'].forEach(k=>SLOPE.add(k));ok('a gentle slope climbs 2 levels over 5 tiles for 5 moves ('+fmtH(.25)+' '+fmtH(1.75)+')',R(5).has('5,3')&&!R(4).has('5,3')&&fmtH(.25)==='¼'&&fmtH(1.75)==='1¾');SLOPE.clear();
[u,t]=setup();units.length=1;u.x=1;u.y=3;HT[3][2]=1.5;ok('a 1½ edge is a short cliff: Jump 1 cannot climb it',!R(9).has('2,3'));
u.jump=2;ok('Jump 2 climbs a 1½ edge for 2 moves',R(2).has('2,3')&&!R(1).has('2,3'));
return o});
console.log(r.join('\n'),errs);await b.close()})();
