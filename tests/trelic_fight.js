// The Pilgrim's Well (data/relic_fights.js, boss.js forms): a 3-hex body, three forms with a scene between them, the healed, the beaten Aldous, the three answers, the staging and the title button.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node trelic_fight.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);const run=fn=>p.evaluate(fn);

// the staging: everyone stands and walks on open ground, and nobody shares a hex
let r=await run(()=>{const M=GAME_DATA.maps.boss_pilgrims_well,R=GAME_RELIC,pt=R.party(),bad=[],H=M.heights.length,W=M.heights[0].length;
  const open=([x,y])=>x>=0&&y>=0&&x<W&&y<H&&!M.rocks.some(q=>q[0]===x&&q[1]===y)&&!M.voids.some(q=>q[0]===x&&q[1]===y);
  for(const sc of [R.opening(pt),R.ending(pt,true),R.ending(pt,false)]){const ids=new Set(sc.cast.map(c=>c.id)),on={};
    for(const c of sc.cast){if(!open(c.at))bad.push(sc.id+' '+c.id);if(!c.off){if(on[c.at])bad.push(sc.id+' '+c.id+' on '+on[c.at]);on[c.at]=c.id}}
    const all=[...sc.steps];while(all.length){const s=all.shift();(s.choose||[]).forEach(o=>all.push(...(o.then||[])));for(const t of [s.to,s.from,s.at])if(Array.isArray(t)&&!open(t))bad.push(sc.id+' step '+t);for(const w of [s.say,s.walk,s.face,s.enter,s.exit])if(w&&!ids.has(w))bad.push(sc.id+' who '+w)}}
  return{bad,answers:Object.keys(R.answers).join(),ps:M.spawns.P.length,pe:M.spawns.E.length,off:M.spawns.P.concat(M.spawns.E).filter(t=>!open(t))}});
ok('scenes: every mark is open ground, every speaker is in the cast',!r.bad.length&&r.answers==='man,bargain,force'&&r.ps===8&&r.pe===8&&!r.off.length,r);

await run(()=>{window.ai=async()=>{};window.FX=null;GAME_DATA.combatRules.ai.thinkDelayMs=0;Math.random=()=>0.5;
  window.go=how=>{const s=GAME_RELIC.spec(how||'force');s.hideOverlay=true;Battle.start(s);units.forEach(q=>q.crit=null);return{u:BOSS.state().u,party:mineU()}};
  window.turn=u=>{active=u;spent=0;bonus=0;u.cd={};u.team=u.baseTeam;u.hasMovedThisTurn=false};
  window.fell=(u,w)=>{hurt(w,u,999999,{n:'t',k:'dmg',parts:[],tags:[],ignore:true});checkEnd()};
  window.next=async()=>{for(let i=0;i<200&&!SCENE;i++){if(!busy&&!isAI(active))endTurn();else nextTurn();await sleep(10)}const id=SCENE&&SCENE.sc.id;Battle.skipScene();return id}});

r=await run(async()=>{const g=go(),u=g.u,first={party:g.party.length,n:u.n,size:u.size||1,foes:alive().filter(q=>q.baseTeam==='E').length,healed:units.filter(q=>q.healed).length};const w=g.party[0];w.hp=10;
  fell(u,w);const held={hp:u.hp,over,paused:BOSS.paused()};const id1=await next();const two={foes:alive().filter(q=>q.baseTeam==='E').length,n:u.n,hp:u.hp===u.max,phase:BOSS.state().phase,w:w.hp};
  fell(u,w);const id2=await next();const s=BOSS.state().spared,three={foes:alive().filter(q=>q.baseTeam==='E'&&!q.guest).length,n:u.n,size:u.size,skin:u.skin,cells:bodyCells(u).length,mine:bodyCells(u).every(([x,y])=>at(x,y)===u),shared:alive().some(q=>q!==u&&covers(u,q.x,q.y)),aldous:s&&s.hp>0&&s.prone&&!isPartyU(s)&&s.y<3&&dist(u,s)>1};
  fell(u,w);return{first,held,id1,two,id2,three,over,won:Battle.last&&Battle.last.won,lives:Battle.last.guests.some(q=>q.id==='aldous'&&q.alive)}});
