// The Lamplighter's Road (data/vigil_road.js; design/relic_questlines.md, "The Vigil's opener"): only for the Vigil's own, in the human land, in order and days
// apart, both fights built and settled (won goes on, lost comes back), the Journal line, saves. Run: cd tests && node tvigil_road.js | grep -v ^PASS
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,LO=w.GAME_LOADOUT;let fails=0;
const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const mine=C.MOVES.filter(m=>m.stranger);C.MOVES.length=0;C.MOVES.push(...mine);
const mk=side=>{const st=C.newGame({race:'human',name:'T'});st.world.flags.guide_off=1;st.roster[0].level=40;st.roster[0].xp=LO.xpForLevel(40);st.world.day=50;st.world.moth={state:'woke',given:side,seen:{keepers:1,vigil:1,heralds:1}};st.world.secret={side,rank:1,day:50};return st};
const arrive=(st,at,days)=>{st.world.location=at;st.world.day+=days===undefined?2:days;const b=C.checkMoves(st,at);return b&&b.id},pick=(st,o)=>C.chooseMove(st,o),res=won=>({won,kills:[],unitStats:{}}),now=st=>(C.moveBeat(st)||{}).id;
ok('the data checks are clean',!C.validateVroad().length&&!C.validateCast().length,C.validateVroad().concat(C.validateCast()));
for(const f of ['keepers','heralds'])ok('not for the '+f,!arrive(mk(f),'rivermeet',5)&&/sent for/.test(C.mothCard(mk(f)).text));
{const st=mk('vigil');ok('not the same day, not in the wild, not outside the human land',!arrive(st,'rivermeet',0)&&!arrive(st,'golden_reach',3)&&!arrive(st,'cradlepine',1));ok('the Journal says where to look',/town or village of the /.test(C.mothCard(st).text))}
const upTo=(st,n)=>{for(const id of ['vr_received','vr_miracles'].slice(0,n)){const g=arrive(st,'rivermeet');ok('in order: '+id,g===id,g);pick(st,C.moveBeat(st).options[0].id);ok('and not two at once',!arrive(st,'wheatvale',1))}return st};
for(const [id,o,win,again,step] of [['vr_lighting','stand','vr_lit','vr_square_again',3],['vr_plague','speak','vr_bearers_in','vr_lane_again',4]]){
  const st=upTo(mk('vigil'),2);if(step===4)Object.assign(st.world.vroad,{step:3});ok('then '+id,arrive(st,'wheatvale')===id);const r=pick(st,o),b=C.encounterBuilds('wander',null);
  ok(id+': the fight can be built, with its aim and its people',r.ok&&b.builds.length>=3&&!!b.objective&&!!b.extras&&!!b.firstStrike,b&&{n:b.builds.length,o:b.objective});
  C.applyEncounterResult(st,'wander',null,res(false));ok(id+': lost, and the road goes on',!st.world.wander&&!now(st)&&st.world.vroad.step===step-1&&/try again/.test(C.mothCard(st).text));
  const g=arrive(st,'rivermeet');ok(id+': it is offered again',g===again,g);pick(st,'wait');ok(id+': it can wait',!arrive(st,'rivermeet',1)&&arrive(st,'wheatvale',1)===again);pick(st,C.moveBeat(st).options[0].id);C.applyEncounterResult(st,'wander',null,res(false));ok(id+': and a second loss too',arrive(st,'rivermeet')===again);
  pick(st,C.moveBeat(st).options[0].id);const reg=C.regard(st,'vigil');C.applyEncounterResult(st,'wander',null,res(true));ok(id+': won, and they say so',now(st)===win&&st.world.vroad.step===step&&C.regard(st,'vigil')>reg,[now(st),st.world.vroad]);pick(st,C.moveBeat(st).options[0].id)}
{const st=mk('vigil');st.world.vroad={step:4,last:50,did:{}};ok('last, the voice',arrive(st,'rivermeet')==='vr_voice');pick(st,'who');ok('and then nothing until the pass',!arrive(st,'rivermeet',20)&&/mountains/.test(C.mothCard(st).text));const r=S.repair(JSON.parse(JSON.stringify(st)));ok('a save keeps it',r.state.world.vroad.step===5)}
{const st=mk('vigil');st.world.moth.kept=50;delete st.world.moth.given;ok('with the moth kept, too',arrive(st,'rivermeet')==='vr_received')}
console.log(fails?fails+' FAILED':'ALL PASS');
