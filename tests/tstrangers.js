// The strangers (data/strangers.js; design/heralds_and_vigil.md): opened by level and not by rank, one at a time with days between, never over another
// story scene, nobody says who they are and no screen can tell, the box and its four endings, the road fight, the vanished man, the last evening,
// and old saves. Run: cd tests && node tstrangers.js | grep -v ^PASS
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,D=w.GAME_DATA,LO=w.GAME_LOADOUT;let fails=0;
const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const mine=C.MOVES.filter(m=>/^rl_/.test(m.id)),others=C.MOVES.filter(m=>!m.stranger);
const alone=go=>{C.MOVES.length=0;C.MOVES.push(...mine);try{return go()}finally{C.MOVES.length=0;C.MOVES.push(...others,...mine)}};   // the strangers by themselves
const mk=(lv,at)=>{const st=C.newGame({race:'human',name:'T'});st.world.flags.guide_off=1;st.roster[0].level=lv;st.roster[0].xp=LO.xpForLevel(lv);st.world.location=at||'rivermeet';st.world.day=10;return st};
const arrive=(st,at,days)=>{st.world.location=at;st.world.day+=days===undefined?3:days;return C.checkMoves(st,at)};
const LV=C.STRANGERS.level;ok('a long lead-in, all of it before the chapter opens at 40',LV.rl_stone>=10&&Object.values(LV).every(x=>x<40)&&LV.rl_three===Math.max(...Object.values(LV)));
ok('the data checks are clean',!C.validateStrangers().length,C.validateStrangers());
ok('the cast checks stay clean',!C.validateCast().length,C.validateCast().slice(0,3));
ok('fourteen beats, five of them acted',mine.length===14&&mine.filter(m=>C.SCENES[m.id]).length===5,[mine.length]);

alone(()=>{
  ok('nothing below the first level',!arrive(mk(LV.rl_stone-1),'kingsway_cross')&&!arrive(mk(LV.rl_stone-1),'rivermeet'));
  { const st=mk(LV.rl_stone),b=arrive(st,'kingsway_cross');ok('the first level, no rank at all: the man on the stone',b&&b.id==='rl_stone'&&!S.sworn(st),b&&b.id);
    const h0=st.factions.history.length,r=C.chooseMove(st,'listen');ok('the answer is played and remembered',r.ok&&r.lines.length===2&&st.world.strangers.did.rl_stone==='listen');
    ok('it moves what they think of you, unseen: no history, not met, no change to report',C.regard(st,'heralds')===8&&st.factions.history.length===h0&&!S.isMet(st,'heralds')&&!r.changes&&!D.factions.heralds); }
  { const st=mk(45),seen=[],at=['rivermeet','wheatvale','kingsway_cross','applecourt'];let days=0,last=null,tight=false;
    for(let i=0;i<120&&!(st.world.strangers||{}).ready;i++){const b=arrive(st,at[i%4],1);days++;if(!b)continue;const soon=/^rl_box_|_won$/.test(b.id);if(last!==null&&!soon&&days-last<3)tight=true;last=days;seen.push(b.id);
      if(b.id==='rl_hoods'){C.chooseMove(st,'fight');ok('the road fight waits in the road slot',st.world.wander&&st.world.wander.enc.stranger==='rl_hoods'&&!!D.maps[st.world.wander.enc.map]&&C.encounterBuilds('wander',null).builds.length>=3);
        C.applyEncounterResult(st,'wander',null,{won:false,kills:[],unitStats:{}});ok('a loss leaves it to be tried again',st.world.strangers.did.rl_hoods===undefined);
        C.applyEncounterResult(st,'wander',null,{won:true,kills:[],unitStats:{}});st.world.wander=null;ok('a win brings her thanks at once',C.moveBeat(st)&&C.moveBeat(st).id==='rl_hoods_won');seen.push('rl_hoods_won');C.chooseMove(st,'name');continue;}
      C.chooseMove(st,b.options[0].id);}
    ok('a high-level save meets them all in turn, the three of them last',seen[seen.length-1]==='rl_three'&&new Set(seen).size===seen.length&&seen.length>=13,seen);
    ok('with days between',!tight);ok('and none of them twice',!arrive(st,'rivermeet',9)&&!arrive(st,'kingsway_cross',9)); }
  { // the box
    const box=()=>{const st=mk(LV.rl_box);st.world.strangers={did:{rl_stone:1,rl_washing:1,rl_forget:1,rl_barefoot:1}};const b=arrive(st,'rivermeet');ok('the box is offered after the first supper',b&&b.id==='rl_box',b&&b.id);C.chooseMove(st,'take');return st};
    let st=box();ok('nobody asks for it where you got it',!arrive(st,'rivermeet',1));
    let b=arrive(st,'wheatvale',1);ok('kept shut: two ways to hand it over',b&&b.id==='rl_box_given'&&b.options.map(o=>o.id).join()==='whole,ask',b&&b.options);
    let g=st.inventory.gold;C.chooseMove(st,'whole');ok('and it pays',st.inventory.gold>g&&st.world.strangers.box==='done');ok('once',!arrive(st,'applecourt',1)||C.moveBeat(st).id!=='rl_box_given');
    st=box();b=arrive(st,'golden_reach',1);ok('a night on the road with it',b&&b.id==='rl_box_night',b&&b.id);g=st.inventory.gold;C.chooseMove(st,'open');ok('opened, it pays more',st.inventory.gold>g);
    b=arrive(st,'wheatvale',1);ok('opened: own up or lie',b&&b.options.map(o=>o.id).join()==='admit,lie',b&&b.options);const k=C.regard(st,'keepers');C.chooseMove(st,'lie');ok('a lie is not believed',C.regard(st,'keepers')<k); }
  { const st=mk(LV.rl_gone);st.world.strangers={did:{}};let b=arrive(st,'kingsway_cross');ok('he is there before he is gone',b.id==='rl_stone');C.chooseMove(st,'bread');b=arrive(st,'kingsway_cross');ok('and then he is gone',b&&b.id==='rl_gone',b&&b.id); }
  { const st=mk(LV.rl_widow,'cradlepine');const b=arrive(st,'cradlepine');ok('a party in the elven lands meets them too',b&&C.MOVES.find(m=>m.id===b.id).small,b&&b.id); }
});
{ const st=mk(LV.rl_widow),X={id:'zz_test',who:'harte',at:'rivermeet',trip:()=>true,setup:'x',lines:['y'],options:[{id:'a',label:'a',go:()=>({})}]};C.MOVES.push(X);st.world.strangers={did:{}};
  const M=mine.find(m=>m.id==='rl_washing');st.world.location='rivermeet';ok('never while another story scene is due there',!M.trip(st));C.MOVES.splice(C.MOVES.indexOf(X),1); }
{ const st=mk(LV.rl_hoods);delete st.world.strangers;const r=S.repair(JSON.parse(JSON.stringify(st)));ok('an old save loads',!!r.state&&!r.state.world.strangers); }
console.log(fails?fails+' FAILED':'ALL PASS');
