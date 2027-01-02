// The raid on Wick House (data/wick_house.js; design/unbroken_ring_quest.md): only for the Vigil's own and only some days after the letter from the Vale, the fight is offered again when lost,
// whom they suspect and who wrote the name are kept, and nothing says who opened the door. Run: cd tests && node twick_house.js | grep -v ^PASS
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,LO=w.GAME_LOADOUT;let fails=0;
const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const all=C.MOVES.filter(m=>m.stranger);C.MOVES.length=0;C.MOVES.push(...all);
const mk=(side,step)=>{const st=C.newGame({race:'human',name:'T'});st.world.flags.guide_off=1;st.roster[0].level=43;st.roster[0].xp=LO.xpForLevel(43);st.world.day=120;st.world.moth={state:'woke',given:side,seen:{keepers:1,vigil:1,heralds:1}};st.world.secret={side,rank:2,day:50};st.world.vroad={step:6,last:70,did:{}};st.world.hollow={step:11,last:86,jobs:[],did:{}};st.world.vale={step,last:116,plan:'now',did:{}};return st};
const arrive=(st,at)=>{st.world.location=at;const b=C.checkMoves(st,at);return b&&b.id},now=st=>(C.moveBeat(st)||{}).id,pick=(st,o)=>{const r=C.chooseMove(st,o);if(!r||!r.ok)ok('answer '+o,false,r);return r},end=(st,won)=>C.applyEncounterResult(st,'wander',null,{won,kills:[],unitStats:{}});
ok('the data checks are clean',!C.validateWick().length&&!C.validateVale().length&&!C.validateCast().length,C.validateWick().concat(C.validateVale(),C.validateCast()));
ok('not before the letter, and not for the others',!/^wk_/.test(arrive(mk('vigil',7),'rivermeet'))&&!/^wk_/.test(arrive(mk('keepers',8),'rivermeet'))&&!/^wk_/.test(arrive(mk('heralds',8),'rivermeet')));
{const st=mk('vigil',8);st.world.day=117;ok('some days later, and not before',!/^wk_/.test(arrive(st,'rivermeet'))&&(st.world.day=120,arrive(st,'rivermeet')==='wk_ask'))}
ok('nobody knows the house, and no rumor tells of it',!C.isDiscovered(mk('vigil',8),C.WICK.at)&&C.rumourSkip(mk('vigil',8),C.WICK.at));
for(const [sus,wrote] of [['rhys','you'],['averil','averil'],['sera','none'],['none','you']]){const st=mk('vigil',8);arrive(st,'rivermeet');pick(st,'yes');ok('it is on the map, and in the Journal',C.isDiscovered(st,C.WICK.at)&&/pie/.test(C.mothCard(st).text));
 ok('supper, only there',!/^wk_/.test(arrive(st,'wheatvale'))&&arrive(st,C.WICK.at)==='wk_supper');pick(st,'toast');ok('then the night',now(st)==='wk_night');pick(st,'who');const b=C.encounterBuilds('wander',null);
 ok('Dunmore is the one to beat',b.objective.type==='leader'&&b.objective.leader===0&&C.ENCOUNTERS.wander.enemies[0].name==='Dunmore the Hand'&&b.builds[0].name==='Dunmore the Hand',b.objective);
 end(st,false);ok('lost: offered again',now(st)==='wk_night_again');st.world.moves.pending=null;delete st.world.moves.fired.wk_night_again;ok('or after going away',arrive(st,C.WICK.at)==='wk_night_again');pick(st,'go');end(st,true);ok('won: the open door',now(st)==='wk_door');pick(st,'seed');
 ok('then the keys',now(st)==='wk_keys');st.world.moves.pending=null;delete st.world.moves.fired.wk_keys;ok('which wait for them',arrive(st,C.WICK.at)==='wk_keys');pick(st,sus);ok('then the morning',now(st)==='wk_morning');pick(st,wrote);
 const r=S.repair(JSON.parse(JSON.stringify(st))).state,v=r.world.wick;ok('whom they suspect and who wrote it are kept',v.step===5&&v.suspect===(sus==='sera'?'seraphine':sus)&&v.wrote===wrote&&!/^wk_/.test(arrive(st,C.WICK.at))&&/token is gone/i.test(C.mothCard(st).text),v);}
console.log(fails?fails+' FAILED':'ALL PASS');