ok('it opens with Aldous, his circle and the healed',r.first.n==='Brother Aldous Wray'&&r.first.size===1&&r.first.party===6&&r.first.foes===3&&r.first.healed===2,r);
ok('no blow skips a form: he stops at his last point, and a scene brings the next with health of its own; nobody is healed between them',r.held.hp===1&&!r.held.over&&r.held.paused&&r.id1==='relic_well_drink'&&/possessed/.test(r.two.n)&&r.two.hp&&r.two.phase===1&&r.two.w===10,r);
ok('Oth-Merrow fills three hexes, shares none of them, and carries Aldous off behind the well',r.id2==='relic_well_cross'&&/^Oth-Merrow/.test(r.three.n)&&r.three.size===3&&r.three.cells===3&&r.three.mine&&!r.three.shared&&r.three.aldous&&r.two.foes<=3&&r.three.foes<=3,r);
ok('only the last form ends the fight, and Aldous is told alive',r.over&&r.won&&r.lives,r);

r=await run(async()=>{const g=go(),u=g.u,[w,a]=g.party;fell(u,w);await next();fell(u,w);await next();u.x=5;u.y=7;for(const q of units)if(q!==u&&q.hp>0&&q!==w&&q!==a){q.x=0;q.y=1+units.indexOf(q)%4}
  const cells=bodyCells(u),out=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inb(x,y)&&!cells.some(c=>c[0]===x&&c[1]===y))out.push([x,y]);
  const near=out.filter(([x,y])=>dist(u,{x,y})===1).length,sym=out.every(([x,y])=>dist(u,{x,y})===dist({x,y},u)),right=out.every(([x,y])=>dist(u,{x,y})===Math.min(...cells.map(([m,n])=>hexDist({x:m,y:n},{x,y}))));
  const [x,y]=out.find(([x,y])=>dist(u,{x,y})===1&&y>8&&!at(x,y));w.x=x;w.y=y;turn(w);const A=LO.resolve(w,AB[w.attackId]),hit=canHit(w,A,w,u);const p0=u.x+','+u.y;forcedMove(u,w,3,'push');
  turn(u);const m=[...reach(u,3).keys()].map(k=>k.split(',').map(Number)),bad=m.filter(([x,y])=>bodyCells(u,x,y).some(([a,b])=>!inb(a,b)||ROCKS.includes(a+','+b)||(at(a,b)&&at(a,b)!==u)));
  return{near,sym,right,hit,still:p0===u.x+','+u.y,moves:m.length,bad:bad.length}});
ok('a 3-hex body: nine hexes beside it, distance to the nearest, melee reaches it, nothing pushes it, it walks only where it fits',r.near===9&&r.sym&&r.right&&r.hit&&r.still&&r.moves>2&&!r.bad,r);

r=await run(async()=>{const g=go(),u=g.u,h=units.find(q=>q.healed),w=g.party[0];fell(h,w);const down=h.hp;let n=0;while(h.hp<=0&&n<9){turn(u);u.rushWait=9;await BOSS.turn(u);n++}return{down,n,hp:h.hp,over}});
ok('the healed fall and get up again',r.down===0&&r.n===4&&r.hp>0&&!r.over,r);

