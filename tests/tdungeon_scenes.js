// The scenes at the dungeons' mouths (data/dungeon_scenes.js): every dungeon has one, tiles are open, lines fit, foes end on their own tiles; first time, short line until the first floor is beaten, last words once.
const w=require(process.env.LD||'./real_ld.js')(),C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,D=w.GAME_DATA;let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
const Q=Object.fromEntries(Object.entries(C.QUEST_SCENES).filter(([k])=>/^quest_dg_/.test(k))),st=()=>C.newGame({race:'human'}),plot=Object.keys(C.DUNGEONS).filter(k=>C.DUNGEONS[k].plot);
ok('every dungeon has a scene at its mouth, and every stronghold one before its last fight',Object.keys(C.DUNGEONS).every(k=>Q['quest_dg_'+k+'_1'])&&plot.length===4&&plot.every(k=>Q['quest_dg_'+k+'_3'])&&Object.keys(Q).length===29);
ok('tiles are open and nobody shares one',!C.validateQuestScenes().length,C.validateQuestScenes());
for(const k in Q){const s=st(),X=Q[k],a=C.sceneScript(s,k),n=C.encounterBuilds(X.enc,X.opt||null).builds.length,E=D.maps[X.at].spawns.E,pos={};
  a.cast.forEach(c=>{if(!c.off)pos[c.id]=String(c.at)});a.steps.forEach(x=>{if(x.enter)pos[x.enter]=String(x.at);if(x.walk)pos[x.walk]=String(x.to);if(x.exit)delete pos[x.exit]});
  ok(k+': it ends on the fight, every foe on its own tile',a.steps[a.steps.length-1].seam&&[...Array(n).keys()].every(i=>pos['f'+i]===String(E[i])),pos);
  const all=['','_again','_won'].filter(x=>C.SCENES[k+x]).map(x=>C.sceneScript(s,k+x)),words=all.flatMap(c=>c.steps.flatMap(x=>[x].concat((x.choose||[]).flatMap(o=>o.then))).map(x=>x.say?x.text:x.narrate).filter(Boolean));
  ok(k+': lines fit the box',words.every(t=>t.length<=235)&&!words.some(t=>/undefined|[_*|]/.test(t)),words.filter(t=>t.length>235||/undefined|[_*|]/.test(t)));
  ok(k+': everyone who speaks is there',all.every(c=>{const ids=new Set(c.cast.map(u=>u.id));return c.steps.every(x=>{const id=x.say||x.walk||x.enter||x.pose;return !id||ids.has(id)})}))}
{const s=st(),win=e=>C.applyEncounterResult(s,e,null,{won:true,kills:[],survivors:[],party:s.roster.map(u=>u.id)}),lose=e=>C.applyEncounterResult(s,e,null,{won:false,kills:[],survivors:[],party:s.roster.map(u=>u.id)}),play=()=>C.questScene(s,C.dungeonFight(s,'rat_run_warren'),null),K='quest_dg_rat_run_warren_1';
ok('the scene first',play()===K);lose('dg_rat_run_warren_1');ok('the short line after a loss',play()===K+'_again');
win('dg_rat_run_warren_1');ok('no last words after one floor',!C.questAfterScene('dg_rat_run_warren_1',null,{won:true},s));ok('a deeper floor has none',play()===null);lose('dg_rat_run_warren_2');ok('nothing once the first floor has been beaten',play()===null);
for(const i of [1,2,3])win('dg_rat_run_warren_'+i);ok('last words when it is cleared the first time',C.questAfterScene('dg_rat_run_warren_3',null,{won:true},s)===K+'_won');
s.world.day+=99;ok('a later run is silent',play()===null);for(const i of [1,2,3])win('dg_rat_run_warren_'+i);ok('and has no last words',!C.questAfterScene('dg_rat_run_warren_3',null,{won:true},s));
const o=st();o.world.dungeons={rat_run_warren:{stage:0,cleared:false,clearedDay:1,clears:2}};ok('a save that has cleared it before hears nothing',C.questScene(o,'dg_rat_run_warren_1',null)===null)}
{const s=st(),B='dg_oath_vault_3';ok('a stronghold\'s leader speaks once',C.questScene(s,B,null)==='quest_'+B&&C.questScene(s,B,null)===null);s.world.dungeons={oath_vault:{clears:1}};ok('and the plot keeps his last words',!C.questAfterScene(B,null,{won:true},s));
const say=x=>JSON.stringify(C.sceneScript(x,'quest_'+B).steps),h=st();h.factions.history.push({day:1,faction:'crown',delta:-5,reason:'left the ranks'});ok('he knows who once served him, and only them',!/You stood in my hall/.test(say(st()))&&/You stood in my hall/.test(say(h)))}
{const say=cls=>{const s=st();s.roster[1].primary=cls;s.party=s.roster.map(u=>u.id);return JSON.stringify(C.sceneScript(s,'quest_dg_muster_below_1').steps)};ok('the Necromancer\'s line, only with one',/It is not a spell/.test(say('necro'))&&!/It is not a spell/.test(say('squire')))}
console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
