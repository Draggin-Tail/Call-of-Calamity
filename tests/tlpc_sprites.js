// LPC board sprites (design/lpc_sprites.md): every class look and named character has its sheet, the board and the class tree use them,
// and ?lpc=0 goes back to the earlier art.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tlpc_sprites.js   (SHOTS=dir to save screenshots)
const {chromium}=require('playwright');const fs=require('fs');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const D=__dirname+'/../game/sprites/';
const size=f=>{const b=fs.readFileSync(f);return b.readUInt32BE(16)+'x'+b.readUInt32BE(20)};
(async()=>{
  for(const t of ['ally','enemy']){const want=fs.readdirSync(D+'gai/'+t).filter(f=>f.endsWith('.png'));
    const bad=want.filter(f=>!fs.existsSync(D+'lpc/'+t+'/'+f)||size(D+'lpc/'+t+'/'+f)!=='512x2560');ok(want.length===72&&!bad.length,'all 72 '+t+' looks have a 128px sheet '+bad)}
  const npc=fs.readdirSync(D+'gai/npc').filter(f=>f.endsWith('.png'));ok(npc.length===28&&npc.every(f=>fs.existsSync(D+'lpc/npc/'+f)),'all 28 named characters have one');
  for(const r of ['wood_elf','high_elf','dark_elf','dwarf','orc','goblin'])for(const t of ['ally','enemy']){const bad=fs.readdirSync(D+'lpc/'+t).filter(f=>f.endsWith('.png')&&(!fs.existsSync(D+'lpc/'+r+'/'+t+'/'+f)||size(D+'lpc/'+r+'/'+t+'/'+f)!=='512x2560'));
    ok(!bad.length,r+' has every '+t+' look '+bad.slice(0,4))}
  const b=await chromium.launch();
  for(const q of ['','?lpc=0']){
    const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true,deviceScaleFactor:2});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
    const seen=[];p.on('response',r=>{const m=r.url().match(/sprites\/((?:lpc|gai)\/[\w\/]+)\.png/);if(m&&r.ok())seen.push(m[1])});
    await p.goto('http://localhost:8766/index.html'+q+(q?'&':'?')+'key=0');await p.waitForTimeout(2500);
    await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(800);
    await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.flags.guide_off=1;const c=(id,name,primary,team,x,y,race)=>({id,name,primary,team,race,at:GAME_CITY.lean('scn_kingsway_cross',[x+4,y+8]),face:'down'});
      GAME_SHELL.playScene({id:'t',map:'scn_kingsway_cross',place:'Kingsway Cross',time:'Dusk',
        cast:[c('a','Lord Marshal Voss','paladin','P',2,4),c('b','Hester Marsh','marksman','P',4,4),c('c','Ann Reed','warrior','P',2,6),c('d','Raider','zen_archer','E',4,6),
          c('e','Raider Two','necro','E',6,5),c('f','Fen Elf','scout','P',6,7,'wood_elf'),c('g','Dot Hale','druid','E',3,8),c('h','Grish','warrior','E',7,8,'orc'),c('i','Bram','cleric','P',2,8,'dwarf')],
        steps:[{say:'a',text:'Form up.'},{say:'b',text:'Ready.'}]})});
    await p.waitForTimeout(2500);
    const lpc=seen.filter(s=>s.startsWith('lpc/'));
    if(!q){ok(['lpc/npc/voss','lpc/npc/marsh'].every(k=>seen.includes(k)),'named characters use their LPC sheets');
      ok(lpc.some(s=>/^lpc\/enemy\/zen_archer/.test(s))&&lpc.some(s=>/^lpc\/enemy\/necro/.test(s)),'classes use the LPC sheet in their side\'s colour ('+lpc+')');
      ok(['lpc/wood_elf/ally/scout','lpc/orc/enemy/warrior','lpc/dwarf/ally/cleric'].every(k=>lpc.some(s=>s.startsWith(k))),'other races use their own LPC sheets')}
    else ok(!lpc.length&&seen.some(s=>s.startsWith('gai/npc/voss')),'?lpc=0 shows the earlier art');
    if(process.env.SHOTS){await p.waitForTimeout(3500);await p.screenshot({path:process.env.SHOTS+'/board'+(q?'_old':'_lpc')+'.png'})}
    ok(!errs.length,'no page errors '+errs.join(' | '));await p.close();
  }
  await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
