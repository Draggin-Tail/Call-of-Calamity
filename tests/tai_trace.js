// AI regression: the same seeded fights as tparity, in index.html and in data/simEngine.js, each engine's board after every action saved
// (SAVE=file) or compared with a saved run (BASE=file). Use it to show that an AI change that should change nothing changes nothing.
// Run: NODE_PATH=$(npm root -g) SAVE=/tmp/base.json GAME_DIR=<old game> node tai_trace.js, then BASE=/tmp/base.json node tai_trace.js
// Env: N fights (150), SIZE per side (3), LEVEL (1), TIER gear tier (1), SEC=1 random secondary classes, PAS=1 random gear and passives, ONLY=3,17 fight numbers, VERBOSE=1 first difference.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const G=path.resolve(__dirname,process.env.GAME_DIR||'../game'),PORT=8799,E=process.env;
const N=+E.N||150,SIZE=+E.SIZE||3,LEVEL=+E.LEVEL||1,TIER=+E.TIER||1,SEC=!!E.SEC,PAS=!!E.PAS,ONLY=E.ONLY?E.ONLY.split(',').map(Number):null;
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const must=(s,re,to)=>{if(!re.test(s))throw new Error('tparity: cannot patch '+re);return s.replace(re,to)};
// Test-only edits, made as the files are served: no pauses, the AI plays both sides, the sim page does not run its 500 matches first.
const PATCH={
  '/index.html':s=>must(must(s,/const sleep=ms=>[^\n]*;/,'const sleep=ms=>window.__tick?window.__tick():Promise.resolve();'),/const isAI=u=>[^;]*;/,'const isAI=u=>true;'),
  '/sim.html':s=>must(s,/id="matchCount" value="500"/,'id="matchCount" value="1"'),
  '/data/simEngine.js':s=>must(s,/const did = aiStep\(best\);/,'const did = aiStep(best); if (window.SNAP) SNAP.push(window.SHOT(best, units));')};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=path.join(G,u);fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}
  if(PATCH[u])d=PATCH[u](d.toString());r.setHeader('content-type',f.endsWith('.js')?'text/javascript':f.endsWith('.html')?'text/html':'application/octet-stream');r.end(d)})});
