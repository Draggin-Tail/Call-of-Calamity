// Fixes from the user's play of 2026-12-31: Double Batch can be aimed, a charge stopped part way never shares a hex, our ambushes are laid from two sides,
// contracts say how they pay, Wil's scene comes once for each thing you bring him, the war offer comes from your own officer, and races without new art borrow it.
// Run with serve.js. SHOTS=<folder> saves pictures of the five deployments.
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:390,height:844},hasTouch:true}),errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(process.env.GAME_URL||'http://localhost:8766/index.html');await p.waitForTimeout(2500);
let r=await p.evaluate(async()=>{const o={},AB=GAME_DATA.abilities,LO=GAME_LOADOUT,CR=GAME_DATA.combatRules;window.ai=async()=>{};CR.ai.thinkDelayMs=0;CR.ai.moveStepMs=0;
  start();over=false;const fx=window.FX;window.FX=undefined;document.getElementById('shell').classList.remove('on');
  const make=(c,t,x,y)=>{const m=mk(toBuild(c),t,x,y);m.pas=new Set();m.trig={};m.hp=m.max=1000;m.mana=m.manaMax=100;m.meter=0;m.crit=0;m.rangedReduce=0;units.push(m);return m};
  const clean=()=>{over=false;busy=false;mode=null;menu=null;preview=null;SUB=null;ROCKS.length=0;for(const row of HT)row.fill(0);for(const l of [walls,traps,totems,rifts,wilds,storms,rods,wells,corpses,holyGround,oils,banners,rains])l.length=0;units.length=0;LOFM={heights:HT};LO.pv.reset(PVENV);spent=0;bonus=90;TURN=5;CUR=null;FOLLOW=null;PT=1};
  // Double Batch, through the real taps: on a friend, and on empty ground
  clean();let u=make('alchemist','P',3,3),a=make('squire','P',3,5);make('squire','E',7,7);u.ab=[...GAME_DATA.classes.alchemist.ab,u.attackId];active=u;u.st.mx_wide=1;
  pick('mix_salt');pick('stoneskin');await tap(3,5);o.aim=preview&&[preview.x,preview.y];await tap(4,4);o.empty=preview&&[preview.x,preview.y];await tap(3,5);await confirmAct();o.shield=a.st.shield;o.self=u.st.shield;
  u.st.mx_wide=0;u.cd={};mode=null;pick('mix_salt');pick('stoneskin');await tap(3,5);o.plain=!!(preview&&preview.unit===a);
  // a charge through a foe, stopped by the Held Line of the one behind him
  const pair=()=>{const l=alive();return l.filter((x,i)=>l.some((y,j)=>j!==i&&x.x===y.x&&x.y===y.y)).length};
  clean();u=make('warrior','E',2,4);const f=make('sentinel','P',3,4),h=make('bulwark','P',3,3);f.pushImmune=true;h.st.holdline=3;h.st.lockdown=3;active=u;
  const real=zoneCheck,sc=standClear;const run=async()=>{P0(u,2,4);u.hp=1000;u.cd={};h.zoneHit=null;ROUND0++;PT=ROUND0*50+1;spent=0;await act(u,'overrun',null,{x:5,y:4});return[pair(),u.x,u.y]};
  const P0=(m,x,y)=>{m.x=x;m.y=y};let ROUND0=1;window.standClear=standClear=()=>{};o.before=await run();window.standClear=standClear=sc;o.after=await run();
  // a walk past a friend, cut short on his hex
  clean();u=make('warrior','P',2,4);const g=make('squire','P',3,4);active=u;window.zoneCheck=zoneCheck=m=>m.x===3&&m.y===4;
  for(let y=0;y<H;y++)if(y!==4)for(let x=0;x<W;x++)HT[y][x]=9;await moveTo(u,4,4);o.walk=pair();o.wat=[u.x,u.y];window.zoneCheck=zoneCheck=real;window.FX=fx;return o});