r=await run(async()=>{const g=go(),u=g.u,[w]=g.party;fell(u,w);await next();fell(u,w);await next();const s=BOSS.state().spared,pa=u.pa,t=async()=>{turn(u);u.cast=null;u.rushWait=9;await BOSS.turn(u)};
  for(const q of g.party){q.x=11;q.y=11}u.hp=1000;await t();const fed=u.hp-1000;const far=dist(u,s);u.x=5;u.y=9;const q=free=>nbrs(s.x,s.y).find(([x,y])=>inb(x,y)&&!at(x,y)&&!ROCKS.includes(x+','+y)&&!VOID.has(x+','+y));const [x,y]=q();w.x=x;w.y=y;const d0=dist(u,s);await t();const back=dist(u,s)<d0;
  let turns=0;for(let i=0;i<60;i++){const n=advance();if(n===s)turns++;if(n)n.meter=0}
  mode=w.attackId;active=w;const aim=targets(w,w.attackId,true).includes(s),card=inspectable(s),veil=s.veiled;mode=null;
  fell(s,w);const L=BOSS.state().loose,cry=LOG.some(l=>/he was sleeping/.test(l.t||'')),weak=u.pa/pa;const up=units.filter(q=>q.healed&&q.hp>0).length;u.hp=1000;for(let i=0;i<6;i++)await t();return{fed,back,turns,aim,card,veil,loose:L,cry,weak,up,still:units.filter(q=>q.healed&&q.hp>0).length,after:u.hp-1000,over}});
ok('Oth-Merrow turns back when someone comes near the man it hid; he never acts',r.fed===0&&r.back&&r.turns===0,r);
ok('he can be struck, but has no card or bar; his death breaks the hold: it weakens, cries out, and the healed stay down',!!r.cry&&r.aim&&!r.card&&r.veil&&r.loose&&Math.abs(r.weak-.7)<.01&&r.up===0&&r.still===0&&r.after===0&&!r.over,r);

r=await run(async()=>{const g=go(),u=g.u,[w]=g.party;fell(u,w);await next();fell(u,w);await next();const lost=over;
  const out={lost};for(const [i,k] of [[0,'mercy'],[1,'hurt']]){turn(u);u.cast=null;u.rushWait=0;BOSS.state().step=i;const [x,y]=(()=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inb(x,y)&&!at(x,y)&&!ROCKS.includes(x+','+y)&&dist(u,{x,y})===2)return[x,y]})();w.x=x;w.y=y;w.hp=w.max;await BOSS.turn(u);
    out[k]=u.cast&&u.cast.boss.kind;if(!u.cast)continue;out[k+'Own']=u.cast.boss.tiles.some(t=>covers(u,...t));const hp=g.party.map(q=>q.hp);resolveCast(u);u.cast=null;out[k+'Hit']=g.party.some((q,i)=>q.hp<hp[i])}
  return out});
ok('both special moves mark ground round it, never its own, and hurt those left there',r.mercy==='mercy'&&r.hurt==='hurt'&&!r.mercyOwn&&!r.hurtOwn&&r.mercyHit&&r.hurtHit,r);

r=await run(async()=>{const out=[];for(const id of ['oth_merrow','iriel']){const s=GAME_RELIC.spec('force',null,id);s.hideOverlay=true;Battle.start(s);units.forEach(q=>q.crit=null);const u=BOSS.state().u,P=mineU();for(let f=0;f<3;f++){const F=BOSS.state().def.phases[f];if(F.plan.length<(f?2:1)||F.quick.length<2)out.push(id+' '+f+' few');
    for(const k of F.quick){const o=F.quick;F.quick=[k];P.slice(0,4).forEach((q,i)=>{const t=[...Array(H*W).keys()].map(n=>[n%W,n/W|0]).filter(([x,y])=>inb(x,y)&&!at(x,y)&&!ROCKS.includes(x+','+y)&&!VOID.has(x+','+y)&&dist(u,{x,y})===3)[i*3];if(t){q.x=t[0];q.y=t[1]}q.hp=q.max});turn(u);u.cast=null;u.rushWait=5;await BOSS.turn(u);F.quick=o;const c=u.cast;{const L=FX_INCANT[BOSS.state().def[k].ability]||[];if(L.length<3||L.some(l=>l.length>24))out.push(k+' lines')}if(!c||!c.boss.quick){out.push(id+' '+k+' none');continue}
      if(c.need>50||c.boss.tiles.length>14||c.boss.tiles.some(t=>covers(u,...t))||(f<2&&u.hasMovedThisTurn)||u.rushWait!==4)out.push(id+' '+k+' '+c.need+' '+c.boss.tiles.length);const hp=P.map(q=>q.hp);resolveCast(u);u.cast=null;if(!P.some((q,i)=>q.hp<hp[i]))out.push(id+' '+k+' missed')}
    if(f<2){P[0].hp=P[0].max;fell(u,P[0]);await next()}}}return out});
