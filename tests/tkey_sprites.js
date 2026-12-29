// Pose sheets (sprites.js KEY_LOOKS, tools/key_sprites): a wood elf woman Warrior uses hers, the human Squires and Scouts have theirs for both teams, stands with her feet centred on the hex in every
// direction, holds a sword only while attacking, and ?key=0 leaves the new art out.
// Run: node serve.js &  then  NODE_PATH=$(npm root -g) node tkey_sprites.js
const {chromium}=require('playwright');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
const fs=require('fs');const src=fs.readFileSync(__dirname+'/../game/sprites.js','utf8');
const looks=[...src.match(/KEY_LOOKS = \{([\s\S]*?)\n?\s*\};/)[1].matchAll(/'(\w+\/\w+)':/g)].map(m=>m[1]);
const gone=looks.flatMap(l=>['ally','enemy'].map(t=>l.replace('/','/'+t+'/'))).filter(f=>!fs.existsSync(__dirname+'/../game/sprites/key/'+f+'.png'));
ok(looks.length>=5&&!gone.length,looks.length+' looks, each with an ally and an enemy sheet '+gone);
const arms=[...new Set([...src.matchAll(/weapon: '(\w+)'/g)].map(m=>m[1]))].filter(w=>!fs.existsSync(__dirname+'/../game/sprites/key/weapon/'+w+'.png'));
ok(!arms.length,'every weapon they hold has a picture '+arms);
const npc=[...src.match(/KEY_NPC = \{([^}]*)\}/)[1].matchAll(/(\w+): (null|false|'(\w+)')/g)].map(m=>[m[1],m[3]]),lost=npc.filter(([k,w])=>[['npc/'+k],w?['weapon/'+w]:[]].flat().some(f=>!fs.existsSync(__dirname+'/../game/sprites/key/'+f+'.png')));
ok(npc.length===30&&!lost.length,'all 30 named characters have a sheet and a weapon picture '+lost);
(async()=>{const b=await chromium.launch();
  for(const q of ['','?key=0']){
    const p=await b.newPage({viewport:{width:390,height:780}});const errs=[],seen=[];p.on('pageerror',e=>errs.push(String(e)));
    p.on('response',r=>{const m=r.url().match(/sprites\/(key\/[\w\/]+)\.png/);if(m&&r.ok())seen.push(m[1])});
    await p.goto('http://localhost:8766/index.html'+q);await p.waitForTimeout(2500);
    const run=()=>p.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=400;const g=c.getContext('2d',{willReadFrequently:true});
      const foe={x:0,y:0,hp:9,team:'E'};SPR.setUnits(()=>[foe]);const out=[];let to=[0,0];SPR.frame(()=>to);
      for(const d of [[-40,60],[40,60],[-40,-60],[40,-60]]){to=[200+d[0],200+d[1]];const u=window.__u=window.__u||{};const w={x:1,y:1,hp:9,team:'P',job:'warrior',race:'wood_elf',sex:'f',build:{race:'wood_elf',sex:'f',primary:'warrior',name:'Sel'}};
        const shot=()=>{g.clearRect(0,0,400,400);SPR.draw(g,w,200,200,40,false);const px=g.getImageData(0,0,400,400).data;let lo=400,hi=0,bot=0,n=0;
          for(let y=0;y<400;y++)for(let x=0;x<400;x++)if(px[(y*400+x)*4+3]>120){n++;if(y>bot)bot=y}
          for(let y=bot-9;y<=bot;y++)for(let x=0;x<400;x++)if(px[(y*400+x)*4+3]>120){lo=Math.min(lo,x);hi=Math.max(hi,x)}return{mid:(lo+hi)/2,bot,n,url:c.toDataURL().length}};
        const s=shot();SPR.attack(w,{x:0,y:0});const a=shot();out.push({s,a})}
      return{ready:SPR.ready({job:'warrior',team:'P',race:'wood_elf',sex:'f',build:{race:'wood_elf',sex:'f',primary:'warrior'}}),wide:SPR.wide({job:'warrior',team:'P',race:'wood_elf',sex:'f',build:{race:'wood_elf',sex:'f',primary:'warrior'}}),out}});
    await run();await p.waitForTimeout(900);const r=await run();
    if(!q){ok(seen.includes('key/wood_elf/ally/warrior_f'),'the new sheet loads ('+seen+')');ok(seen.includes('key/weapon/sword'),'and the sword');ok(r.wide,'the board knows her poses are wide');
      ok(r.out.every(o=>Math.abs(o.s.mid-200)<=6),'feet centred on the hex, all four sides '+r.out.map(o=>o.s.mid));
      ok(r.out.every(o=>o.s.bot>=198&&o.s.bot<=212),'and at its middle '+r.out.map(o=>o.s.bot));
      ok(r.out.every(o=>o.a.n>o.s.n*1.05),'the attack draws a different, wider pose')}
    else ok(!seen.length&&!r.wide,'?key=0 leaves the new art out');
    ok(!errs.length,'no page errors '+errs.slice(0,2));await p.close()}
  await b.close();console.log(fails?fails+' failed':'all passed');process.exit(fails?1:0)})();
