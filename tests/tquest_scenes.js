// The one-time quest fights' scenes, the rules (data/quest_scenes.js): every reachable one-time fight has one, its tiles are open, its lines fit, its foes end on their own tiles, and the short line and the last words come when they should.
const w=require(process.env.LD||'./real_ld.js')(),C=w.GAME_CAMPAIGN,D=w.GAME_DATA;let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
const Q=Object.fromEntries(Object.entries(C.QUEST_SCENES).filter(([k])=>!/^quest_dg_/.test(k))),st=()=>C.newGame({race:'human'}),at=new Set(Object.values(C.NODES).flatMap(n=>[n.encounter].concat(Object.values(n.encounterBy||{}))));
const want=Object.keys(C.ENCOUNTERS).filter(k=>C.ENCOUNTERS[k].once&&at.has(k)).flatMap(k=>C.ENCOUNTERS[k].options?C.ENCOUNTERS[k].options.map(o=>'quest_'+k+'_'+o.id):['quest_'+k]);
ok('every one-time fight that waits at a place has a scene',want.every(k=>Q[k])&&Object.keys(Q).length===37,want.filter(k=>!Q[k]));
ok('tiles are open and nobody shares one',!C.validateQuestScenes().length,C.validateQuestScenes());
for(const k in Q){const s=st(),X=Q[k],a=C.sceneScript(s,k),n=C.encounterBuilds(X.enc,X.opt||null).builds.length,E=D.maps[X.at].spawns.E,pos={};
  a.cast.forEach(c=>{if(!c.off)pos[c.id]=String(c.at)});a.steps.forEach(x=>{if(x.enter)pos[x.enter]=String(x.at);if(x.walk)pos[x.walk]=String(x.to);if(x.exit)delete pos[x.exit]});
  ok(k+': it ends on the fight, every foe on its own tile',a.steps[a.steps.length-1].seam&&[...Array(n).keys()].every(i=>pos['f'+i]===String(E[i])),pos);
  const all=['','_again','_won'].map(x=>C.sceneScript(s,k+x)),words=all.flatMap(c=>c.steps.flatMap(x=>[x].concat((x.choose||[]).flatMap(o=>o.then))).map(x=>x.say?x.text:x.narrate).filter(Boolean));
  ok(k+': lines fit the box',words.every(t=>t.length<=235)&&!words.some(t=>/undefined|[_*|]/.test(t)),words.filter(t=>t.length>235||/undefined|[_*|]/.test(t)));
  ok(k+': everyone who speaks is there',all.every(c=>{const ids=new Set(c.cast.map(u=>u.id));return c.steps.every(x=>{const id=x.say||x.walk||x.enter||x.pose;return !id||ids.has(id)})}))}
{const s=st();ok('the full scene once, then its short line',C.questScene(s,'bandit_ford',null)==='quest_bandit_ford'&&C.questScene(s,'bandit_ford',null)==='quest_bandit_ford_again');
ok('each side of Felled Grove has its own',C.questScene(s,'felled_grove','help_crown')==='quest_felled_grove_help_crown'&&C.questScene(s,'felled_grove','help_wardens')==='quest_felled_grove_help_wardens');
ok('last words after a win only',C.questAfterScene('bandit_ford',null,{won:true})==='quest_bandit_ford_won'&&!C.questAfterScene('bandit_ford',null,{won:false})&&!C.questAfterScene('wander',null,{won:true}));
const say=(k,cls)=>{const s=st();s.roster[1].primary=cls;s.party=s.roster.map(u=>u.id);return JSON.stringify(C.sceneScript(s,k).steps)};
ok('the class lines, only with the class',/leaving a door open/.test(say('quest_gq_ghouls','necro'))&&!/leaving a door open/.test(say('quest_gq_ghouls','squire'))&&/looked at by something holy/.test(say('quest_gq_shrine_pool','paladin'))&&!/looked at by something holy/.test(say('quest_gq_shrine_pool','squire')))}
console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
