// Comrades join the game (design/comrade_classes.md, wiring phase 1): the join scenes at each join point, the path head start, waiting for room,
// parting ways and taking them back, following you out (or going, if you leave for a faction at war with theirs), a faction's fall, the common
// room, and old saves with Thorne recruited. Run: cd tests && node tcomrade_join.js | grep -v ^PASS
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,D=w.GAME_DATA,LO=w.GAME_LOADOUT;let fails=0;
const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
const mk=(lv)=>{const st=C.newGame({race:'human',name:'T'});st.inventory.gold=1000;if(lv){st.roster[0].xp=LO.xpForLevel(lv);st.roster[0].level=lv;}return st};
const rankTo=(st,f,n)=>{S.joinRank(st,f,{force:true,leave:true});while(S.getRank(st,f).rank<n&&S.promote(st,f,{force:true}).ok);};
const at=(st,p,id)=>{st.world.location=p;C.checkMoves(st,p);if(st.world.moves)st.world.moves.pending=null;return C.startMove(st,id)};   // other scenes due there are set aside
const fill=st=>{while(st.roster.length<S.RULES.rosterCap)st.roster.push(S.makeUnit(st,{primary:'squire',name:'Filler '+st.roster.length}))};

ok('the comrade data checks are clean',C.validateComrades().length===0,C.validateComrades());
ok('the cast checks stay clean',!C.validateCast||C.validateCast().length===0,C.validateCast&&C.validateCast().slice(0,3));
ok('Wat, Kit and Nell can speak in scenes',['corley','kit','nell'].every(k=>C.SPEAKERS[k]));

// the join scenes, one per faction, at the join point
const JOIN={corley:['crown',2,'crown_keep'],kit:['broken_banner',2,'outlaws_rest'],marsh:['syndicate',4,'river_cities'],thorne:['synod',3,'voldun']};
for(const [id,[f,n,hall]] of Object.entries(JOIN)){
  let st=mk(6);rankTo(st,f,n-1);ok(id+': no scene below the join rank',!at(st,hall,'comrade_'+id));
  rankTo(st,f,n);const b=at(st,hall,'comrade_'+id);
  ok(id+': the scene comes at '+f+' rank '+n+' in the hall',b&&b.id==='comrade_'+id,b&&b.id);
  if(!b||b.id!=='comrade_'+id)continue;
  ok(id+': the scene has lines and two choices',(b.lines||[]).length>=2&&b.options.map(o=>o.id).join()==='take,later');
  const r1=C.chooseMove(st,'later');ok(id+': "Not yet" brings it back',r1.ok&&!st.roster.some(u=>u.comrade===id)&&C.movesHere(st,hall).some(m=>m.id==='comrade_'+id));
  C.startMove(st,'comrade_'+id);const r2=C.chooseMove(st,'take'),u=st.roster.find(x=>x.comrade===id);
  ok(id+': taken on, joins at the leader\'s level',r2.ok&&u&&u.level===6&&u.primary===D.comrades[id].cls,u&&[u.level,u.primary]);
  ok(id+': with a head start down the path',u&&C.COMRADES.paths[id].slice(0,2).every(c=>u.unlocked.includes(c))&&S.isMastered(u,C.COMRADES.paths[id][0]));
  ok(id+': and still just two of their own skills',u&&S.knownSkills(u,D.comrades[id].cls).length===2);
  ok(id+': the scene does not come again',!at(st,hall,'comrade_'+id));
}
{ const st=mk(4);st.world.flags.hw_sworn=1;st.world.location='hearthstone_priory';ok('nell: no scene before the Hearthwatch\'s quest 4',!at(st,'hearthstone_priory','comrade_nell'));
  C.jobsOf(st).hw_q4={state:'done'};const b=at(st,'hearthstone_priory','comrade_nell');ok('nell: the scene comes after quest 4, at the Priory',b&&b.id==='comrade_nell',b&&b.id);
  C.chooseMove(st,'take');const u=st.roster.find(x=>x.comrade==='nell');ok('nell: joins as the Carter',u&&u.primary==='carter'&&u.level===4); }