const HELPERS=`window.seed=n=>{let a=n>>>0;Math.random=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
window.SHOT=(a,us)=>a.job+' '+a.team+' | '+us.map(u=>u.job+':'+u.x+','+u.y+' hp'+u.hp+' mp'+u.mana+' m'+Math.round(u.meter)+' '+Object.entries(u.st||{}).filter(([k,v])=>v).map(([k,v])=>k+'='+JSON.stringify(v,(key,x)=>key==='sc'?undefined:x)).sort().join(' ')).join(' ; ');`;
(async()=>{await new Promise(r=>srv.listen(PORT,r));
const b=await chromium.launch(),g=await b.newPage(),s=await b.newPage(),errs=[];for(const p of [g,s]){p.on('pageerror',e=>errs.push(String(e)));await p.addInitScript(HELPERS)}
await g.goto(`http://localhost:${PORT}/index.html`,{timeout:0});await s.goto(`http://localhost:${PORT}/sim.html`,{timeout:0});await g.waitForTimeout(2500);
await g.evaluate(()=>{window.render=()=>{};window.FX=undefined;const step=aiStep;window.aiStep=async u=>{const did=await step(u);SNAP.push(SHOT(u,units));return did}});
// Left out until the simulator has them (user, 2026-12-19): maps with water or ice (design/water.md: the rules are in index.html only) and
// the Carter (its cart is a map object in index.html only). WET=1 puts them back.
const info=await s.evaluate(wet=>{const M=GAME_DATA.maps||{},dry=v=>{const m=M[v];return !m||(!Object.keys(m.water||{}).length&&!(m.frozen||[]).length)};
  return{pool:Object.keys(GAME_DATA.classes).filter(i=>GAME_DATA.classes[i].selectable&&(wet||i!=='carter')),maps:[...document.querySelectorAll('#mapFilter option')].map(o=>o.value).filter(v=>v!=='rotate'&&v!=='classic'&&(wet||dry(v)))}},!!E.WET);
let n=0,same=0;const bad=[],RUN=[],BASE=E.BASE?JSON.parse(fs.readFileSync(E.BASE)):null;
for(let i=0;i<N;i++){if(ONLY&&!ONLY.includes(i))continue;
  let x=i*7919+13;const r=k=>{x=(x*16807+11)%2147483647;return x%k},cls=()=>info.pool[r(info.pool.length)];
  const side=()=>Array.from({length:SIZE},()=>{const p=cls();return SEC?{p,s:cls()}:{p}});
  const a={P:side(),E:side(),map:info.maps[r(info.maps.length)],seed:i+1,level:LEVEL,tier:TIER,cap:300+SIZE*2*40};
  if(PAS){const picks=Array.from({length:SIZE*2*8},()=>r(100000));
    [a.P,a.E]=await g.evaluate(([P,E,picks,tier])=>{let n=0;const L=GAME_LOADOUT,T=GAME_DATA.gearTiers,pick=l=>l.length?l[picks[n++%picks.length]%l.length]:null;
      return[P,E].map(side=>side.map(c=>{const inn=L.innateOf(c.p),keys=Object.keys(GAME_DATA.passives).filter(k=>!inn.includes(k)&&!GAME_DATA.passives[k].innateFor),passives=[];
        while(passives.length<2){const k=pick(keys);if(!passives.includes(k))passives.push(k)}
        const gear={MainHand:pick(L.itemsFor(c.p,'MainHand',passives))};for(const sl of ['OffHand','Head','Body','Accessory']){const it=pick(L.itemsFor(c.p,sl,passives,gear.MainHand));if(it)gear[sl]=it}
        if(tier>1)for(const k in gear)if(gear[k])gear[k]=T.tierItem(gear[k],tier);
        return Object.assign({},c,{build:{gear,passives}})}))},[a.P,a.E,picks,TIER])}
  const sim=await s.evaluate(a=>{const set=(id,v)=>{document.getElementById(id).value=v};set('mapFilter',a.map);set('unitLevel',a.level);set('gearTier',a.tier);window.SNAP=[];seed(a.seed);
    const x=SIM_API.simulateBattle(a.P,a.E,null);return{w:x.winner,s:SNAP}},a);
  const game=await g.evaluate(a=>new Promise(res=>{window.SNAP=[];let done=false;const fin=w=>{if(done)return;done=true;res({w,s:SNAP})};
    const build=c=>{const b=toBuild(c.p);b.secondary=c.s&&c.s!==c.p?c.s:null;b.level=a.level;if(c.build){b.gear=Object.assign({},c.build.gear);b.passives=c.build.passives.slice()}else{const T=GAME_DATA.gearTiers;if(a.tier>1)for(const k in b.gear)if(b.gear[k])b.gear[k]=T.tierItem(b.gear[k],a.tier)}return b};
    window.__tick=()=>{if(!over&&TURN>a.cap){over=true;fin('Draw')}return Promise.resolve()};seed(a.seed);
    try{Battle.start({playerBuilds:a.P.map(build),enemyBuilds:a.E.map(build),map:a.map,hideOverlay:true,onEnd:x=>fin(x.draw?'Draw':x.won?'P':'E')})}catch(e){fin('error: '+e.message)}}),a);
  RUN.push({i,game:game.s,gw:game.w,sim:sim.s,sw:sim.w});
  if(BASE){const b=BASE.find(r=>r.i===i);n++;const d=(x,y)=>{let k=0;while(k<x.length&&k<y.length&&x[k]===y[k])k++;return k===x.length&&k===y.length?-1:k};
    const dg=d(game.s,b.game),ds=d(sim.s,b.sim);if(dg<0&&ds<0&&game.w===b.gw&&sim.w===b.sw)same++;else bad.push({fight:i,game:dg,sim:ds});
    if(E.VERBOSE&&dg>=0)console.log('GAME',i,dg,'\n now ',game.s[dg],'\n was ',b.game[dg]);if(E.VERBOSE&&ds>=0)console.log('SIM',i,ds,'\n now ',sim.s[ds],'\n was ',b.sim[ds])}}
if(E.SAVE){fs.writeFileSync(E.SAVE,JSON.stringify(RUN));console.log('saved',RUN.length,'fights to',E.SAVE)}
if(BASE)ok(`${same} of ${n} fights play out as in the saved run, in both engines (${SIZE}v${SIZE}, level ${LEVEL}, gear tier ${TIER}${SEC?', secondaries':''}${PAS?', random gear and passives':''})`,same===n,bad.slice(0,12));
ok('no page errors',!errs.length,errs.slice(0,3));
await b.close();srv.close();process.exit(fails?1:0)})();