ok('every form of both bosses has small marked attacks: few hexes, a short cast, a few short words, and it can still move',!r.length,r);

r=await run(()=>{const g=go(),u=g.u,D=BOSS.state().def,out={};out.shapes=[D.spill.shape.type,D.knife.shape.type];const F=D.phases[0],q0=F.quick,o={};for(const k of ['spill','knife']){F.quick=[k];g.party.forEach((p,i)=>{p.x=[4,6,3,7,5,2][i];p.y=[8,8,9,9,10,10][i]});u.cast=null;u.rushWait=9;active=u;spent=0;BOSS.turn(u);const T=u.cast.boss.tiles.map(t=>t.join());o[k]={n:T.length,hit:g.party.filter(p=>T.includes(p.x+','+p.y)).length,rays:(u.cast.boss.rays||[]).length,own:T.includes(u.x+','+u.y)}}F.quick=q0;u.cast=null;return Object.assign(out,o)});
ok('the water winds to someone and pools there; the two blades cross on someone',r.shapes.join()==='stream,cross'&&r.spill.n>=5&&r.spill.n<=15&&r.spill.hit>0&&r.knife.n>=7&&r.knife.n<=13&&r.knife.hit>0&&r.knife.rays===2&&!r.spill.own&&!r.knife.own,r);
r=await run(()=>{const n=h=>{const g=go(h);return{healed:units.filter(q=>q.healed).length,hp:g.party.every(q=>q.hp<q.max),near:Math.min(...g.party.map(q=>dist(q,g.u)))}};return{man:n('man'),bargain:n('bargain'),force:n('force')}});
ok('the answers change the first phase: one of the healed sits out; the bargain wounds you but brings him near',r.man.healed===1&&!r.man.hp&&r.bargain.hp&&r.bargain.near<r.force.near&&r.force.healed===2&&!r.force.hp,r);

r=await run(()=>{const g=go(),T=GAME_DATA.gear,lv=units.filter(q=>!q.obj).map(q=>q.lvl),tiers=units.filter(q=>q.build.gear&&Object.keys(q.build.gear).length).flatMap(q=>Object.values(q.build.gear).filter(Boolean).map(i=>[q.n,T[i]&&T[i].weapon?T[i].tier:9]));
  return{lv:[...new Set(lv)].join(),low:tiers.filter(t=>t[1]!==9),want:GAME_DATA.gearTiers.tierForLevel(40),dressed:tiers.length,passives:g.party.every(q=>q.build.passives.length===2&&q.build.secondary),show:GAME_DATA.bosses.oth_merrow.phases.flatMap(f=>f.skills).concat('boss_pour','boss_mercy','boss_hurt','boss_fold').filter(a=>!AB[a].show),lines:['boss_pour','boss_mercy','boss_hurt'].filter(a=>!(FX_INCANT[a]||[]).length)}});
ok('everyone is level 40 in level-40 gear, the party with a secondary class, and every move of his is staged, the great ones with a line',r.lv==='40'&&r.want===9&&!r.low.length&&r.dressed>30&&r.passives&&!r.show.length&&!r.lines.length,r);

