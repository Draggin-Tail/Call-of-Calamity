// Named characters' board sprites (design/visual_pass.md): their own sheet for both teams, matched on the name.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tnpc_sprites.js   (SHOTS=dir to save screenshots)
const {chromium}=require('playwright');const fs=require('fs');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const IDS=['voss','harrow','osric','corisande','ilvane','thorne','crane','agathe','old_standard','hask','wil','brielle','harte','teodor','marsh','vell','rook','kit','nell','tobin','aldo','aldric','corley','maren','tobb','wen','dov','ysolde','calloway','brask','hesketh','greaves'];
const NAMES=['Lord Marshal Voss','Steward Harrow','Lord Osric','Lady Corisande Hale','Archon Ilvane','Brannoc Thorne','Crane','Mother Agathe','Captain Old Standard','Corporal Hask','Wil Fenn','Brielle Hale','Sergeant Harte','Brother Teodor','Hester Marsh','Cassia Vell','Sergeant Rook','Kit Ashby','Nell','Tobin Reed','Brother Aldo','Novice Aldric','Wat Corley','Sister Maren','Tobb','Old Wen','Dov Quill','Ysolde','Lady Idony Calloway','Factor Lucan Brask','Examiner Hesketh','Captain Corvin Greaves'];
(async()=>{
  ok(IDS.every(k=>fs.existsSync(__dirname+'/../game/sprites/gai/npc/'+k+'.png')),'all 32 sheets are in game/sprites/gai/npc/');
  const b=await chromium.launch();const p=await b.newPage({viewport:{width:780,height:700},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  const seen=new Set();p.on('response',r=>{const m=r.url().match(/sprites\/gai\/npc\/(\w+)\.png/);if(m&&r.ok())seen.add(m[1])});
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  const m=await p.evaluate(n=>({ids:n.map(x=>PORT.npcId(x)),other:["Osric's man",'Aldric',"Rook's rider","Harrow's clerk","Harrow Farms",'Raider Bowman'].map(x=>PORT.npcId(x))}),NAMES);
  ok(m.ids.join()===IDS.join(),'every name finds its character ('+m.ids+')');
  ok(m.other.every(x=>!x),'their people and places do not ('+m.other+')');
  await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(800);
  await p.evaluate(n=>{const s=GAME_SHELL.state();s.world.flags.guide_off=1;GAME_SHELL.playScene({id:'t',map:'scn_kingsway_cross',place:'Kingsway Cross',time:'Dusk',
    cast:n.map((name,i)=>({id:'n'+i,name,primary:'warlord',team:i%2?'E':'P',at:[1+(i%8),3+Math.floor(i/8)*2],face:'down'})),
    steps:[{say:'n0',text:'All of us, in one place.'},{say:'n1',text:'Briefly.'}]})},NAMES);
  await p.waitForTimeout(2500);
  ok(IDS.every(k=>seen.has(k)),'each sheet is loaded for its unit ('+seen.size+' of 32)');
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/npc_sprites.png'});
  ok(!errs.length,'no page errors '+errs.join(' | '));
  await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
