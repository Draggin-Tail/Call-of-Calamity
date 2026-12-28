// Painted props and weapon pictures: every strip a prop letter can ask for exists and divides evenly; every weapon family has a picture and a hold.
const fs=require('fs'),path=require('path'),G=path.join(__dirname,'../game/');let bad=0;
const ok=(v,m)=>{console.log((v?'ok   ':'FAIL ')+m);if(!v)bad++};
const size=f=>{const b=fs.readFileSync(f);return[b.readUInt32BE(16),b.readUInt32BE(20)]};
global.window=global;global.location={search:''};global.Image=function(){return{}};
require(G+'props.js');
const P=PROPART.pics,themes=['plains','forest','meadow','snow','highland','deepwood','fen','cave','crypt','hall','parlor','ash','city'],lost=new Set(),uneven=new Set();
for(const k in P)for(const theme of themes)for(let i=0;i<20;i++){const w=P[k][2]({theme},()=>i/20);if(!w)continue;const [n,only]=Array.isArray(w)?w:[w],f=G+'props/'+n+'.png';
  if(!fs.existsSync(f)){lost.add(n);continue}const nv=PROPART.versions(n)||P[k][0];if(size(f)[0]%nv||only&&only.some(v=>v>=nv))uneven.add(n)}
ok(Object.keys(P).length>=24&&!lost.size,'every painted prop has its picture '+[...lost]);
ok(!uneven.size,'every strip divides into its versions '+[...uneven]);
const flat=[];for(const n in PROPART.TURN)if(!fs.existsSync(G+'props/'+n+'.png')||size(G+'props/'+n+'.png')[0]%3||!PROPART.TALL[n])flat.push(n);
ok(Object.keys(PROPART.TURN).length>=19&&!flat.length,'every prop that turns has its three views and a height '+flat);
const hung=[...fs.readFileSync(G+'data/siege_cities.js','utf8').matchAll(/look: '(\w+)'/g)].flatMap(m=>['gate_'+m[1]+'_front','gate_'+m[1]+'_back']).concat(['sun','spears','oak','stripes'].map(n=>'hang_'+n)).filter(n=>!fs.existsSync(G+'tex/front_'+n+'.png'));
ok(!hung.length,'every siege gate and wall banner has its picture '+hung);
ok(P.E[2]({theme:'hall',jl:1},Math.random)===null,'tables in a row stay one long board');
const src=fs.readFileSync(G+'sprites.js','utf8'),tab=n=>Object.fromEntries([...src.match(new RegExp(n+' = \\{([^}]*)\\}'))[1].matchAll(/(\w+): '?(\w+)'?/g)].map(m=>[m[1],m[2]]));
const arms=tab('KEY_ARMS'),hold=tab('KEY_HOLD'),fam=new Set([...fs.readFileSync(G+'data/gear.js','utf8').matchAll(/family: '(\w+)'/g)].map(m=>m[1]));fam.delete('fist');
ok(![...fam].some(f=>!arms[f]),'every weapon family has a picture '+[...fam].filter(f=>!arms[f]));
const need=[...new Set([...Object.values(arms),'claws','rapier'])].filter(w=>!fs.existsSync(G+'sprites/key/weapon/'+w+'.png')||!hold[w]);
ok(!need.length,'every weapon picture exists and says where it is held '+need);
const html=fs.readFileSync(G+'index.html','utf8'),pj=fs.readFileSync(G+'props.js','utf8'),tx=new Set();
for(const m of html.match(/const TEXF=\{[\s\S]*?\};/)[0].matchAll(/\['(\w+)','(\w+)'/g))tx.add(m[1]).add(m[2]);
for(const m of html.matchAll(/(?:wall|roof|top):'(\w+)'/g))tx.add(m[1]);for(const m of html.matchAll(/front\([^']*'(\w+)'/g))if(!['arch'].includes(m[1]))tx.add('front_'+m[1]);
for(const n of ['arch_door','door','arch_window','window','shutters'])tx.add('front_'+n);
const gone=[...tx].filter(n=>!fs.existsSync(G+'tex/'+n+'.png'));ok(tx.size>20&&!gone.length,'every ground, wall, roof, door and window has its picture '+gone);
ok(['holy_well0','holy_well1','holy_well2','holy_well3','lamp_ruin','ruin_corner','ruin_hearth','ruin_door','ruin_heap','left_behind','bowl_spilt','lamp_fallen'].every(k=>P[k]&&P[k].box)&&fs.existsSync(G+'props/lamp_pillar.png'),'the props of the two relic fights are there');
process.exit(bad?1:0);
