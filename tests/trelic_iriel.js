// Harrowmere (data/relic_iriel.js, boss.js "The false dawn"): the lamp-pillars, beams, shadows, nightfall, Maelle, the three answers, the staging and the title button.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node trelic_iriel.js | grep -v ^PASS
const {chromium}=require('playwright');
let fails=0;const ok=(n,c,info)=>{console.log((c?'PASS ':'FAIL ')+n+(c||info===undefined?'':'  ['+JSON.stringify(info)+']'));if(!c)fails++};
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>localStorage.setItem('coc_text','3'));
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);const run=fn=>p.evaluate(fn);

let r=await run(()=>{const Q=GAME_RELIC.fights.iriel,pt=GAME_RELIC.party('iriel'),bad=[],M=GAME_DATA.maps.boss_harrowmere,H=M.heights.length,W=M.heights[0].length;
  const open=([x,y])=>x>=0&&y>=0&&x<W&&y<H&&!M.rocks.some(q=>q[0]===x&&q[1]===y)&&!M.voids.some(q=>q[0]===x&&q[1]===y);
  for(const sc of [Q.opening(pt)].concat([[1,1],[1,0],[0,1],[0,0]].map(([loose,lives])=>Q.ending(pt,{loose,lives})))){const ids=new Set(sc.cast.map(c=>c.id)),on={};
    for(const c of sc.cast){if(!open(c.at))bad.push(sc.id+' '+c.id);if(!c.off){if(on[c.at])bad.push(sc.id+' '+c.id+' on '+on[c.at]);on[c.at]=c.id}}
    const all=[...sc.steps];while(all.length){const s=all.shift();(s.choose||[]).forEach(o=>all.push(...(o.then||[])));for(const t of [s.to,s.from,s.at])if(Array.isArray(t)&&!open(t))bad.push(sc.id+' step '+t);for(const w of [s.say,s.walk,s.face,s.enter,s.exit])if(w&&!ids.has(w))bad.push(sc.id+' who '+w)}}
  return{bad,off:M.spawns.P.concat(M.spawns.E,GAME_DATA.bosses.iriel.lamps.at).filter(t=>!open(t))}});
ok('scenes: every mark is open ground, every speaker is in the cast',!r.bad.length&&!r.off.length,r);

await run(()=>{window.ai=async()=>{};window.FX=null;GAME_DATA.combatRules.ai.thinkDelayMs=0;Math.random=()=>0.5;
  window.go=how=>{const s=GAME_RELIC.spec(how||'force',null,'iriel');s.hideOverlay=true;Battle.start(s);units.forEach(q=>q.crit=null);return{u:BOSS.state().u,party:mineU()}};
  window.T0={n:'t',k:'dmg',parts:[],tags:[],ignore:true};window.lamps=()=>units.filter(q=>q.obj==='lamp'&&q.hp>0);
  window.fell=(u,w)=>{hurt(w,u,999999,T0);checkEnd()};window.act=u=>{active=u;spent=0;u.cast=null;u.rushWait=0;u.hasMovedThisTurn=false};
  window.next=async()=>{for(let i=0;i<200&&!SCENE;i++){if(!busy&&!isAI(active))endTurn();else nextTurn();await sleep(10)}const id=SCENE&&SCENE.sc.id;Battle.skipScene();return id};
  window.last=async how=>{const g=go(how);fell(g.u,g.party[0]);await next();fell(g.u,g.party[0]);await next();return g}});

