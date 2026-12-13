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
  const h=Object.entries(C.HUNTS);ok('a plain hunt keeps its pack size',h.filter(([,x])=>x.foes).every(([id,x])=>C.encounterBuilds('hunt_'+id).builds.length===x.foes.length));
  ok('the campaign data is sound',!C.validate().length,C.validate().slice(0,3));
  console.log(fails?fails+' failures':'ALL PASS');process.exit(0);
},1500);