// the head start: about a unit of that level, spent down the path in order
{ const st=mk(1),u=S.makeComrade(st,'kit',{level:1}),r=C.comradeHeadStart(u,'kit',1);ok('a level 1 comrade has no head start',r.spent===0&&!u.learned.squire);
  const st2=mk(10),u2=S.makeComrade(st2,'kit',{level:10}),r2=C.comradeHeadStart(u2,'kit',10);
  ok('at level 10 the head start is 3,600 JP, all spent or left in the last class',r2.spent+r2.left===3600&&S.jpOf(u2,r2.last)>=r2.left,r2);
  ok('the path is walked in order: Squire, Scout, then Archer mastered, Marksman begun',['squire','scout','archer'].every(c=>S.isMastered(u2,c))&&u2.unlocked.includes('marksman')&&S.knownSkills(u2,'marksman').length>1);
  ok('his secondary is the furthest class on the path',u2.secondary==='marksman',u2.secondary); }

// a full roster: they wait at the hall
{ const st=mk(5);fill(st);rankTo(st,'crown',2);at(st,'crown_keep','comrade_corley');const r=C.chooseMove(st,'take');
  ok('a full roster: Wat waits',r.ok&&!st.roster.some(u=>u.comrade==='corley')&&C.comradeRecord(st,'corley').state==='waiting');
  ok('the hall\'s sheet shows him waiting, with no room',C.comradesHere(st,'crown_keep').some(c=>c.id==='corley'&&c.waiting&&!c.can));
  st.roster.pop();st.world.location='heralds_cross';const t=C.travel(st,'crown_keep');
  ok('back at the hall with room, he joins',(st.world.wander||!t.ok)?true:st.roster.some(u=>u.comrade==='corley')&&(t.events||[]).some(e=>e.id==='comrade_joins'),t&&t.reason);
  if(!st.roster.some(u=>u.comrade==='corley')){st.world.wander=null;st.world.location='crown_keep';const k=C.comradeTakeBack(st,'corley');ok('or from the hall\'s card',k.ok&&st.roster.some(u=>u.comrade==='corley'),k);} }

// parting ways and coming back
{ const st=mk(5);rankTo(st,'broken_banner',2);at(st,'outlaws_rest','comrade_kit');C.chooseMove(st,'take');const u=st.roster.find(x=>x.comrade==='kit');
  u.gear.body=u.gear.body||'leather_jerkin';const items0=Object.values(st.inventory.items).reduce((a,b)=>a+b,0),gearN=Object.values(u.gear).filter(Boolean).length,lv=u.level,known=S.knownSkills(u,'outrider').join();
  st.party=[st.roster[0].id,u.id];
  ok('Kit can part ways',C.comradeCanPart(st,u.id).ok);
  ok('an ordinary unit cannot',!C.comradeCanPart(st,st.roster[0].id).ok);
  const r=C.comradePart(st,u.id);
  ok('parting: out of the roster and the party, with a line',r.ok&&!st.roster.some(x=>x.comrade==='kit')&&!st.party.includes(u.id)&&!!r.text);
  ok('his gear goes to the stash',Object.values(st.inventory.items).reduce((a,b)=>a+b,0)===items0+gearN);
  ok('while you serve the Banner he is taken back at Outlaw\'s Rest',C.comradePlace(st,'kit')==='outlaws_rest'&&C.comradesHere(st,'outlaws_rest').some(c=>c.id==='kit'&&c.can));
  st.world.location='gullsong';ok('not elsewhere',!C.comradeTakeBack(st,'kit').ok);
  st.world.location='outlaws_rest';const k=C.comradeTakeBack(st,'kit'),u2=st.roster.find(x=>x.comrade==='kit');
  ok('taken back, he keeps his level and skills',k.ok&&u2&&u2.level===lv&&S.knownSkills(u2,'outrider').join()===known&&u2.id===u.id);
}

