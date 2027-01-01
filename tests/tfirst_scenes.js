// First-visit scenes, the rules (data/first_scenes.js): what waits, what clears it, old saves, the border that turning back must not open, the words, and the zones' odds by where the party is headed.
process.env.ROADS='on';let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
const w=require('./real_ld.js')();setTimeout(()=>{const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE;C.attackTick=()=>{};
const mk=(at,race)=>{const s=C.newGame({race:race||'human',name:'Rowan'});s.world.flags.guide_off=1;s.world.flags.opening=0;s.world.rbNext=1e9;s.world.day=9;s.inventory.gold=500;s.world.location=at;C.discover(s,at);s.world.nodes[at].visited=true;return s};
ok('the data holds together',!C.validateFirst().length,C.validateFirst());
let s=mk('heron_hide');ok('a new game has all three waiting',['gallows_hill','elk_meadow','kings_mile'].every(x=>C.firstWaiting(s,x))&&!C.firstWaiting(s,'frostmarch'));
ok('the warning names a known place and not an unknown one',/wild ground ahead/.test(C.firstWarning(s,['gallows_hill']))&&(C.discover(s,'gallows_hill'),/Gallows Hill/.test(C.firstWarning(s,['gallows_hill'])))&&!C.ambushWarning(s,['gallows_hill'])&&!C.firstWarning(s,['heron_hide']));
let r=C.travel(s,'gallows_hill');ok('the way in is the scene, never a roll, with its fight ready',r.wander.kind==='first'&&r.wander.enc.enemyFaction==='outlaws'&&C.firstScene(r.wander)==='first_gallows_hill',r.wander);
let sc=C.sceneScript(s,'first_gallows_hill');const b=C.encounterBuilds('wander',null).builds;ok('its foes are the fight\'s own units',b.every((x,i)=>{const c=sc.cast.find(y=>y.id==='f'+i);return c&&c.primary===x.primary&&c.name===x.name&&c.sex===x.sex&&String(c.at)===String(C.FIRST.gallows_hill.E[i])}));
ok('nobody speaks for a class that is not there',!JSON.stringify(sc.steps).includes('He is not angry'));
s.roster[0].primary='necro';sc=C.sceneScript(s,'first_gallows_hill');let c=sc.steps.find(x=>x.choose&&/not angry/.test(x.choose[0].label));ok('a leader who is the Necromancer may choose the line, or not',c&&c.who==='p0'&&c.choose.length===2&&c.choose[1].silent);
r=C.firstPlayed(s);ok('the scene turns into its fight',r.fight&&s.world.wander.kind==='fight');const lose={won:false,turns:3,rounds:3,kills:[],unitStats:{},survivors:[],fallen:[],objective:'rout'};
C.applyEncounterResult(s,'wander',null,lose);C.turnBack(s,'heron_hide');ok('lost: it still waits, and the next is the short one',C.firstWaiting(s,'gallows_hill')&&(r=C.travel(s,'gallows_hill'),C.firstScene(r.wander)==='first_gallows_hill_again'));
C.firstPlayed(s);C.applyEncounterResult(s,'wander',null,Object.assign({},lose,{won:true}));ok('won: cleared, with last words',!C.firstWaiting(s,'gallows_hill')&&C.firstAfterScene('wander',{won:true})==='first_gallows_hill_won');
C.endWander(s);let again=0;for(let i=0;i<60;i++){s.world.location='heron_hide';const x=C.travel(s,'gallows_hill');if(x.wander&&x.wander.kind==='first')again++}ok('and it never comes back',!again);
s=mk('gallows_hill');ok('an older save that has walked the hill has no scene there',!C.firstWaiting(s,'gallows_hill'));
s=mk('koestielve');r=C.travel(s,'elk_meadow');const to=r.wander.road;r=C.firstPlayed(s);ok('the quiet one clears itself and shows a road on',to&&r.found===to&&C.isDiscovered(s,to)&&!C.firstWaiting(s,'elk_meadow')&&!s.world.wander,to);
s=mk('koestielve');Object.keys(C.NODES.elk_meadow.links).forEach(l=>C.discover(s,l));C.travel(s,'elk_meadow');ok('with no road left to name, the hunter says so',/know the roads up here/.test(JSON.stringify(C.sceneScript(s,'first_elk_meadow').steps)));
// the gate
s=mk('carrow_tower');r=C.travel(s,'kings_mile');ok('King\'s Mile is the gate, played as a scene',r.wander.obstacle==='gate'&&r.wander.first==='kings_mile');C.resolveObstacle(s,'turn');
ok('turning back does not open it',s.world.location==='carrow_tower'&&C.firstWaiting(s,'kings_mile')&&(r=C.travel(s,'kings_mile'),r.wander&&r.wander.obstacle==='gate'&&r.wander.again));
r=C.resolveObstacle(s,'fight');ok('forced: the Wardens of the scene, wood elves on that ground',r.fight&&s.world.wander.enc.first==='kings_mile'&&s.world.wander.enc.gate==='kings_mile'&&C.encounterBuilds('wander',null).builds.every(x=>x.race==='wood_elf')&&C.encounterBuilds('wander',null).map==='road_forest_a');
C.applyEncounterResult(s,'wander',null,Object.assign({},lose,{won:true}));ok('and a win opens it',!!s.world.flags.gate_kings_mile&&!C.firstWaiting(s,'kings_mile'));
s=mk('carrow_tower');s.world.flags.banner_contact=1;C.travel(s,'kings_mile');r=C.firstGateReply(s,'known');ok('Hask\'s name still finds a way round',/Hask/.test(r.lines[0])&&C.resolveObstacle(s,'known').passed);
s=mk('sylvan_watch','wood_elf');ok('no gate for a wood elf coming home',!C.firstWaiting(s,'kings_mile'));
s=mk('carrow_tower');const fo=C.factionOwner;C.factionOwner=(st,id)=>id==='kings_mile'?'crown':fo(st,id);r=C.travel(s,'kings_mile');ok('another holder keeps the plain gate',r.wander.obstacle==='gate'&&!r.wander.first&&!C.firstWaiting(s,'kings_mile'));C.factionOwner=fo;
// odds
const rate=(leg,at,from)=>{let hit=0,fight=0;const n=1500;s=mk(from);s.world.nodes[at]={discovered:true,visited:true};for(let i=0;i<n;i++){s.world.calm=0;s.world.flags.guide_off=1;C.leg=leg;const x=C.rollWander(s,from,at,1);C.leg=null;if(x){hit++;if(x.kind==='fight')fight++}s.world.wander=null}return[hit/n,fight/Math.max(1,hit)]};
let d=rate('dest','lowmeadows',Object.keys(C.NODES.lowmeadows.links)[0]);ok('a zone the party is bound for is nearly always a meeting, nearly always a fight',Math.abs(d[0]-.85)<.05&&d[1]>.75,d);
s=mk('heron_hide');s.world.nodes.lowmeadows={discovered:true,visited:true};let q=0;for(let i=0;i<1500;i++){s.world.calm=5;C.leg='through';if(C.rollWander(s,Object.keys(C.NODES.lowmeadows.links)[0],'lowmeadows',1))q++;C.leg=null;s.world.wander=null}ok('one it only passes through is mostly quiet',Math.abs(q/1500-.16)<.04,q/1500);
ok('the sheet\'s odds match, and the Golden Reach keeps its own',C.zoneChance('lowmeadows','dest')===.85&&C.zoneChance('golden_reach','dest')===C.zoneChance('golden_reach'));
console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0)},1500);
