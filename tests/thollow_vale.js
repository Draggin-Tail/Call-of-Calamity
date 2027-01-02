// The Sleeping Seed, part A (data/hollow_vale.js; design/sleeping_seed_quest.md): only for the Vigil's own and only some days after Hollowcrest, the lead shows the place,
// the two fights are offered again when lost, each answer is remembered, saves. Run: cd tests && node thollow_vale.js | grep -v ^PASS
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,LO=w.GAME_LOADOUT;let fails=0;
const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const all=C.MOVES.filter(m=>m.stranger);C.MOVES.length=0;C.MOVES.push(...all);
const mk=(side,step)=>{const st=C.newGame({race:'human',name:'T'});st.world.flags.guide_off=1;st.roster[0].level=42;st.roster[0].xp=LO.xpForLevel(42);st.world.day=90;st.world.moth={state:'woke',given:side,seen:{keepers:1,vigil:1,heralds:1}};st.world.secret={side,rank:2,day:50};st.world.vroad={step:6,last:70,did:{}};st.world.hollow={step,last:86,jobs:[],did:{}};return st};
const arrive=(st,at)=>{st.world.location=at;const b=C.checkMoves(st,at);return b&&b.id},now=st=>(C.moveBeat(st)||{}).id,pick=(st,o)=>{const r=C.chooseMove(st,o);if(!r||!r.ok)ok('answer '+o,false,r);return r},end=(st,won)=>C.applyEncounterResult(st,'wander',null,{won,kills:[],unitStats:{}});
ok('the data checks are clean',!C.validateVale().length&&!C.validateCast().length&&!C.validateHollow().length,C.validateVale().concat(C.validateCast(),C.validateHollow()));
ok('not before the handshake, and not for the others',!/^hv_/.test(arrive(mk('vigil',10),'rivermeet'))&&!/^hv_/.test(arrive(mk('keepers',11),'rivermeet'))&&!/^hv_/.test(arrive(mk('heralds',11),'rivermeet')));
ok('nobody knows the place until the lead, and nobody can take it',!C.isDiscovered(mk('vigil',11),C.VALE.at)&&C.rumourSkip(mk('vigil',11),C.VALE.at));
{const st=mk('vigil',11);st.world.day=87;ok('some days later, and not before',!/^hv_/.test(arrive(st,'rivermeet'))&&(st.world.day=90,arrive(st,'rivermeet')==='hv_lead'))}
const there=(bell)=>{const st=mk('vigil',11);ok('the lead',arrive(st,'rivermeet')==='hv_lead');pick(st,'home');ok('it is on the map, and in the Journal',C.isDiscovered(st,C.VALE.at)&&C.isDiscovered(st,'pilgrims_stair')&&/Hungry Mile/.test(C.mothCard(st).text));
 ok('only there',!/^hv_/.test(arrive(st,'wheatvale'))&&arrive(st,C.VALE.at)==='hv_arrive');pick(st,'them');ok('then supper',now(st)==='hv_supper');pick(st,'half');ok('then the bell',now(st)==='hv_bell');pick(st,bell);return st};
{const st=there('hold'),b=C.encounterBuilds('wander',null);ok('the gate: seven to get in, five at the least',b.objective.type==='evacuate'&&b.objective.need===5&&b.extras.guests.length===7&&b.builds.length===5,b.builds.length);
 end(st,false);ok('lost: offered again',now(st)==='hv_gate_again');st.world.moves.pending=null;delete st.world.moves.fired.hv_gate_again;ok('or after going away',arrive(st,C.VALE.at)==='hv_gate_again');pick(st,'go');end(st,true);ok('won: morning',now(st)==='hv_morning');
 st.world.moves.pending=null;delete st.world.moves.fired.hv_morning;ok('morning waits for them',arrive(st,C.VALE.at)==='hv_morning');
 pick(st,'in');ok('the soldiers are remembered',st.world.vale.soldiers==='in'&&now(st)==='hv_walk');pick(st,'back');const e=C.encounterBuilds('wander',null);ok('the edge: bring Tolly back, beasts only',e.objective.type==='escort'&&e.extras.guests[0].name==='Tolly Sill'&&C.ENCOUNTERS.wander.enemies.length===4);
 end(st,false);ok('lost: offered again',now(st)==='hv_walk_again');pick(st,'go');end(st,true);ok('then Bess, with three answers',now(st)==='hv_knows'&&C.moveBeat(st).options.length===3);pick(st,'share');
 const r=S.repair(JSON.parse(JSON.stringify(st))).state;ok('the answer is kept, in a save too, and nothing more comes yet',r.world.vale.plan==='share'&&r.world.vale.step===5&&C.isDiscovered(r,C.VALE.at)&&!/^hv_/.test(arrive(st,C.VALE.at))&&/has not let go/.test(C.mothCard(st).text));}
{const st=there('time');ok('asked for time: one soldier less',C.ENCOUNTERS.wander.enemies.length===4,[C.ENCOUNTERS.wander.enemies.length,C.encounterBuilds('wander',null).builds.length,st.world.vale])}
for(const [o,p] of [['now','now'],['spring','spring']]){const st=mk('vigil',11);st.world.vale={step:4,did:{}};ok('Bess waits',arrive(st,C.VALE.at)==='hv_knows');pick(st,o);ok('the plan: '+p,st.world.vale.plan===p)}
console.log(fails?fails+' FAILED':'ALL PASS');
