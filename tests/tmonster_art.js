// Monster and summon art (2026-11-29): the 19 untinted sheets in sprites/gai/mon/ and their portraits load, portraits use them, a monster battle starts clean.
// Nine of them also have pack art in sprites/mon/ (2026-12-12), which the board draws unless ?lpc=0; since 2026-12-27 a pose sheet in sprites/key/mon/ (KEY_MON) comes before both.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tmonster_art.js   (writes /tmp/s_mon.png)
const {chromium}=require('playwright');let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:420,height:860}});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
const seen=[];p.on('response',r=>{const m=r.url().match(/sprites\/((?:mon|gai\/mon|key\/mon)\/\w+)\.png/);if(m&&r.ok())seen.push(m[1])});
const fs=require('fs'),D=__dirname+'/../game/sprites/mon/';const pack=['cave_bear','dire_wolf','giant_spider','stone_golem','bone_golem','fire_elemental','storm_elemental','drake_whelp','elder_drake'];
ok(pack.every(id=>{const b=fs.readFileSync(D+id+'.png'),w=b.readUInt32BE(16);return w%4===0&&b.readUInt32BE(20)===w*5}),'the 9 pack sheets are 4 x 20 square cells');
const kl=[...fs.readFileSync(__dirname+'/../game/sprites.js','utf8').match(/KEY_MON = \{([\s\S]*?)\};/)[1].matchAll(/(\w+): \{ k:/g)].map(m=>m[1]);
ok(kl.length>=76&&kl.every(id=>{const b=fs.readFileSync(D+'../key/mon/'+id+'.png');return b.readUInt32BE(16)===1200&&b.readUInt32BE(20)===1200}),kl.length+' monster pose sheets, 4 x 4 cells of 300 px');
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
const ids=['dire_wolf','cave_bear','giant_spider','ghoul','banshee','bone_archer','fire_elemental','stone_golem','storm_elemental','drake_whelp','basilisk','maw_horror','elder_drake','barrow_king','spirit_warder','dread_wraith','skeleton','skeleton_archer','bone_golem'];
const r=await p.evaluate(async ids=>{const out=[];for(const id of ids){const a=(await fetch('sprites/gai/mon/'+id+'.png')).ok,c=(await fetch('portraits_gai/'+id+'.png')).ok;out.push([id,a,c,PORT.url({primary:id,name:'x'},'E')])}return out},ids);
ok(r.every(x=>x[1]&&x[2]),'all 19 sheets and portraits served');ok(r.every(x=>/portraits_gai\//.test(x[3])),'portraits use the new art '+r.filter(x=>!/portraits_gai/.test(x[3])).map(x=>x[0]));
await p.click('text=Skirmish');await p.waitForTimeout(800);await p.evaluate(()=>Battle.start({map:'classic_ridge',playerBuilds:[{primary:'squire',level:5,name:'A'},{primary:'necro',level:5,name:'B'},{primary:'archer',level:5,name:'C'}],enemyBuilds:[{primary:'elder_drake',level:5,name:'Drake'},{primary:'dire_wolf',level:5,name:'Wolf'},{primary:'barrow_king',level:5,name:'King'}]}));
await p.waitForTimeout(2500);await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Begin battle|Auto-arrange/.test(x.innerText));b&&b.click()});await p.waitForTimeout(300);await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/Begin battle/.test(x.innerText));b&&b.click()});await p.waitForTimeout(2000);await p.screenshot({path:'/tmp/s_mon.png'});
ok(seen.includes('key/mon/elder_drake')&&!seen.includes('mon/elder_drake')&&seen.includes('key/mon/dire_wolf')&&!seen.includes('mon/dire_wolf')&&seen.includes('key/mon/barrow_king'),'the board uses the new pose sheets ('+seen.filter(x=>x.startsWith('key/'))+')');
console.log(errs.join('\n'));ok(!errs.length,'no page errors');await b.close();console.log(fails?fails+' FAIL':'ALL PASS')})();