r=await run(async()=>{const g=go(),u=g.u,w=g.party[0],foes=()=>alive().filter(q=>q.baseTeam==='E'&&!q.obj).length,one={party:g.party.length,foes:foes(),lamps:lamps().length};const L=lamps()[0],h=L.hp;hurt(w,L,50,T0);one.safe=L.hp===h;one.aim=standing().includes(L);one.plain=lamps().every(q=>q.veiled&&!inspectable(q));
  const e=units.find(q=>q.name==='x'||(q.baseTeam==='E'&&q!==u&&!q.obj));fell(u,w);const a=await next();e.hp=10;act(u);u.rushWait=9;await BOSS.turn(u);const two={n:u.n,hp:u.hp===u.max,mended:e.hp>10,shut:lamps().every(s=>s.shut&&s.unlit)};
  act(u);BOSS.state().step=0;await BOSS.turn(u);two.kind=u.cast&&u.cast.boss.kind;const hp=g.party.map(q=>q.hp),on=g.party.filter(q=>u.cast.boss.tiles.some(t=>covers(q,...t))).length;resolveCast(u);u.cast=null;two.on=on;two.hit=g.party.filter((q,i)=>q.hp<hp[i]).length;
  fell(u,w);const c=await next();const m=BOSS.state().spared;return{one,a,two,c,three:{n:u.n,cells:bodyCells(u).length,open:lamps().filter(s=>!s.shut&&!s.unlit).length,maelle:m&&m.n,prone:m&&m.prone,one:units.filter(q=>/Maelle/.test(q.n)).length,foes:foes()},sky:document.getElementById('bwo').style.background}});
ok('six against Seraphine and two, and nobody can touch the pillars yet; nothing marks them',r.one.party===6&&r.one.foes===3&&r.one.lamps===4&&r.one.safe&&!r.one.aim&&r.one.plain,r);
ok('possessed: the pillars stay dark and do nothing; she has great attacks of her own',r.a==='relic_dawn_kindle'&&/possessed/.test(r.two.n)&&r.two.hp&&!r.two.mended&&r.two.shut&&/^(halo|flare)$/.test(r.two.kind)&&r.two.on>0&&r.two.hit===r.two.on,r);
ok('Iriel fills three hexes, the pillars light and can be broken, one Maelle lies by the grave, and the sky is daylight',r.c==='relic_dawn_break'&&/^Iriel/.test(r.three.n)&&r.three.cells===3&&r.three.open===4&&r.three.maelle==='Maelle Orrin'&&r.three.prone&&r.three.one===1&&r.three.foes<=3&&/gradient/.test(r.sky),r);

r=await run(async()=>{const g=await last(),u=g.u,[w]=g.party,out={};for(const [i,k] of [[0,'beams'],[1,'dawn'],[2,'weep']]){u.x=6;u.y=4;w.x=6;w.y=7;for(const q of g.party)q.hp=q.max;act(u);BOSS.state().step=i;await BOSS.turn(u);out[k]=u.cast&&u.cast.boss.kind;if(!u.cast)continue;const t=u.cast.boss.tiles;out[k+'Own']=t.some(q=>covers(u,...q));
    if(k==='dawn'){const far=Math.max(...t.map(([x,y])=>dist(u,{x,y})));let dark=0;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(inb(x,y)&&!ROCKS.includes(x+','+y)&&!covers(u,x,y)&&dist(u,{x,y})<=far&&!t.some(q=>q[0]===x&&q[1]===y))dark++;out.far=far;out.dark=dark}
    const hp=w.hp;resolveCast(u);u.cast=null;if(k==='dawn')out.dawnHit=w.hp<hp}
  u.hp=100;act(u);u.rushWait=9;await BOSS.turn(u);out.mend=u.hp-100;return out});
ok('her three marked attacks never cover herself; the dawn reaches 4 hexes and leaves shadows',r.beams==='beams'&&r.dawn==='dawn'&&r.weep==='weep'&&!r.beamsOwn&&!r.dawnOwn&&!r.weepOwn&&r.far===4&&r.dark>0&&r.dawnHit&&r.mend>0,r);