// leaving their faction: they follow, unless you leave for a faction at war with theirs
{ const st=mk(5);rankTo(st,'crown',2);at(st,'crown_keep','comrade_corley');C.chooseMove(st,'take');
  S.leaveRank(st,'crown');const c=C.comradeRecord(st,'corley');
  ok('leaving the Crown: Wat follows you out',c.followed&&st.roster.some(u=>u.comrade==='corley'));
  ok('the news says so',C.comradeNotesTake(st).some(t=>/Wat Corley/.test(t)));
  C.comradePart(st,st.roster.find(u=>u.comrade==='corley').id);
  ok('once he has followed you out, he waits at Herald\'s Cross',C.comradePlace(st,'corley')==='heralds_cross');
  rankTo(st,'crown',1);ok('and still there if you rejoin the Crown',C.comradePlace(st,'corley')==='heralds_cross'); }
{ const st=mk(5);rankTo(st,'crown',2);at(st,'crown_keep','comrade_corley');C.chooseMove(st,'take');
  C.relDeclareWar(st,'crown','broken_banner');ok('(the Crown and the Banner are at war)',C.relAtWar(st,'crown','broken_banner'));
  const items0=Object.values(st.inventory.items).reduce((a,b)=>a+b,0);
  S.joinRank(st,'broken_banner',{force:true,leave:true,outcast:true});
  ok('leaving the Crown for the Banner at war with it: Wat goes',!st.roster.some(u=>u.comrade==='corley')&&C.comradeRecord(st,'corley').state==='gone');
  ok('his gear is left in your stash',Object.values(st.inventory.items).reduce((a,b)=>a+b,0)>items0);
  ok('and he is not found anywhere',C.comradePlace(st,'corley')===null);
  ok('nor offered again',!at(st,'crown_keep','comrade_corley')); }
{ const st=mk(5);rankTo(st,'syndicate',4);at(st,'river_cities','comrade_marsh');C.chooseMove(st,'take');
  C.afterFall(st,'syndicate','crown','river_cities');ok('the Syndicate falls: Marsh follows you',C.comradeRecord(st,'marsh').followed&&st.roster.some(u=>u.comrade==='marsh')); }

// the common room
{ const st=mk(5);rankTo(st,'crown',2);st.world.location='crown_keep';const before=C.lifeTalk(st,'crown_keep','common');
  at(st,'crown_keep','comrade_corley');C.chooseMove(st,'take');
  const rm=(C.lifeHall(st,'crown_keep')||[]).find(r=>r.id==='common'),t=C.lifeTalk(st,'crown_keep','common');
  ok('with Wat in your company his stool is empty',rm&&rm.away&&t&&t.mood==='away'&&/Wat/.test(t.text)&&C.lifeTopics(st,'crown_keep','common').length===0,{rm,t,before:before&&before.name}); }

// old saves: Thorne recruited as an Inquisitor
{ const st=mk(6);const u=S.makeUnit(st,{primary:'inquisitor',name:'Brannoc Thorne',race:'human',level:7});st.roster.push(u);st.world.flags.thorne_recruited=3;
  const r=S.repair(JSON.parse(JSON.stringify(st))),s2=r.state,t=s2.roster.find(x=>x.name==='Brannoc Thorne');
  ok('an old save\'s Thorne becomes the Witch-hunter comrade',t&&t.comrade==='thorne'&&t.primary==='witch_hunter'&&t.secondary==='inquisitor'&&S.knownSkills(t,'witch_hunter').length===2,t&&[t.comrade,t.primary,t.secondary]);
  ok('he stays, whatever the faction, and keeps his level',t.level===7&&s2.world.comrades.thorne.state==='joined'&&s2.world.comrades.thorne.followed);
  ok('the save checks pass',S.validate(s2).length===0,S.validate(s2).slice(0,3));
  rankTo(s2,'synod',3);ok('and the rank-3 scene does not offer him twice',!at(s2,'voldun','comrade_thorne'));
  const r2=S.repair(JSON.parse(JSON.stringify(s2)));ok('repair is safe to run twice',r2.state.roster.filter(x=>x.comrade==='thorne').length===1); }
{ const st=mk(6);st.world.flags.thorne_waiting=4;const s2=S.repair(JSON.parse(JSON.stringify(st))).state;
  ok('an old save\'s Thorne still waiting for room waits at Orchard Row',s2.world.comrades.thorne.state==='waiting'&&C.comradePlace(s2,'thorne')==='orchard_row'&&!s2.world.flags.thorne_waiting); }
{ const st=mk(6);st.world.flags.thorne_beaten=1;st.world.dossier={got:{},secrets:{},resolved:{},proof:{forbidden_hoard:{held:true}},inf:{},news:[]};
  const b=C.startMove(st,'thorne_parley')||C.checkMoves(st,st.world.location);
  if(b&&b.id==='thorne_parley'){C.chooseMove(st,'show');ok('an outsider who shows him the Ledger no longer recruits him',!st.roster.some(u=>/Thorne/.test(u.name))&&st.world.flags.thorne_turned!==undefined);
    rankTo(st,'synod',3);const b2=at(st,'voldun','comrade_thorne');ok('he joins at Synod rank 3, remembering the Ledger',b2&&b2.id==='comrade_thorne'&&/Ledger/.test(JSON.stringify(b2.lines)));}
  else ok('(the parley could be staged)',false,b&&b.id); }

console.log(fails?fails+' FAILED':'ALL PASS');
