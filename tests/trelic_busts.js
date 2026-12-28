// The Heralds' and the Vigil's portraits (design/art_prompts_heralds_vigil.md): 52 busts in game/portraits/npc/, matched on the name, loaded when first needed.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node trelic_busts.js   (SHOTS=dir to save a picture)
const {chromium}=require('playwright');const fs=require('fs');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const WHO={seraphine:'Seraphine Dawnmere',rhys:'Captain Rhys Calloway',sabine:'Mother Sabine Corr',ancel:'Sister Ancel Varr',tamsin_hale:'Brother Tamsin Hale',maelle:'Maelle Orrin',aldous:'Brother Aldous Fenn',dunmore:'Dunmore the Hand',
  vesk:'Vesk, the Dusk-Crier',pell_tarrow:'Pell Tarrow',wren_holloway:'Wren Holloway',odo:'Captain Odo Brask',lamp_bearer:'Lamp-Bearer',vigil_pilgrim:'Vigil Pilgrim',
  seraphine_possessed:'Seraphine, possessed by Iriel',sabine_possessed:'Mother Sabine, possessed by Caelith',aldous_possessed:'Brother Aldous, possessed by Oth-Merrow',vesk_possessed:'Vesk, possessed by Uhl',
  sel_vaurith:'Sel-Vaurith, the Unbinder',oth_merrow:'Oth-Merrow, the Kind Knife',karnagh:'Karnagh, the Iron Fear',morgrath:'Morgrath, the Grave-Breaker',dravenna:'Dravenna, the Coveting Queen',ysmerel:'Ysmerel, the Fair Face',uhl:'Uhl, the Last Dusk',vorumak:'Vorumak, the Ever-Mouth',
  aurael:'Aurael, the Unbending Oath',thessariel:'Thessariel, the Blade That Does Not Fall',veridan:'Veridan, the Unveiling Eye',halvorel:'Halvorel, the Graven Silence',iriel:'Iriel, the Dawn That Never Sets',sapharel:'Sapharel, the Open Gate',caelith:'Caelith, the Gentle End',nethrael:'Nethrael, the Fast Unbroken'};
const RANKS={vigil_watcher:'Vigil Watcher',vigil_sentinel:'Vigil Sentinel',vigil_sealbearer:'Vigil Sealbearer',vigil_lightbearer:'Vigil Lightbearer',herald_listener:'Herald Listener',herald_crier:'Herald Crier',herald:'Herald of the Last Day',hand_of_the_saint:'Hand of the Saint',healed:'Healed One'};
const OTHERS=['Lady Idony Calloway','Odo Brandle','Sandmaster Tamsin Reeve','Tamsin','Wren Chalk','Goody Wren','Rhea Dunmore','Rider Dunmore','Pretender Aldous','Big Aldous','Sabine','Pilgrim','Crier','Brother Aldous\'s man','Hand of the Saint\'s man'];
(async()=>{
  const files=Object.keys(WHO).concat(...Object.keys(RANKS).map(k=>[k,k+'_f']));
  ok(files.length===52&&files.every(k=>fs.existsSync(__dirname+'/../game/portraits/npc/'+k+'.png')),'all 52 busts are in game/portraits/npc/');
  const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:664}}),errs=[],got=[];p.on('pageerror',e=>errs.push(String(e)));p.on('request',r=>{const m=/portraits\/npc\/(\w+)\.png/.exec(r.url());if(m)got.push(m[1])});
  await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
  ok(got.length>=28&&!got.some(k=>files.includes(k)),'none of them load with the page ('+got.length+' older busts do)');
  const r=await p.evaluate(([W,R,O])=>({who:Object.keys(W).filter(k=>PORT.npcId(W[k])!==k),
    men:Object.keys(R).filter(k=>PORT.artId({name:R[k],primary:'squire'})!==k),women:Object.keys(R).filter(k=>PORT.artId({name:R[k],primary:'squire',sex:'f'})!==k+'_f'||PORT.artId({build:{name:R[k],primary:'squire',sex:'f'},job:'squire'})!==k+'_f'),
    others:O.filter(n=>PORT.npcId(n)),wom:PORT.npcId('Healed woman'),
    fem:[['Lady Idony Calloway',1],['Sandmaster Tamsin Reeve',1],['Tamsin',1],['Captain Rhys Calloway',0],['Brother Tamsin Hale',0],['Mother Sabine Corr',1]].filter(([n,f])=>PORT.fem({name:n})!==!!f).map(x=>x[0])}),[WHO,RANKS,OTHERS]);
  ok(!r.who.length,'every name finds its own bust '+r.who);ok(!r.men.length&&!r.women.length&&r.wom==='healed_f','the ranks have a man and a woman '+r.men+r.women);
  ok(!r.others.length,'people who share a name with them do not get their faces '+r.others);ok(!r.fem.length,'men and women are told apart '+r.fem);
  const d=await p.evaluate(async L=>{L.forEach(u=>PORT.canvas(u,'E'));const t=Date.now();const n=u=>PORT.canvas(u,'E');
    while(Date.now()-t<8000&&!L.every(u=>n(u).width===264&&!n(u).url))await new Promise(r=>setTimeout(r,200));await new Promise(r=>setTimeout(r,500));
    return {bad:L.filter(u=>n(u).width!==264).map(u=>u.name),urls:L.filter(u=>!/portraits\/npc\//.test(PORT.url(u,'E'))).map(u=>u.name)}},
    Object.values(WHO).map(n=>({name:n,primary:'squire'})).concat(...Object.values(RANKS).map(n=>[{name:n,primary:'squire'},{name:n,primary:'squire',sex:'f'}])));
  ok(!d.bad.length&&!d.urls.length,'each one draws once loaded, at full size '+d.bad+d.urls);
  // in a scene and in the dialogue box
  await p.addInitScript(()=>{try{localStorage.setItem('coc_text','3')}catch(e){}});await p.reload();await p.waitForTimeout(2500);
  await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>window.Battle&&Battle.skipScene&&Battle.skipScene());await p.waitForTimeout(800);
  await p.evaluate(()=>{const s=GAME_SHELL.state();s.world.flags.guide_off=1;GAME_SHELL.playScene({id:'t',map:'road_plains_b',place:'The Road',time:'Dusk',cast:[{id:'v',name:'Seraphine Dawnmere',primary:'cleric',team:'E',at:[5,6],face:'down'},{id:'a',name:'Vigil Watcher',primary:'warrior',team:'E',fem:true,at:[6,7],face:'left'}],steps:[{say:'v',text:'Walk with us.'},{say:'a',text:'The road is clear.'}]})});
  await p.waitForFunction(()=>{const s=Battle.sceneState();return s&&!s.intro},null,{timeout:12000});await p.waitForTimeout(1500);
  const sc=await p.evaluate(()=>{const i=document.querySelector('#scn img');return i?{s:i.src,w:i.naturalWidth}:null});ok(sc&&/npc\/seraphine\.png$/.test(sc.s)&&sc.w===256,'the scene box shows Seraphine ('+JSON.stringify(sc)+')');
  if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/relic_scene.png'});
  ok(!errs.length,'no page errors '+errs.join(' | '));
  await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