// from the title menu: the opening, an answer, the battle, retreat, back to the title
await p.reload();await p.waitForTimeout(2500);await p.click('button:text-is("Extras")');await p.waitForTimeout(200);await p.click('text=Boss fight: the Pilgrim');await p.waitForTimeout(500);ok('the title button warns of spoilers first',await p.isVisible('text=Spoilers for deep in a potential path. Continue?')&&!(await run(()=>!!SCENE)));await p.click('button:text-is("Continue")');await p.waitForTimeout(600);
for(let i=0;i<150;i++){const s=await run(()=>SCENE&&{ch:document.querySelectorAll('#scDlg .ch button').length});if(!s)break;if(s.ch)await p.click('#scDlg .ch button >> nth=0');else await run(()=>sceneTap());await p.waitForTimeout(90)}
await p.waitForTimeout(900);r=await run(()=>({foes:units.filter(u=>u.baseTeam==='E').length,obj:objText(),healed:units.filter(q=>q.healed).length}));
ok('the title button plays the opening and starts the fight the answer gives',r.healed===1&&/Aldous/.test(r.obj),r);
r=await run(async()=>{window.ai=async()=>{};const u=BOSS.state().u,w=mineU()[0],step=async()=>{busy=false;active=w;spent=0;u.cast=null;hurt(w,u,999999,{n:'t',k:'dmg',parts:[],tags:[],ignore:true});checkEnd();for(let i=0;i<300&&!SCENE;i++)await sleep(30);Battle.skipScene();await sleep(300)};const sky=()=>document.getElementById('bwo').style.background;
  const s0=sky();await step();await sleep(1400);const s1=sky(),out={skies:0};await step();await sleep(1400);const s2=sky();out.skies=new Set([s0,s1,s2]).size;
  for(const [i,k] of [[0,'mercy'],[1,'hurt']]){for(const q of mineU())q.hp=q.max;const t=(()=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inb(x,y)&&!at(x,y)&&!ROCKS.includes(x+','+y)&&dist(u,{x,y})===2)return[x,y]})();w.x=t[0];w.y=t[1];active=u;spent=0;u.cast=null;u.rushWait=0;BOSS.state().step=i;const done=BOSS.turn(u);await sleep(200);out[k]=FX.bannerText();await done;const c=u.cast;const pre=BOSS.prelude(u,c);out[k+'Pre']=!!pre;out[k+'Land']='';for(let z=0;z<40&&!out[k+'Land'];z++){await sleep(30);out[k+'Land']=FX.bannerText()}FX.skipSeq();await pre;resolveCast(u);out[k+'Art']=FXS.count()>=3}
  return out});
ok('the sky turns with each form; a marked attack is announced with a line, and lands with its name and its effects',r.skies===3&&/^Last Mercy \| ./.test(r.mercy)&&r.mercyLand==='Last Mercy'&&/^Taking the Hurt \| ./.test(r.hurt)&&r.hurtPre&&r.mercyArt&&r.hurtArt,r);
await run(()=>Battle.abort());await p.waitForTimeout(700);ok('a loss offers another try',await p.isVisible('text=Try again'));
{const g=await p.evaluate(async()=>{const s=GAME_RELIC.spec('force');s.hideOverlay=true;const w0=GAME_DATA.maps.boss_pilgrims_well.props['5,3'],seen=[];window.ai=async()=>{};Battle.start(s);seen.push(PROPS['5,3']);
  for(let f=0;f<2;f++){hurt(mineU()[0],BOSS.state().u,999999,{n:'t',k:'dmg',parts:[],tags:[],ignore:true});checkEnd();for(let i=0;i<400&&!SCENE;i++){if(!busy&&!isAI(active))endTurn();else nextTurn();await sleep(10)}Battle.skipScene();await sleep(60);seen.push(PROPS['5,3'])}
  return{seen,bowl:Object.values(PROPS).includes('bowl_spilt'),w0,w1:GAME_DATA.maps.boss_pilgrims_well.props['5,3']}});
ok('the well is dry, runs over, then is lit from below; the bowl lies where it fell; the map itself keeps its dry well',g.seen.join()==='holy_well0,holy_well2,holy_well3'&&g.bowl&&g.w0==='holy_well0'&&g.w1==='holy_well0',g)}
ok('no page errors',!errs.length,errs.slice(0,3));await b.close();console.log(fails?fails+' FAIL':'ALL PASS');process.exit(fails?1:0)})();
