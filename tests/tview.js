// The camera button: low 3D, high 3D, flat; camera turns and tile picking in the high view; the choice is kept. Run with serve.js up.
const {chromium}=require('playwright');let fails=0;const ok=(n,c)=>{console.log((c?'PASS':'FAIL')+' '+n);if(!c)fails++};
(async()=>{
const br=await chromium.launch();const p=await br.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
const URL=process.env.GAME_URL||'http://localhost:8766/index.html';
const load=async()=>{await p.goto(URL);await p.waitForTimeout(2500)};
const start=async()=>{await p.evaluate(()=>{document.getElementById('shell').classList.remove('on');const B=(c,n)=>({id:n,name:n,primary:c,level:3});Battle.start({map:'greycrown_peak',hideOverlay:true,playerBuilds:[B('squire','A'),B('scout','B'),B('acolyte','C')],enemyBuilds:[B('rogue','X'),B('scout','Y'),B('squire','Z')],onEnd:()=>{}})});await p.waitForTimeout(600);await p.evaluate(()=>Battle.skipScene&&Battle.skipScene())};
const view=()=>p.evaluate(()=>({m:VMODE,ky:KY,lv:LV,label:document.getElementById('vtb').textContent,saved:localStorage.getItem('coc_view'),a:VIEW.a,t:VIEW.t,draft:DRAFT}));
const press=async s=>{await p.evaluate(s=>document.querySelector(s).click(),s);await p.waitForTimeout(150)};
// a tile is picked where it is drawn: the middle of its top face (the first polygon of its hit record)
const picks=()=>p.evaluate(()=>{const r=document.getElementById('cv').getBoundingClientRect();return HITS.filter(h=>{const P=h.polys[0],x=P.reduce((n,q)=>n+q[0],0)/P.length,y=P.reduce((n,q)=>n+q[1],0)/P.length,t=pickTile({clientX:r.left+x,clientY:r.top+y});return t&&t.x===h.x&&t.y===h.y}).length/HITS.length});
await load();await start();
let v=await view();ok('starts in the low 3D view',v.m==='iso'&&v.ky===.6&&v.label==='3D');
const tall=await p.evaluate(()=>document.getElementById('cv').height/document.getElementById('cv').width);
await press('#vtb');v=await view();ok('first press: the high view',v.m==='high'&&v.ky===.848&&v.lv>0&&v.lv<1.1&&v.label==='High'&&v.saved==='high');
ok('the board is redrawn for it',await p.evaluate(t=>document.getElementById('cv').height/document.getElementById('cv').width!==t,tall));
ok('tiles are picked where they are drawn',await picks()>.9);
const sig=await p.evaluate(()=>TSIG);
await p.evaluate(()=>rotateView(1));await p.waitForTimeout(100);await p.waitForTimeout(800);
v=await view();ok('a camera turn finishes 60 degrees round, sharp, still high',v.a===60&&v.t===60&&!v.draft&&v.m==='high'&&v.ky===.848);
ok('the terrain is redrawn at the new angle',await p.evaluate(s=>TSIG!==s,sig));
ok('tiles are picked after the turn',await picks()>.9);
await press('.rot.l');await p.waitForTimeout(700);v=await view();ok('and turns back',v.a===0);
await load();v=await view();ok('the high view is remembered',v.m==='high'&&v.ky===.848&&v.label==='High');
await start();
await press('#vtb');v=await view();ok('second press: flat',v.m==='top'&&v.ky===1&&v.lv===0&&v.label==='2D');
await press('#vtb');v=await view();ok('third press: back to low',v.m==='iso'&&v.ky===.6&&v.lv===1.1&&v.label==='3D');
await p.evaluate(()=>localStorage.setItem('coc_view','nonsense'));await load();v=await view();ok('a bad saved value falls back to low',v.m==='iso');
ok('no page errors',!errs.length);if(errs.length)console.log(errs);
await br.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
