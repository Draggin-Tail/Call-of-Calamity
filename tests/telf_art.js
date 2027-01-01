// Wood elf class art (design/wood_elves.md): their own sheets and portraits where they exist, human art everywhere else.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node telf_art.js   (SHOTS=dir to save screenshots)
const {chromium}=require('playwright');const fs=require('fs');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const BOARD=['squire','scout','acolyte','apprentice','warrior','sentinel','bulwark','rogue','monk','berserker','archer','marksman','tracker','cleric','druid','shaman'];
const BUST=BOARD.concat(['wizard','necro','enchanter','bard','shadowknight','shadowmage','warlord','assassin','songweaver','spellbow','paladin','blood_knight','warden','siegebreaker','zen_archer','ranger','beastlord','ascetic','inquisitor','stormcaller']);
const keys=l=>l.flatMap(c=>[c,c+(c==='druid'||c==='enchanter'||c==='songweaver'?'_m':'_f')]);
(async()=>{
  const G=__dirname+'/../game/';
  const missing=keys(BOARD).flatMap(k=>['ally','enemy'].map(t=>'sprites/gai/wood_elf/'+t+'/'+k+'.png')).concat(keys(BUST).map(k=>'portraits_gai/wood_elf/'+k+'.png')).filter(f=>!fs.existsSync(G+f));
  ok(!missing.length,'every listed sheet and portrait is there '+missing.join(' '));
  const b=await chromium.launch();const p=await b.newPage({viewport:{width:780,height:700},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
  const seen=new Set();p.on('response',r=>{const m=r.url().match(/sprites\/(?:gai\/|(?=lpc\/|key\/))(.+)\.png/);if(m&&r.ok())seen.add(m[1])});
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  const m=await p.evaluate(()=>{const u=(primary,race,sex)=>PORT.url({primary,race,sex,name:'Test'},'P');
    return[u('squire','wood_elf','m'),u('druid','wood_elf','m'),u('wizard','wood_elf','f'),u('paladin','wood_elf','m'),u('squire','human','f'),u('squire',undefined,'m')]});
  ok(m.join()===['wood_elf/squire','wood_elf/druid_m','wood_elf/wizard_f','wood_elf/paladin','squire_f','squire'].map(k=>'portraits_gai/'+k+'.png').join(),'portraits follow the race ('+m+')');
  // dwarves (2027-01-01): their own busts and sheets, the human's for the Druid woman's sheet and the six classes not drawn yet
  const dw=await p.evaluate(()=>['squire/m','alchemist/f','druid/f','siegebreaker/m'].map(s=>{const[j,x]=s.split('/');const u={job:j,sex:x,race:'dwarf',build:{primary:j,race:'dwarf',sex:x,name:'Zed'}};const k=PORT.look(j,u);return PORT.raceArt('dwarf',k,'bust')+' '+SPR.keyRace('dwarf',k)}));
  ok(dw.join()==='dwarf/squire dwarf,dwarf/songweaver dwarf,dwarf/druid human,siegebreaker human','dwarves show their own art, or the human one where it is not drawn ('+dw+')');
  ok(await p.evaluate(()=>{const n=performance.getEntriesByType('resource').filter(r=>/portraits_gai\/wood_elf\//.test(r.name)).length;return n<=3}),'elf portraits load only when a unit needs them');
  await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(800);
  const cast=[['squire','wood_elf','P'],['warrior','wood_elf','E'],['wizard','wood_elf','P'],['squire','human','E']];
  await p.evaluate(c=>{const s=GAME_SHELL.state();s.world.flags.guide_off=1;GAME_SHELL.playScene({id:'t',map:'scn_kingsway_cross',place:'Kingsway Cross',time:'Dusk',
    cast:c.map(([primary,race,team],i)=>({id:'n'+i,name:'Elf '+i,primary,race,team,sex:'m',at:GAME_CITY.lean('scn_kingsway_cross',[6+i*2,14]),face:'down'})),steps:[{say:'n0',text:'The forest sent us.'},{say:'n1',text:'Good.'}]})},cast);
  await p.waitForTimeout(2500);
  ok(seen.has('key/wood_elf/ally/squire')&&seen.has('key/wood_elf/enemy/warrior'),'wood elves on the board use their own sheets');
  ok(seen.has('key/wood_elf/ally/wizard')&&seen.has('key/human/enemy/squire'),'a wood elf of any class has an elf sheet, and a human the human one');
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/elf_art.png'});
  ok(!errs.length,'no page errors '+errs.join(' | '));
  await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
