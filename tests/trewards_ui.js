// Rewards: the pop-up when a class opens, and what buying and selling look like (design/living_boards.md, part 2). The results screen is in tvictory.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node trewards_ui.js   (SHOTS=dir to save pictures)
const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const b=await chromium.launch();
  for(const [w,h,o] of [[390,664,'portrait'],[844,390,'landscape']]){
    const p=await b.newPage({viewport:{width:w,height:h},hasTouch:true}),errs=[];p.on('pageerror',e=>errs.push(String(e)));
    const shot=n=>process.env.SHOTS?p.screenshot({path:process.env.SHOTS+'/'+n+'_'+o+'.png'}):0;
    await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(2500);
    await p.click('text=New campaign');await p.waitForTimeout(400);await p.click('button:has-text("Begin")',{force:true});await p.evaluate(()=>Battle.skipScene());await p.waitForTimeout(700);
    const tap=(sel,re)=>p.evaluate(([sel,re])=>{const x=[...document.querySelectorAll(sel)].find(x=>new RegExp(re).test(x.textContent.trim())&&!x.disabled);if(x)x.click();return !!x},[sel,re]);
    // one skill short of mastering whatever opens the most classes at once
    const s=await p.evaluate(()=>{const C=GAME_CAMPAIGN,S=GAME_SAVE,D=GAME_DATA,st=GAME_SHELL.state(),u=st.roster[0];Object.assign(st.world.flags,{guide_off:1,tips_off:1});st.inventory.gold=5000;
      const ids=Object.keys(D.classes).filter(c=>D.classes[c].tier===1||u.unlocked.includes(c)),opens=c=>Object.keys(D.classes).filter(k=>D.classes[k].selectable!==false&&!u.unlocked.includes(k)&&(D.classes[k].requires||[]).includes(c));
      const c=ids.filter(c=>u.unlocked.includes(c)).sort((a,b)=>opens(b).length-opens(a).length)[0];
      opens(c).forEach(k=>D.classes[k].requires.forEach(r=>{if(r!==c)u.learned[r]=D.classes[r].ab.slice()}));
      u.learned[c]=D.classes[c].ab.slice(0,-1);u.jp[c]=9999;if(u.primary!==c)S.setClasses?S.setClasses(st,u.id,c,null):0;
      return {id:u.id,c,name:D.classes[c].name,last:D.abilities[D.classes[c].ab.slice(-1)[0]].n||D.classes[c].ab.slice(-1)[0],primary:u.primary,opens:opens(c).map(k=>D.classes[k].name)}});
    await p.evaluate(s=>{GAME_SHELL.render();},s);
    await tap('#sh-col button','^Roster$');await p.waitForTimeout(200);await p.evaluate(id=>document.querySelector('#sh-col [data-unit="'+id+'"]').click(),s.id);await p.waitForTimeout(200);
    await tap('#stv .stv-acts button','^Learn$');await p.waitForTimeout(200);
    await p.evaluate(()=>{const r=[...document.querySelectorAll('#stv .stv-row')].filter(x=>/JP/.test(x.textContent));r[r.length-1].click()});await p.waitForTimeout(150);
    ok(await tap('#stv .stv-acts button','^Learn ·'),o+': the last skill is learned ('+s.name+')');await p.waitForTimeout(900);
    const seen=[];
    for(let i=0;i<6;i++){const v=await p.evaluate(()=>{const c=document.getElementById('cnew');if(!c)return null;const q=c.querySelector('.rare-p').getBoundingClientRect(),g=[...c.querySelectorAll('button')].map(x=>x.getBoundingClientRect());
        return {t:c.querySelector('.rare-h').lastChild.textContent,img:!!(c.querySelector('img')&&c.querySelector('img').naturalWidth),text:c.textContent,read:(b=>b.scrollHeight<=b.clientHeight+1)(c.querySelector('.cnew-b')),fit:q.top>=0&&q.bottom<=innerHeight+1&&g.every(r=>r.bottom<=innerHeight+1&&r.height>=36)}});
      if(!v)break;seen.push(v.t);ok(v.img&&v.fit&&v.read&&/has mastered the/.test(v.text)&&/Play the /.test(v.text),o+': '+v.t+' is shown with its face and how it plays');if(!i)await shot('class');
      await tap('#cnew button','^(Next|Continue)');await p.waitForTimeout(600)}
    ok(seen.length>0&&seen.length===new Set(seen).size,o+': every class that opened has its turn ('+seen.join(', ')+')');
    // straight to the class
    await p.evaluate(()=>{const u=GAME_SHELL.state().roster[0],D=GAME_DATA.classes;const c=u.primary;const k=Object.keys(D).find(k=>(D[k].requires||[]).includes(c)&&u.unlocked.includes(k));if(k)u.unlocked=u.unlocked.filter(x=>x!==k);u.learned[c]=D[c].ab.slice(0,-1);u.jp[c]=9999});
    await p.evaluate(()=>{const r=[...document.querySelectorAll('#stv .stv-row')];r[0].click()});await p.waitForTimeout(100);
    await p.evaluate(()=>{const r=[...document.querySelectorAll('#stv .stv-row')].filter(x=>/JP/.test(x.textContent)&&!/Known/.test(x.textContent));if(r.length)r[r.length-1].click()});await p.waitForTimeout(100);
    await tap('#stv .stv-acts button','^Learn ·');await p.waitForTimeout(700);const nm=await p.evaluate(()=>{const c=document.getElementById('cnew');return c&&c.querySelector('.rare-h').lastChild.textContent});
    if(nm){await tap('#cnew button','^See the');await p.waitForTimeout(400);ok(await p.evaluate(nm=>!document.getElementById('cnew')&&document.getElementById('stv').textContent.includes(nm),nm),o+': "See the '+nm+'" goes to it in the class tree');await shot('tree')}else ok(false,o+': a second reveal opens');
    for(let i=0;i<4&&await p.evaluate(()=>!!document.getElementById('stv'));i++){await tap('#stv button','^Back$');await p.waitForTimeout(150)}
    // buying
    const at=await p.evaluate(()=>{const C=GAME_CAMPAIGN,st=GAME_SHELL.state(),id=Object.keys(C.NODES).find(i=>{const v=C.nodeServices(st,i);return v.shop&&v.shop.stock&&v.shop.stock.length>3&&C.areaOf(i)});st.world.location=id;C.discover(st,id);GAME_SHELL.render();return id});
    await tap('#sh-col button','^Map$');await p.waitForTimeout(200);await p.evaluate(at=>{const n=GAME_CAMPAIGN.NODES[at].name;document.querySelector('button.n[aria-label="'+n+'"]').click()},at);await p.waitForTimeout(300);
    await tap('#sh-sheet button','^Shop|[Ss]hop');await p.waitForTimeout(300);
    const buy=await p.evaluate(async()=>{const gold=()=>GAME_SHELL.state().inventory.gold,row=[...document.querySelectorAll('#sh-sheet [data-item]')].find(r=>r.querySelector('button:not([disabled])'));if(!row)return null;const g=row.dataset.item,had=gold();row.querySelector('button').click();await new Promise(r=>setTimeout(r,150));
      const mid=[...document.querySelectorAll('.gpurse')].map(e=>parseInt(e.textContent)),now=document.querySelector('#sh-sheet [data-item="'+g+'"]'),got=now&&now.classList.contains('got'),own=now&&/1 in your stash/.test(now.textContent);window.__mid=1;await new Promise(r=>setTimeout(r,700));
      return {had,now:gold(),mid,end:[...document.querySelectorAll('.gpurse')].map(e=>parseInt(e.textContent)),got,own}});
    ok(buy&&buy.now<buy.had&&buy.mid.length>1&&buy.mid.every(v=>v>buy.now&&v<buy.had),o+': the gold runs down ('+JSON.stringify(buy)+')');
    ok(buy&&buy.end.every(v=>v===buy.now),o+': and stops at what is left');ok(buy&&buy.got&&buy.own,o+': the goods light up and say how many you hold');await shot('shop');
    ok(!errs.length,o+': no page errors '+errs.join(' | '));await p.close();
  }
  await b.close();console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
})();
