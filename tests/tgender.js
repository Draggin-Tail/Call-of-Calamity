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
console.log(fails?fails+' FAIL':'ALL PASS');process.exit(fails?1:0);
