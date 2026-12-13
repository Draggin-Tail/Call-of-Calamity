// Every creature can be met: road packs (with each version at home), dungeon floors, hunts and jobs; every new fight builds. Run: node tplace_monsters.js | grep -v ^PASS
const w=require('./real_ld.js')();const C=w.GAME_CAMPAIGN,D=w.GAME_DATA,S=w.GAME_SAVE;
let fails=0;const ok=(n,c,i)=>{console.log((c?'PASS ':'FAIL ')+n+(c||i===undefined?'':'  ['+JSON.stringify(i)+']'));if(!c)fails++};
setTimeout(()=>{
  const mons=Object.keys(D.classes).filter(k=>D.classes[k].monster),seen=new Set();
  const homes=Object.entries(C.BEAST_HOMES);
  for(const s of C.MONSTER_SETS)for(const at of s.zones)for(const roll of Array.from({length:12},(_, i)=>i/12))C.mixBeasts(s.enemies,at,()=>roll).forEach(e=>seen.add(e.primary));
  for(const e of Object.values(C.ENCOUNTERS))(e.enemies||[]).forEach(u=>seen.add(u.primary));
  ok('every creature can be met',mons.every(m=>seen.has(m)),mons.filter(m=>!seen.has(m)));
  const dead=[];homes.forEach(([v,[b,z]])=>z.split(' ').forEach(at=>{if(!D.classes[v]||!C.MONSTER_SETS.some(s=>s.zones.includes(at)&&s.enemies.some(e=>e.primary===b)))dead.push(v+'@'+at)}));
  ok('every home ground has a pack its version can join',!dead.length,dead);
  ok('away from home a pack stays plain',C.mixBeasts([{primary:'dire_wolf',name:'Dire Wolf'}],'elderwood',()=>0.99)[0].primary==='dire_wolf');
  const bad=[];for(const [id,e] of Object.entries(C.ENCOUNTERS)){if(!(e.job||e.hunt||e.dungeon))continue;try{if(!D.maps[e.map])throw new Error('no map');const i=C.encounterBuilds(id);if(!i.builds.length)throw new Error('empty')}catch(x){bad.push(id+': '+x.message)}}
  ok('every job, hunt and dungeon fight builds',!bad.length,bad.slice(0,5));
  const fl=Object.entries(C.ENCOUNTERS).filter(([k,e])=>e.dungeon),mon=fl.filter(([k,e])=>e.enemies.filter(u=>D.classes[u.primary].monster).length*2>e.enemies.length);
  ok('most dungeon floors are mostly creatures',mon.length*2>fl.length,[mon.length,fl.length]);
  const st={roster:[{level:1}]};ok('a job with a level waits for it',C.jobHidden(st,'old_creditor')&&!C.jobHidden({roster:[{level:19}],world:{}},'old_creditor'));
  const races={};for(const [id,e] of Object.entries(C.ENCOUNTERS)){if(e.arena)continue;const i=C.encounterBuilds(id);if(!i)continue;i.builds.forEach(b=>{if(b.race)races[b.race]=(races[b.race]||0)+1;if(D.classes[b.primary].monster&&b.race)fails++})}
  ok('every people fights somewhere',Object.keys(D.races).every(r=>races[r]),races);
  const f=(x,fac,at,a,b)=>{const q=[a,b,0];return C.enemyRace(x,fac,at,()=>q.shift())};
  ok('a fighter takes the land\'s people, a faction its own, a named person none',f({primary:'rogue',name:'Road Knife'},'outlaws','reed_marsh',0,0.9)==='orc'&&f({primary:'rogue',name:'Guild Knife'},'anvil','reed_marsh',0.9,0)==='dwarf'&&f({primary:'warlord',name:'Lord Marshal Voss'},'crown','ironforge',0,0)===undefined);
  ok('the campaign data is sound',!C.validate().length,C.validate().slice(0,3));
  console.log(fails?fails+' failures':'ALL PASS');process.exit(0);
},1500);
