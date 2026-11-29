// Sexes on units (design/gender_art.md): name lists, the hero and companions, recruiting, builds, old saves. Run: cd tests && node tgender.js
const w=require(process.env.LD||'./real_ld.js')();const C=w.GAME_CAMPAIGN,S=w.GAME_SAVE,D=w.GAME_DATA;let fails=0;
const ok=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);if(!c)fails++};
// name lists: every active race has eight of each, no name on both lists, none shared between races
const all=[];for(const r of ['human','dwarf','wood_elf']){const R=D.races[r];ok(r+' has 8 men and 8 women',R.namesM.length===8&&R.namesF.length===8);ok(r+': no name on both lists',!R.namesM.some(n=>R.namesF.includes(n)));all.push(...R.namesM,...R.namesF);}
ok('no name used by two races',new Set(all).size===all.length);
// a new game: the default is a man hero and one woman, one man among the companions
let st=C.newGame({race:'human'});ok('default sexes m, f, m ('+st.roster.map(u=>u.sex)+')',st.roster.map(u=>u.sex).join()==='m,f,m');
ok('default names Aldric, Mira, Joss ('+st.roster.map(u=>u.name)+')',st.roster.map(u=>u.name).join()==='Aldric,Mira,Joss');
st=C.newGame({race:'human',name:'Wren',sexes:['f','m','f']});ok('chosen sexes kept',st.roster.map(u=>u.sex).join()==='f,m,f');
ok('companions named from their lists, not the hero ('+st.roster.map(u=>u.name)+')',st.roster.map(u=>u.name).join()==='Wren,Aldric,Mira');
st=C.newGame({race:'dwarf',sexes:['f','f','f']});ok('three dwarf women, three names',new Set(st.roster.map(u=>u.name)).size===3&&st.roster.every(u=>u.sex==='f'&&D.races.dwarf.namesF.includes(u.name)));
// recruiting
st=C.newGame({race:'human',name:'T'});st.inventory.gold=99999;
let r=S.recruit(st,'scout',{race:'dwarf',sex:'f'});ok('a woman recruit takes the first free woman\'s name ('+r.unit.name+')',r.ok&&r.unit.sex==='f'&&r.unit.name==='Hilda');
r=S.recruit(st,'scout',{race:'dwarf'});ok('no sex given hires a man',r.unit.sex==='m'&&r.unit.name==='Borin');
for(let i=0;i<9;i++)S.recruit(st,'squire',{race:'wood_elf',sex:'f'});
ok('names run out into Recruit N',st.roster.slice(-1)[0].name==='Recruit 2'&&st.roster.slice(-1)[0].sex==='f');
ok('the build carries the sex',S.toBuild(st.roster[3]).sex==='f'&&S.toBuild(st.roster[4]).sex==='m');
// old saves: a unit with no sex gets one from its name
const old=C.newGame({race:'human'});old.roster.forEach(u=>delete u.sex);old.roster[0].name='Mira';old.roster[1].name='Hero';old.roster[2].name='Dagna';
const rep=S.repair(old);const fixed=rep.state||rep;
ok('repair guesses from the name ('+fixed.roster.map(u=>u.name+':'+u.sex)+')',fixed.roster.map(u=>u.sex).join()==='f,m,f');
ok('sexOf keeps an explicit sex over the name',S.sexOf({name:'Mira',sex:'m'})==='m');
// ---- phase 2: enemies, the hero's address, named joiners ----
{let f=0,m=0;const fixed=[];for(const id of Object.keys(C.ENCOUNTERS)){const e=C.ENCOUNTERS[id];for(const o of (e.options?e.options.map(o=>o.id):[undefined])){const b=C.encounterBuilds(id,o);if(!b)continue;b.builds.forEach(x=>{if(x.sex==='f')f++;else if(x.sex==='m')m++;else fixed.push(x.name)})}}
 const share=f/(f+m);ok('generic enemies are about 30% women ('+share.toFixed(2)+')',share>0.2&&share<0.4);
 ok('bosses and named people get no sex from the roll',['Lord Marshal Voss','Factor Crane','Archon Ilvane','Captain Old Standard','The Old King'].every(n=>fixed.includes(n)));
 const id=Object.keys(C.ENCOUNTERS).find(k=>!C.ENCOUNTERS[k].options&&C.ENCOUNTERS[k].enemies);ok('the same fight gives the same sexes',JSON.stringify(C.encounterBuilds(id).builds.map(x=>x.sex))===JSON.stringify(C.encounterBuilds(id).builds.map(x=>x.sex)));
 ok('a Bowman is a man, a Fuse Boy has no roll',C.enemySex('x',{}, {name:'Raider Bowman',primary:'archer'},0)==='m'&&C.enemySex('x',{},{name:'Fuse Boy',primary:'apprentice'},0)===undefined);
 ok('a written sex wins',C.enemySex('x',{},{name:'Raider Bowman',primary:'archer',sex:'f'},0)==='f');
 ok('arena fighters go by their names',C.enemySex('x',{arena:{}},{name:'Ness Tolliver',primary:'archer'},0)===undefined);}
{const sm=C.newGame({race:'human'}),sf=C.newGame({race:'human',sexes:['f','f','m']});
 ok('{sir} for a man',C.fitText(sm,'Yes, {sir}. {Sir}, look.')==='Yes, sir. Sir, look.');
 ok('{sir} for a woman',C.fitText(sf,'Yes, {sir}. {Sir}, look.')==='Yes, my lady. My lady, look.');
 const mv=C.MOVES&&C.MOVES.find?C.MOVES.find(m=>m.id==='crown_marches'):null;
 if(mv){const ls=C.lineStrings(mv.view(sf)).join(' ');ok('the Marches gate scene says my lady to a woman',/my lady/.test(ls)&&!/\bsir\b|\{/.test(ls));ok('and sir to a man',/\bsir\b/.test(C.lineStrings(mv.view(sm)).join(' ')));}
 else ok('crown_marches move found',false);}
ok('Tavi Larkspur joins as a woman (old saves too)',S.sexOf({name:'Tavi Larkspur'})==='f'&&D.races&&true);
console.log(fails?fails+' FAIL':'ALL PASS');process.exit(fails?1:0);