r=await run(async()=>{const f=async kill=>{const g=await last(),u=g.u,[w]=g.party,ma=u.ma,m=BOSS.state().spared;if(kill)fell(m,w);const lost=over;const wash=[MOOD];while(lamps().length){fell(lamps()[0],w);wash.push(MOOD)}
    u.hp=100;act(u);u.rushWait=9;await BOSS.turn(u);const o={lost,wash:new Set(wash).size,loose:BOSS.state().loose,power:u.ma/ma,foes:alive().filter(q=>q.baseTeam==='E').length,mend:u.hp-100,over};act(u);BOSS.state().step=0;u.x=6;u.y=5;w.x=6;w.y=7;await BOSS.turn(u);o.after=u.cast&&u.cast.boss.kind;fell(u,w);o.won=over&&Battle.last&&Battle.last.won;return o};
  return{kept:await f(false),dead:await f(true),clean:!GAME_DATA.maps.boss_harrowmere.props['3,3']}});
ok('each pillar out dims the board; the last brings night: she weakens, mends no more, and her people leave',r.kept.wash===5&&r.kept.loose&&Math.abs(r.kept.power-.65)<.01&&r.kept.foes===1&&r.kept.mend===0&&r.kept.after==='dawn'&&!r.kept.over&&r.kept.won,r);
ok('with Maelle dead the fight goes on, and night takes less from her',!r.dead.lost&&Math.abs(r.dead.power-.85)<.01&&r.dead.foes>1&&r.dead.won,r);
ok('the broken pillars are not left on the map for the next fight',r.clean,r);

ok('Iriel\'s ray is a sun of six',await run(()=>{go();const d=BOSS.state().def;return d.lances.shape.type==='sun'&&d.lance.shape.type==='lane'}));
r=await run(()=>{const g=go(),u=g.u,all=u.spd;g.party[0].hp=0;g.party[1].hp=0;BOSS.interlude();const two=u.spd;g.party[0].hp=g.party[1].hp=50;BOSS.interlude();return{all,two,back:u.spd}});
ok('she slows as the party falls, and quickens when they stand again',Math.abs(r.two/r.all-.84)<.03&&r.back===r.all,r);
r=await run(()=>{const n=h=>{const g=go(h);return{foes:alive().filter(q=>q.baseTeam==='E'&&!q.obj).length,rhys:units.some(q=>/Rhys/.test(q.n)),blows:units.filter(q=>q.baseTeam==='E'&&!q.obj&&!q.bossDef).every(q=>q.ab.every(a=>AB[a].k==='dmg')),hurt:g.party.every(q=>q.hp<q.max)}};return{record:n('record'),bargain:n('bargain'),force:n('force')}});
ok('the answers: a Sentinel walks away; a Sentinel goes to the Captain and the light burns you; or all of them',r.record.foes===2&&!r.record.hurt&&r.bargain.foes===2&&r.bargain.hurt&&r.force.foes===3&&!r.force.hurt&&!r.force.rhys&&r.force.blows,r);

await p.reload();await p.waitForTimeout(2500);await p.click('button:text-is("Extras")');await p.waitForTimeout(200);await p.click('text=Boss fight: Harrowmere');await p.waitForTimeout(500);await p.click('button:text-is("Continue")');await p.waitForTimeout(600);
for(let i=0;i<150;i++){const s=await run(()=>SCENE&&{ch:document.querySelectorAll('#scDlg .ch button').length});if(!s)break;if(s.ch)await p.click('#scDlg .ch button >> nth=0');else await run(()=>sceneTap());await p.waitForTimeout(90)}
await p.waitForTimeout(900);r=await run(()=>({foes:units.filter(u=>u.baseTeam==='E'&&!u.obj).length,obj:objText()}));
ok('the title button plays the opening and starts the fight the answer gives',r.foes===2&&/Seraphine/.test(r.obj),r);
await run(()=>Battle.abort());await p.waitForTimeout(700);ok('a loss offers another try',await p.isVisible('text=Try again'));
ok('no page errors',!errs.length,errs.slice(0,3));await b.close();console.log(fails?fails+' FAIL':'ALL PASS');process.exit(fails?1:0)})();
