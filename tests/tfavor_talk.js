// What is said when a favor fight opens, and new foes when a favor comes round again (data/favor_talk.js).
const w=require(process.env.LD||'./real_ld.js')(),C=w.GAME_CAMPAIGN,J=w.GAME_FAVOR_JOBS,D=w.GAME_DATA;let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i).slice(0,600)+']'));if(!c)fails++};
ok('every favor has its lines, and everyone who speaks is there',!C.validateFavorTalk().length,C.validateFavorTalk());
const far=id=>['archer','marksman','tracker'].includes(id),A=C.asksApi;
const start=(f,id,flav)=>{const s=C.newGame({race:'human'});s.factions.rank=null;const a=A.store(s);a.f=f;const at='wayfarers_rest';s.world.location=at;a.favor={f,at,job:id,flav:flav||null,day:1,exp:99};return s};
let bad=[],names=new Set(),races=new Set(),classes=new Set();const keep=A.sync;
for(const f in J.jobs)for(const j of J.jobs[f]){const s=C.newGame({race:'human'}),v={f,job:j.id,at:'wayfarers_rest',flav:f==='realm'?(j.flavours||['crown'])[0]:null},k=f+'/'+j.id,make=()=>C.favorCast(s,v,J.build(j,5,v.flav,4)),a0=JSON.stringify(J.build(j,5,v.flav,4)),a=make();
  if(JSON.stringify(a)!==a0)bad.push(k+' changed the first time');C.favorSettled(s,v);const b=make(),b2=make();C.favorSettled(s,v);const c=make();
  if(JSON.stringify(b)!==JSON.stringify(b2))bad.push(k+' rolls twice');if(JSON.stringify(b.enemyBuilds)===JSON.stringify(c.enemyBuilds)&&j.foes.length>1)bad.push(k+' same foes again');
  if(b.map!==a.map||JSON.stringify(b.positions)!==JSON.stringify(a.positions)||b.enemyBuilds.length!==a.enemyBuilds.length||b.enemyBuilds.some((e,i)=>e.level!==a.enemyBuilds[i].level))bad.push(k+' changed the fight itself');
  b.enemyBuilds.forEach((e,i)=>{if(!D.classes[e.primary])bad.push(k+' class '+e.primary);if(far(a.enemyBuilds[i].primary)!==far(e.primary))bad.push(k+' swapped near and far');if(/undefined/.test(e.name)||e.name.length>28||/(Chief|Captain|Boss) \w+ \w/.test(e.name)||i>0&&e.name.startsWith(a.enemyBuilds[0].name+' '))bad.push(k+' name '+e.name);names.add(e.name);races.add(e.race);classes.add(e.primary)});
  ((b.extras||{}).spawns||[]).forEach(x=>x.kinds.forEach(q=>{if(!D.classes[q])bad.push(k+' wave '+q)}));
  if(j.kind==='take alive'){const old=a.enemyBuilds[0].name.split(' ').pop(),t=JSON.stringify(b);if(new RegExp('\\b'+old+'\\b').test(t))bad.push(k+' still names '+old);}}
ok('the first time the written foes, then new ones, steady for one favor, in the same fight',!bad.length,bad);ok('a mix of people and classes',races.size>=6&&classes.size>=10,[...races,...classes]);console.log([...names].slice(0,24).join(', '));
// the lines
{const s=C.newGame({race:'human'}),v={f:'crown',job:'hold_gate',at:'wayfarers_rest'};const sync0=A.sync;const a=A.store(s);a.favor=v;A.sync=()=>a;C.asksApi.sync=()=>a;
  ok('the first time, its own lines',C.favorOpening(s).map(l=>l.who).join()==='Mutineer Sergeant,Mutineer');a.done={'crown/hold_gate':1};const got=Array.from({length:8},()=>C.favorOpening(s)[0].text);ok('after that, one line, none twice until the list is done',new Set(got).size===8&&got.every(t=>C.FAVOR_LINES.deserters.includes(t)),got);
  a.favor={f:'crown',job:'wayside_shrine',at:v.at};a.done['crown/wayside_shrine']=1;ok('the dead stay silent',C.favorOpening(s)[0].who==='');a.favor={f:'realm',job:'champion_duel',at:v.at,flav:'crown'};a.done['realm/champion_duel']=3;const d=C.favorOpening(s)[0];ok('the champion speaks for himself',d.who===0&&C.FAVOR_LINES.duel.includes(d.text));A.sync=sync0}
console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