ok('Double Batch: a tap aims it at a friend or at empty ground',r.aim+''==='3,5'&&r.empty+''==='4,4',r);
ok('and it lands on the friend',r.shield>0,r);ok('without it a mixture still picks one unit',r.plain,r);
ok('a charge stopped on a foe\'s hex falls back (without the rule two units share it)',r.before[0]===2&&r.after[0]===0,r);ok('so does a walk stopped on a friend\'s hex',r.walk===0&&r.wat+''==='2,4',r);
// our ambushes: two areas, the foe between them
for(const [f,id] of [['crown','road_ambush'],['synod','pilgrim_ambush'],['syndicate','market_ambush'],['broken_banner','supply_ambush'],['realm','spine_ambush']]){
  r=await p.evaluate(([f,id])=>{document.getElementById('shell').classList.remove('on');const s=GAME_FAVOR_JOBS.build(GAME_FAVOR_JOBS.get(f,id),10,'crown',4);
    Battle.start(Object.assign(s,{hideOverlay:true,placement:true,limit:4,playerBuilds:['warrior','archer','cleric','rogue'].map(c=>toBuild(c)),benchBuilds:['wizard'].map(c=>toBuild(c))}));
    const A=depAreas(),es=units.filter(u=>u.baseTeam==='E'),P=units.filter(isPartyU),near=Math.min(...POS.P.flatMap(([x,y])=>es.map(e=>dist({x,y},e))));
    const walks=A.map(a=>{const [x,y]=[...a.set][0].split(',').map(Number),u=P[0],k=[u.x,u.y];u.x=x;u.y=y;const d=aiWalk(u,es)(x,y);u.x=k[0];u.y=k[1];return d});
    return{n:A.length,sizes:A.map(a=>a.set.size),split:A.map(a=>P.filter(u=>a.set.has(u.x+','+u.y)).length),near,walks,hint:document.getElementById('hint').textContent,areas:(document.querySelector('.areas')||{}).textContent}},[f,id]);
  ok(id+': two areas, the party split, the foe close but not touching, both sides can reach it',r.n===2&&r.sizes.every(n=>n===5)&&r.split.join()==='2,2'&&r.near>=3&&r.near<=4&&r.walks.every(d=>d>0&&d<12)&&/Ambush/.test(r.hint)&&!!r.areas,r);
  await p.waitForTimeout(900);if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/'+id+'.png'});
  if(id==='supply_ambush'){r=await p.evaluate(()=>{beginBattle();return active&&active.baseTeam});ok('and we strike first',r==='P',r);}
}
// art
r=await p.evaluate(()=>['dark_elf','high_elf','dwarf','orc','goblin','wood_elf','human'].map(x=>SPR.keyRace(x,'warrior')+':'+PORT.url({job:'warrior',race:x,name:'Zz'},'E')));
ok('a race without new art wears the wood elves\' or the humans\', board and portrait alike',r.slice(0,2).every(x=>/^wood_elf:.*wood_elf\//.test(x))&&r.slice(2,5).every(x=>/^human:portraits_gai\/warrior/.test(x)),r);
// Wil, the war offer
r=await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,o={},st=C.newGame({race:'human',name:'T'});const w=st.world;w.location='outlaws_rest';w.moves=null;delete w.moves;
  const only=(id,go)=>{const keep=C.MOVES.slice();C.MOVES.length=0;C.MOVES.push(...keep.filter(m=>id.test(m.id)));try{return go()}finally{C.MOVES.length=0;C.MOVES.push(...keep)}};
  only(/^wil_crown$/,()=>{C.learn(st,'s_prince_r1','t');o.w1=!!C.checkMoves(st);C.chooseMove(st,'leave');o.w2=!!C.checkMoves(st);C.learn(st,'s_prince_e','t');o.w3=!!C.checkMoves(st);C.chooseMove(st,'leave');o.w4=!!C.checkMoves(st);
    w.dossier.proof=w.dossier.proof||{};w.dossier.proof.lost_prince={held:true};const m=C.checkMoves(st);o.w5=!!m;o.opts=m&&m.options.map(x=>x.id);C.chooseMove(st,'better');o.w6=!!C.checkMoves(st)});
  o.offers={};for(const f of ['crown','syndicate','synod','broken_banner',null]){const s=C.newGame({race:'human',name:'T'}),sw=S.sworn;S.sworn=()=>f;s.world.location='kingsway_cross';s.world.road={acts:0,nudge:-9,late:1,stage:2,led:{},caps:{},grounds:{},invited:0,worldCall:0};
    only(/^road_offer/,()=>{const m=C.checkMoves(s);o.offers[f]=m&&{who:m.who,oath:m.options.every(x=>/No oath/.test(x.hint)),again:(C.chooseMove(s,'refuse'),!!C.checkMoves(s))}});S.sworn=sw}
  return o});
ok('Wil comes once for the rumor, the page and the proof, and is settled by the proof',r.w1&&!r.w2&&r.w3&&!r.w4&&r.w5&&r.opts.join()==='everything,better,his_choice'&&!r.w6,r);
ok('the war offer comes from your own officer, once, and says it is no oath',['crown:harte','syndicate:dov','synod:vell','broken_banner:rook','null:harte'].every(x=>{const [f,w]=x.split(':'),m=r.offers[f];return m&&m.who===w&&m.oath&&!m.again}),r.offers);
// contracts
r=await p.evaluate(()=>{const C=GAME_CAMPAIGN,b0=C.contractBoard;C.contractBoard=()=>[{slot:0,name:'A',brief:'b',faction:'crown',reward:{gold:0,standing:0}},{slot:1,name:'B',brief:'b',faction:'crown',reward:{gold:5,standing:0}}];
  const SS=window.GAME_STORY||window.GAME_STORY_SCREENS;try{const st=C.newGame({race:'human',name:'T'});return{keys:Object.keys(window).filter(k=>/STORY/.test(k)),t:SS&&SS.board?[].concat(SS.board(st,'crown_keep')).flat(9).map(e=>e.textContent).join('|'):null}}catch(e){return{err:e.message}}finally{C.contractBoard=b0}});
ok('a contract settled by a choice says so; the others say what they pay',!!r.t&&/What it earns you depends/.test(r.t)&&/Pays 5 gold/.test(r.t)&&!/Pays(\||Take)/.test(r.t),r);
ok('no page errors',!errs.length,errs);await b.close();process.exit(fails?1:0)})();
