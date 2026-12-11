// Landmarks for the story maps: whole buildings drawn as one piece, standing over several tiles (the tiles under them are blocked).
// Built from the same low-poly pen as props.js, in hex units, textured and lit like everything else. Pictures only.
(function(){
const TAU=Math.PI*2,P=window.PROPART;
const WOOD='#3b2616',TRIM='#c9bd9c';
// a box turned by yaw: its corners in the ground plane, and a way to put points on its four walls
function frame(u,v,w,d,yaw){const c=Math.cos(yaw),s=Math.sin(yaw),at=(a,b,z)=>[u+a*c-b*s,v+a*s+b*c,z];
  const side=(a,b,z=0)=>[a*c-b*s,a*s+b*c,z]; // z: the upward part of a roof slope's normal
  // walls: [normal, half length, point(s: -1..1 along it, height, lift off the face)]
  const walls=[[side(0,1),w,(t,z,o=0)=>at(t*w,d+o,z)],[side(1,0),d,(t,z,o=0)=>at(w+o,-t*d,z)],[side(-1,0),d,(t,z,o=0)=>at(-w-o,t*d,z)],[side(0,-1),w,(t,z,o=0)=>at(-t*w,-d-o,z)]];
  return{at,side,walls}}
const quad=(W,t,dw,z0,z1,o)=>[W[2](t-dw,z0,o),W[2](t+dw,z0,o),W[2](t+dw,z1,o),W[2](t-dw,z1,o)];
function arch(W,t,dw,z0,z1,rise,o){const pts=[W[2](t-dw,z0,o),W[2](t+dw,z0,o),W[2](t+dw,z1,o)];for(let i=1;i<6;i++){const a=i/6*Math.PI;pts.push(W[2](t+Math.cos(a)*dw,z1+Math.sin(a)*rise,o))}pts.push(W[2](t-dw,z1,o));return pts}
function windowAt(K,W,t,z,dw,h,o={}){const n=W[0];
  K.face(quad(W,t,dw+.06/W[1],z-.07,z+h+.07,.03),'logs',n);
  const glass=o.arch?arch(W,t,dw,z,z+h*.72,h*.32,.05):quad(W,t,dw,z,z+h,.05);
  if(o.arch)K.face(arch(W,t,dw+.08/W[1],z-.08,z+h*.72,h*.32+.1,.04),'pale',n);
  K.flat(glass,o.lit===false?'#2b3a4e':'#f2b85a','#241608',.03);
  K.flat(o.arch?[glass[0],W[2](t,z,.05),W[2](t,z+h,.05),glass[glass.length-1]]:quad(W,t-dw/2,dw/2,z,z+h,.055),'rgba(60,30,10,.22)');
  K.line(W[2](t,z,.07),W[2](t,z+h*(o.arch?1.02:1),.07),WOOD,.045);K.line(W[2](t-dw,z+h*.5,.07),W[2](t+dw,z+h*.5,.07),WOOD,.04);
  K.line(W[2](t-dw-.1/W[1],z-.09,.09),W[2](t+dw+.1/W[1],z-.09,.09),TRIM,.08);
  if(o.shutter)for(const q of [-1,1]){const c=t+q*(dw+(dw*.55)+.04/W[1]);K.flat(quad(W,c,dw*.5,z,z+h,.06),o.shutter,'#1c1006',.025);K.line(W[2](c,z+.08,.07),W[2](c,z+h-.08,.07),'rgba(0,0,0,.35)',.02)}
  if(o.box){K.face(quad(W,t,dw+.05/W[1],z-.3,z-.1,.16),'planks',n);for(let i=0;i<7;i++){const a=W[2](t-dw+i*dw/3,z-.05+(i%2)*.05,.17);K.dot(a,.07,'#4f7a34');K.dot([a[0],a[1],a[2]+.06],.045,['#d9546a','#f1d35a','#f4ead0'][i%3])}}}
function doorAt(K,W,t,dw,h,o={}){const n=W[0];
  K.face(arch(W,t,dw+.14/W[1],0,h*.8,h*.26+.14,.04),o.stone?'pale':'logs',n);
  K.face(arch(W,t,dw,0,h*.8,h*.24,.06),'planks2',n);for(const q of [-.5,0,.5])K.line(W[2](t+q*dw,.05,.08),W[2](t+q*dw,h*.92,.08),'rgba(30,16,4,.6)',.025);
  K.line(W[2](t-dw,h*.3,.09),W[2](t+dw,h*.3,.09),'#26201c',.045);K.line(W[2](t-dw,h*.68,.09),W[2](t+dw,h*.68,.09),'#26201c',.045);K.dot(W[2](t+dw*.55,h*.45,.1),.05,'#caa468');
  K.face(quad(W,t,dw+.3/W[1],0,.12,.34),'stone',n)}
function timber(K,W,z0,z1,bays,brace){const n=W[0];if(K.facing(n)<=.02)return;
  for(const z of [z0+.04,z1-.04])K.line(W[2](-1,z,.03),W[2](1,z,.03),WOOD,.12);
  for(let i=0;i<=bays;i++){const t=-1+2*i/bays;K.line(W[2](t,z0,.03),W[2](t,z1,.03),WOOD,i===0||i===bays?.14:.085)}
  if(brace)for(let i=0;i<bays;i+=2){const a=-1+2*i/bays,b=-1+2*(i+1)/bays,m=(z0+z1)/2;if(i%4===0){K.line(W[2](a,z0,.03),W[2](b,m,.03),WOOD,.07)}else K.line(W[2](a,m,.03),W[2](b,z0,.03),WOOD,.07)}}
function smoke(K,x,y,z,r){for(let i=0;i<6;i++){const a=[x+.12*i+(r()-.5)*.2,y,z+.2+i*.34];K.dot(a,.13+i*.045,`rgba(232,232,240,${.4-i*.055})`)}}
function chimney(K,x,y,z0,z1,r,smk){K.box(x,y,z0,z1,.26,.26,0,'ashlar');K.box(x,y,z1,z1+.1,.34,.34,0,'stone');for(const q of [-.12,.12])K.box(x+q,y,z1+.1,z1+.32,.08,.08,0,'tile');if(smk)smoke(K,x,y,z1+.35,r)}
// a pitched roof over frame F: ridge along the width ('u') or the depth ('v')
function roof(K,F,w,d,z,rise,m,o={}){const e=o.eave===undefined?.3:o.eave,wall=o.gable||'plaster',n=F.side;
  if(o.ridge==='v'){ // gables face front and back
    const W=w+e,D=d+e,zl=z-.08;
    for(const q of [1,-1])K.face([F.at(q*w,q*d,z),F.at(-q*w,q*d,z),F.at(0,q*d,z+rise)],wall,n(0,q));
    for(const q of [-1,1]){const S=[F.at(q*W,D,zl),F.at(q*W,-D,zl),F.at(0,-D,z+rise+.12),F.at(0,D,z+rise+.12)];K.face(S,m,n(q*rise,0,W));
      for(let i=1;i<6;i++){const f=i/6;K.litLine([F.at(q*W*(1-f),D,zl+(rise+.2)*f),F.at(q*W*(1-f),-D,zl+(rise+.2)*f)],n(q*rise,0,W),'rgba(20,10,4,.28)',.03)}}
    for(const q of [-1,1])K.line(F.at(q*W,D,zl),F.at(0,D,z+rise+.12),WOOD,.14);
    K.line(F.at(0,D,z+rise+.14),F.at(0,-D,z+rise+.14),'#2e1d10',.15);
    if(K.facing(n(0,1))>.02){K.line(F.at(0,d+.03,z),F.at(0,d+.03,z+rise),WOOD,.1);K.line(F.at(-w,d+.03,z),F.at(w,d+.03,z),WOOD,.12);for(const q of [-1,1])K.line(F.at(q*w*.55,d+.03,z),F.at(0,d+.03,z+rise*.55),WOOD,.07)}
    return}
  const W=w+e,D=d+e,zl=z-.08,top=z+rise+.1;
  const slope=q=>{const S=[F.at(-W,q*D,zl),F.at(W,q*D,zl),F.at(W,0,top),F.at(-W,0,top)],nn=n(0,q*rise,D);K.face(S,m,nn);
    for(let i=1;i<7;i++){const f=i/7;K.litLine([F.at(-W,q*D*(1-f),zl+(top-zl)*f),F.at(W,q*D*(1-f),zl+(top-zl)*f)],nn,'rgba(20,10,4,.3)',.03)}
    K.litLine([F.at(-W,q*D,zl),F.at(W,q*D,zl)],nn,'#2e1d10',.1)};
  slope(-1);
  for(const q of [-1,1]){K.face([F.at(q*w,d,z),F.at(q*w,-d,z),F.at(q*w,0,z+rise)],wall,n(q,0));if(K.facing(n(q,0))>.02){K.line(F.at(q*(w+.03),0,z),F.at(q*(w+.03),0,z+rise),WOOD,.09);K.dot(F.at(q*(w+.05),0,z+rise*.4),.16,'#2b3a4e')}}
  slope(1);
  for(const q of [-1,1])for(const s of [-1,1])K.line(F.at(q*W,s*D,zl),F.at(q*W,0,top),WOOD,.11);
  K.line(F.at(-W,0,top+.02),F.at(W,0,top+.02),'#2e1d10',.15)}
// walls of a storey: textured faces on every side that can be seen
function walls(K,F,w,d,z0,z1,m){const A=[F.at(-w,-d,z0),F.at(w,-d,z0),F.at(w,d,z0),F.at(-w,d,z0)],B=A.map(p=>[p[0],p[1],z1]);K.solid(K.bridge(A,B).concat([B]),m)}
// a gabled dormer sitting on a front roof slope
function dormer(K,F,a,b,z,r){const w=.34;K.face([F.at(a-w,b,z),F.at(a+w,b,z),F.at(a+w,b,z+.55),F.at(a,b,z+.95),F.at(a-w,b,z+.55)],'plaster',F.side(0,1));
  K.flat([F.at(a-.17,b+.03,z+.12),F.at(a+.17,b+.03,z+.12),F.at(a+.17,b+.03,z+.55),F.at(a-.17,b+.03,z+.55)],'#f2b85a','#241608',.035);K.line(F.at(a,b+.05,z+.12),F.at(a,b+.05,z+.55),WOOD,.03);
  for(const q of [-1,1]){K.face([F.at(a+q*(w+.1),b+.14,z+.5),F.at(a,b+.14,z+1.02),F.at(a,b-.75,z+1.02),F.at(a+q*(w+.1),b-.5,z+.5)],'tile',F.side(q*.5,0,.6));K.line(F.at(a+q*(w+.1),b+.15,z+.5),F.at(a,b+.15,z+1.02),WOOD,.07)}}
function flowers(K,x,y,r){for(let i=0;i<12;i++){const a=[x+(r()-.5)*1,y+(r()-.5)*.4,.04+r()*.18];K.dot(a,.09,'#4f7a34');K.dot([a[0],a[1],a[2]+.08],.05,['#d9546a','#f1d35a','#f4ead0','#8fa4e8'][r()*4|0])}}

// ---- the coaching inn: two storeys, the upper jettied out, a dormered shingle roof and a hanging sign
function inn(K,E,r){const y=-1.2,F=frame(0,y,3.1,1.25,.16),U=frame(0,y,3.32,1.45,.16);
  K.shadow(3.9,.28,.4,-.6);walls(K,F,3.1,1.25,0,.35,'ashlar');walls(K,F,3.06,1.22,.35,1.85,'plaster');
  for(const W of F.walls)timber(K,W,.35,1.85,W[1]>2?8:4,false);
  const f=F.walls[0];doorAt(K,f,0,.2,1.55);for(const t of [-.68,-.38,.4,.7])windowAt(K,f,t,.72,.09,.72,{shutter:'#5b7a4a',box:true});
  for(const W of F.walls.slice(1,3))if(K.facing(W[0])>.02)windowAt(K,W,0,.72,.24,.72,{shutter:'#5b7a4a'});
  walls(K,U,3.32,1.45,1.85,3.35,'plaster');for(let i=0;i<=9;i++)K.dot(U.walls[0][2](-.97+i*.215,1.85,.08),.09,'#4a2e16');
  for(const W of U.walls)timber(K,W,1.9,3.35,W[1]>2?10:4,true);
  for(const t of [-.72,-.36,0,.36,.72])windowAt(K,U.walls[0],t,2.22,.08,.72,{box:t!==0});
  for(const W of U.walls.slice(1,3))if(K.facing(W[0])>.02)for(const t of [-.45,.45])windowAt(K,W,t,2.22,.17,.72);
  roof(K,U,3.32,1.45,3.35,1.75,'shingle',{eave:.34});
  for(const a of [-1.7,1.7])dormer(K,U,a,.9,4.05,r);
  chimney(K,-2.2,y-.5,4.2,5.7,r,true);chimney(K,2.4,y-.4,4.1,5.5,r,false);
  // the sign on its bracket, a lantern by the door, a bench and barrels
  K.line(F.at(-1.1,1.3,1.78),F.at(-1.1,2.25,1.78),'#1f1a16',.08);const s=F.at(-1.1,2.1,1.2);K.line([s[0],s[1],1.76],[s[0],s[1],1.5],'#1f1a16',.03);
  K.flat([[s[0]-.36,s[1],.95],[s[0]+.36,s[1],.95],[s[0]+.36,s[1],1.5],[s[0]-.36,s[1],1.5]],'#2f4a3a','#e0b04a',.05);K.dot([s[0],s[1]+.03,1.23],.14,'#e0b04a');K.dot([s[0],s[1]+.04,1.23],.08,'#b8862c');
  const l=f[2](.2,1.35,.2);K.glow(l,.9,'255,190,100',.55);K.dot(l,.1,'#ffd36a');
  const b=F.at(1.7,1.6,0);K.box(b[0],b[1],.22,.36,.62,.18,.16,'planks');for(const q of [-.5,.5])K.box(b[0]+q,b[1],0,.22,.07,.12,.16,'logs');
  for(const [a,c] of [[2.9,1.65],[3.35,1.2]]){const p=F.at(a,c,0);K.frustum(p[0],p[1],0,.62,.26,.22,9,'planks2');K.frustum(p[0],p[1],.2,.28,.29,.29,9,'iron');K.frustum(p[0],p[1],.5,.56,.27,.27,9,'iron')}
  flowers(K,...F.at(-2.5,1.55,0).slice(0,2),r)}
// ---- the toll-house: a stone ground floor with the clerk's hatch, a timber room over it, a red tile roof
function tollhouse(K,E,r){const y=-.9,F=frame(0,y,1.55,1,.12),U=frame(0,y,1.7,1.12,.12);
  K.shadow(2.2,.28,.3,-.4);walls(K,F,1.55,1,0,1.7,'ashlar');const f=F.walls[0];doorAt(K,f,-.48,.22,1.45,{stone:true});
  K.face(quad(f,.4,.34,.6,1.4,.04),'logs',f[0]);K.flat(quad(f,.4,.28,.68,1.32,.06),'#1d130a');K.flat(quad(f,.4,.12,.68,1,.07),'#f2b85a');
  K.face(quad(f,.4,.4,.5,.62,.3),'planks',f[0]);for(let i=0;i<5;i++)K.dot(f[2](.18+i*.09,.64,.3),.045,'#f1d35a');
  K.flat([f[2](.02,1.5,.04),f[2](.78,1.5,.04),f[2](.88,1.2,.45),f[2](-.08,1.2,.45)],'#8e1f28','#3a0c10',.035);
  walls(K,U,1.7,1.12,1.7,2.85,'plaster');for(const W of U.walls)timber(K,W,1.74,2.85,4,true);
  for(const t of [-.4,.4])windowAt(K,U.walls[0],t,2,.16,.6,{shutter:'#8e1f28'});
  roof(K,U,1.7,1.12,2.85,1.35,'tile',{ridge:'v',eave:.3});chimney(K,-1.15,y-.2,3,4.3,r,true);
  const c=U.at(0,1.15,3.5);K.dot(c,.27,'#e8dfc0');K.dot(c,.2,'#a32a22');K.dot(c,.08,'#f1d35a');
  const l=f[2](-.86,1.5,.2);K.glow(l,.8,'255,190,100',.55);K.dot(l,.09,'#ffd36a')}
// ---- a thatched cottage; every one a little different
function cottage(K,E,r){const alt=E.x>10,yaw=alt?-.22:.24,y=-.9,F=frame(0,y,1.75,1,yaw);
  K.shadow(2.4,.28,.3,-.4);walls(K,F,1.75,1,0,.3,'rock');walls(K,F,1.72,.98,.3,1.65,alt?'canvas':'plaster');
  for(const W of F.walls)timber(K,W,.3,1.65,W[1]>1.2?4:2,alt);
  const f=F.walls[0];doorAt(K,f,alt?.35:-.35,.17,1.35);for(const t of alt?[-.55,-.12]:[.2,.65])windowAt(K,f,t,.7,.11,.6,{box:true,shutter:'#5a6f86'});
  for(const W of F.walls.slice(1,3))if(K.facing(W[0])>.02)windowAt(K,W,0,.7,.22,.6);
  roof(K,F,1.75,1,1.65,1.4,'thatch',{eave:.42});chimney(K,alt?-1:1,y-.35,2.2,3.35,r,true);flowers(K,...F.at(alt?1:-1,1.35,0).slice(0,2),r);
  for(let i=0;i<4;i++){const p=F.at((alt?-1:1)*(2.1),.8-i*.34,0);K.limb([p[0],p[1],.17],[p[0]+.55,p[1],.17],.18,.18,'logs');K.dot([p[0]+.55,p[1],.17],.08,'#c89a60')}}
// ---- the tithe barn: tall doors and a loft
function barn(K,E,r){const y=-1,F=frame(0,y,2,1.2,.2);K.shadow(2.8,.28,.3,-.4);walls(K,F,2,1.2,0,1.8,'planks');const f=F.walls[0];
  for(const W of F.walls)if(K.facing(W[0])>.02)for(let i=0;i<=8;i++)K.line(W[2](-1+i/4,0,.02),W[2](-1+i/4,1.8,.02),'rgba(36,20,8,.65)',.04);
  K.face(quad(f,0,.4,0,1.55,.04),'planks2',f[0]);for(const q of [-.4,0,.4])K.line(f[2](q,0,.07),f[2](q,1.55,.07),WOOD,.09);for(const q of [-1,1]){K.line(f[2](q*.4,0,.08),f[2](0,1.55,.08),WOOD,.07);K.line(f[2](0,0,.08),f[2](q*.4,1.55,.08),WOOD,.07)}
  K.line(f[2](-.43,1.6,.09),f[2](.43,1.6,.09),WOOD,.12);
  roof(K,F,2,1.2,1.8,1.5,'thatch',{ridge:'v',eave:.4,gable:'planks'});
  const lo=F.at(0,1.25,2.05);K.flat([[lo[0]-.34,lo[1],2],[lo[0]+.34,lo[1],2],[lo[0]+.34,lo[1],2.6],[lo[0]-.34,lo[1],2.6]],'#24150a','#8a6a3a',.07);K.rock(lo[0],lo[1],1.98,.26,.34,'sack',r,{line:'rgba(90,60,10,.6)'});
  for(let i=0;i<3;i++){const p=F.at(-2.5-i*.1,.9-i*.5,0);K.rock(p[0],p[1],0,.34,.5,'sack',r,{line:'rgba(90,60,10,.6)'})}}
// ---- the chapel of the Hearth: buttressed nave, rose window, a bell tower with a slate spire
function chapel(K,E,r){const y=-1.7,F=frame(.55,y,2.3,1.35,-.18),T=frame(-2.3,y+.5,1,1,-.18);
  K.shadow(4,.28,.3,-.8);walls(K,F,2.38,1.42,0,.35,'rock');walls(K,F,2.3,1.35,.35,2.5,'ashlar');const f=F.walls[0];
  for(const t of [-.5,0,.5])windowAt(K,f,t,.8,.11,1.2,{arch:true});
  for(const t of [-.76,-.25,.25,.76]){const a=f[2](t,0,.14);K.box(a[0],a[1],0,1.55,.16,.2,-.18,'ashlar',{top:'stone'});const b=f[2](t,0,.07);K.box(b[0],b[1],1.55,2.2,.13,.12,-.18,'ashlar',{top:'stone'})}
  for(const W of F.walls.slice(1,3))if(K.facing(W[0])>.02){doorAt(K,W,0,.3,1.4,{stone:true});windowAt(K,W,0,1.75,.18,.6,{arch:true})}
  roof(K,F,2.3,1.35,2.5,2.1,'slate',{eave:.28,gable:'ashlar'});
  const w0=F.at(.5,.95,3.35);K.dot(w0,.5,'#d9d0bb');K.dot(w0,.4,'#241608');for(let i=0;i<8;i++){const a=i*TAU/8;K.dot([w0[0]+Math.cos(a)*.24,w0[1]+.02,w0[2]+Math.sin(a)*.24],.1,['#c9566a','#4a74c8','#e0b04a','#4f9a6a'][i%4]);K.line([w0[0],w0[1]+.03,w0[2]],[w0[0]+Math.cos(a)*.38,w0[1]+.03,w0[2]+Math.sin(a)*.38],'#d9d0bb',.035)}K.dot([w0[0],w0[1]+.05,w0[2]],.09,'#f1d35a');
  // the tower
  walls(K,T,1.07,1.07,0,.35,'rock');walls(K,T,1,1,.35,4.7,'ashlar');const g=T.walls[0];doorAt(K,g,0,.42,1.7,{stone:true});windowAt(K,g,0,2.4,.2,.8,{arch:true});
  K.face(quad(g,0,1.08,3.35,3.55,.1),'stone',g[0]);K.face(arch(g,0,.4,3.8,4.2,.35,.05),'dstone',g[0]);K.dot(g[2](0,4.1,.1),.2,'#caa44a');K.line(g[2](0,4.28,.1),g[2](0,4.45,.1),'#3a2410',.07);
  walls(K,T,1.14,1.14,4.7,4.92,'stone');
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const p=T.at(a*1.02,b*1.02,0);K.box(p[0],p[1],4.9,5.4,.13,.13,-.18,'stone');K.spike(p[0],p[1],5.4,.17,.45,'slate',4,[0,0],r)}
  const c=T.at(0,0,0);K.spike(c[0],c[1],4.9,1.2,3.3,'slate',8,[0,0],r);K.line([c[0],c[1],8.1],[c[0],c[1],8.85],'#e0b04a',.09);K.line([c[0]-.25,c[1],8.55],[c[0]+.25,c[1],8.55],'#e0b04a',.09);
  for(const t of [-.62,.62]){const p=g[2](t,.0,.45);flowers(K,p[0],p[1],r)}}
// ---- the windmill on its mound
function windmill(K,E,r){const y=-.5;K.shadow(1.9,.3,.5,-.2);K.rock(0,y,-.55,1.75,.7,'rock',r);
  K.frustum(0,y,.1,.8,1.3,1.22,10,'rock');K.frustum(0,y,.8,3.4,1.2,.82,10,'canvas');
  for(const z of [1.5,2.5]){K.flat([[-.18,y+1.12-(z-1)*.17,z],[.18,y+1.12-(z-1)*.17,z],[.18,y+1.1-(z-.5)*.17,z+.42],[-.18,y+1.1-(z-.5)*.17,z+.42]],'#2b3a4e','#3a2410',.07)}
  K.flat([[-.28,y+1.27,.1],[.28,y+1.27,.1],[.28,y+1.22,.85],[0,y+1.2,1.02],[-.28,y+1.22,.85]],'#6a4522','#241608',.06);
  K.frustum(0,y,3.4,3.55,.98,.98,10,'planks2');K.spike(0,y,3.55,.98,1.15,'shingle',10,[0,-.1],r);
  const hy=y+1.15,hz=3.35;
  for(let i=0;i<4;i++){const a=i*TAU/4+.62,c=Math.cos(a),s=Math.sin(a),at=(l,w)=>[c*l-s*w,hy+.06,hz+s*l+c*w];
    K.flat([at(.55,.06),at(2.45,.06),at(2.45,.52),at(.55,.52)],'rgba(236,228,205,.93)','#5a4326',.04);
    for(let n=0;n<=5;n++)K.line(at(.55+n*.38,0),at(.55+n*.38,.54),'#5a4326',.035);K.line(at(.55,.29),at(2.45,.29),'#5a4326',.03);K.line(at(0,0),at(2.55,0),'#3b2616',.1)}
  K.dot([0,hy+.1,hz],.17,'#3b2616');K.dot([0,hy+.14,hz],.07,'#caa468')}
// ---- the stone bridge: parapets and lantern posts along both sides of the deck, running back across the river
function bridge(K,E,r){for(const x of [-1.72,1.72]){K.box(x,-.75,0,.5,.17,1.55,0,'ashlar',{top:'stone'});K.box(x,-.75,.5,.62,.23,1.6,0,'stone');
    for(const y of [-2.35,.85]){K.box(x,y,0,.66,.25,.25,0,'ashlar');K.box(x,y,.66,.8,.31,.31,0,'stone');K.line([x,y,.8],[x,y,1.02],'#1f1a16',.06);K.glow([x,y,1.1],.45,'255,190,100',.5);K.dot([x,y,1.08],.09,'#ffd36a')}}}
// ---- a castle's drum tower: battered stone, arrow slits, a crenel ring, a conical slate roof and a long banner in the house colour
function drumTower(cloth){return(K,E,r)=>{const y=-.1;K.shadow(1.7,.3,.4,-.3);
  K.frustum(0,y,0,.5,1.36,1.22,12,'rock');K.frustum(0,y,.5,5.1,1.16,1.04,12,'ashlar');
  for(const z of [2.1,3.7])for(const a of [.35,1.2,1.95,2.8]){const c=Math.cos(a),s=Math.sin(a);K.line([c*1.14,y+s*1.14,z],[c*1.14,y+s*1.14,z+.55],'#171014',.11);if(a>1&&a<2)K.glow([c*1.2,y+s*1.2,z+.25],.35,'255,180,90',.4)}
  K.frustum(0,y,4.9,5.15,1.2,1.34,12,'stone');K.frustum(0,y,5.15,5.55,1.34,1.34,12,'ashlar');
  for(let i=0;i<10;i++){const a=i*TAU/10+.3;K.box(Math.cos(a)*1.22,y+Math.sin(a)*1.22,5.55,5.92,.17,.17,a,'stone')}
  K.spike(0,y,5.55,1.12,2.5,'slate',12,[0,0],r);K.line([0,y,7.9],[0,y,9],'#3a2a18',.08);K.dot([0,y,9.02],.09,'#e0b04a');
  K.flat([[0,y,8.95],[.95,y,8.78],[.7,y,8.55],[.95,y,8.3],[0,y,8.42]],cloth,'#241008',.04);
  const f=y+1.2;K.line([-.55,f+.05,4.7],[.55,f+.05,4.7],'#4a3418',.09);
  K.flat([[-.42,f+.04,4.65],[.42,f+.04,4.65],[.42,f+.14,2.7],[0,f+.15,2.35],[-.42,f+.14,2.7]],cloth,'#e0b04a',.05);
  K.flat([[0,f+.16,4.2],[.2,f+.16,3.75],[0,f+.17,3.3],[-.2,f+.16,3.75]],'#e0b04a','#5a3c10',.03)}}
// ---- a great keep behind the walls: a tall stone block with corner turrets, a steep roof, lit windows and the house banner
function greatKeep(cloth){return(K,E,r)=>{const y=-1,F=frame(0,y,2.5,.9,0);K.shadow(3.6,.3,.5,-.5);
  walls(K,F,2.62,1.02,0,.45,'rock');walls(K,F,2.5,.9,.45,4,'ashlar');walls(K,F,2.6,1,4,4.25,'stone');const f=F.walls[0];
  for(const t of [-.66,-.42,.42,.66]){windowAt(K,f,t,1,.07,.8,{arch:true});windowAt(K,f,t,2.55,.07,.8,{arch:true})}
  doorAt(K,f,0,.2,1.9,{stone:true});
  K.flat([f[2](-.17,3.85,.1),f[2](.17,3.85,.1),f[2](.17,2.5,.12),f[2](0,2.25,.13),f[2](-.17,2.5,.12)],cloth,'#e0b04a',.05);
  K.flat([f[2](0,3.5,.15),f[2](.07,3.15,.15),f[2](0,2.8,.15),f[2](-.07,3.15,.15)],'#e0b04a','#5a3c10',.03);
  roof(K,F,2.3,.85,4.25,1.8,'slate',{eave:.2,gable:'ashlar'});
  for(const q of [-1,1]){const x=q*2.65,v=y+.8;K.frustum(x,v,0,5,.66,.58,10,'ashlar');K.frustum(x,v,4.9,5.35,.72,.72,10,'stone');K.spike(x,v,5.35,.74,1.9,'slate',10,[0,0],r);
    for(const z of [1.5,3.2])K.line([x,v+.65,z],[x,v+.65,z+.55],'#171014',.1);
    K.line([x,v,7.2],[x,v,7.9],'#3a2a18',.06);K.flat([[x,v,7.88],[x+.6,v,7.74],[x+.42,v,7.6],[x+.6,v,7.46],[x,v,7.55]],cloth,'#241008',.035)}}}
// ---- the gate: two iron-bound doors, two hexes wide, between stone posts with nothing over them
function greatGate(cloth,open){return(K,E,r)=>{const y=-1,P=(x,z,o=0)=>[x,y+o,z],G='#e8bd55',D='#6a4510';
  for(const q of [-1,1]){if(!open){K.flat([P(0,0),P(q*1.5,0),P(q*1.5,2.35),P(q*1.05,2.75),P(q*.5,2.98),P(0,3.05)],'#6b3a22','#241408',.07);
    for(const x of [.4,.8,1.2])K.line(P(q*x,.05,.03),P(q*x,2.95-x*.32,.03),'rgba(30,16,4,.5)',.03);
    for(const z of [.4,1.15,2.2]){K.line(P(q*.05,z,.05),P(q*1.45,z,.05),G,.11);for(const x of [.3,.65,1,1.3])K.dot(P(q*x,z,.08),.045,D)}
    K.flat([P(q*.45,1.45,.1),P(q*1.05,1.45,.1),P(q*1.08,1.95,.1),P(q*.92,1.72,.1),P(q*.75,2.02,.1),P(q*.58,1.72,.1),P(q*.42,1.95,.1)],G,D,.035)}
    else{K.flat([P(q*1.5,0),P(q*1.12,0,-.8),P(q*1.12,2.5,-.8),P(q*1.5,2.4)],'#4f2b1a','#241408',.07);for(const z of [.4,1.15,2.2])K.line(P(q*1.48,z,.03),P(q*1.14,z,-.76),G,.09)}
    const x=q*1.82;K.box(x,y,0,.35,.42,.44,0,'stone');K.box(x,y,.35,3.5,.25,.3,0,'pale',{top:'stone'});K.box(x,y,3.5,3.75,.37,.42,0,'stone');
    K.dot([x,y,4],.23,G);K.dot([x,y,4.3],.11,G);
    K.line([x,y,4.3],[x,y,5.4],'#3a2a18',.07);K.flat([[x,y,5.38],[x+q*1,y,5.18],[x+q*.72,y,5],[x+q*1,y,4.82],[x,y,4.72]],cloth,G,.04);
    K.glow([x,y+.45,2.1],.9,'255,170,70',.6);K.line([x,y+.34,1.7],[x,y+.5,2.05],'#3a2a18',.09);K.dot([x,y+.52,2.2],.14,'#ff9a3c')}
  if(!open){K.line(P(0,0,.06),P(0,3.05,.06),'#170f08',.08);K.dot(P(-.16,1.15,.13),.1,G);K.dot(P(.16,1.15,.13),.1,G)}}}
// ---- the house banner down a gate tower's front face, hung from its top
function towerBanner(cloth){return(K,E,r)=>{const B=(x,z,o=0)=>[x,1.06+o,z],G='#e8bd55';K.line(B(-1,-.62),B(1,-.62),'#4a3418',.14);for(const q of [-1,1])K.dot(B(q*1,-.62),.13,G);
  K.flat([B(-.82,-.68),B(.82,-.68),B(.82,-3.75),B(0,-4.4),B(-.82,-3.75)],cloth,G,.12);
  K.flat([B(-.5,-1.75,.04),B(-.55,-1.05,.04),B(-.24,-1.4,.04),B(0,-.9,.04),B(.24,-1.4,.04),B(.55,-1.05,.04),B(.5,-1.75,.04)],G,'#6a4510',.04);
  K.flat([B(0,-2.05,.04),B(.42,-2.75,.04),B(0,-3.5,.04),B(-.42,-2.75,.04)],G,'#6a4510',.04);K.dot(B(0,-2.75,.07),.16,cloth)}}
function wallBanner(cloth){return(K,E,r)=>{const B=(x,z,o=0)=>[x,1.04+o,z],G='#e8bd55';K.line(B(-.55,-.7),B(.55,-.7),'#4a3418',.11);
  K.flat([B(-.42,-.74),B(.42,-.74),B(.42,-2.65),B(0,-3.1),B(-.42,-2.65)],cloth,G,.07);K.flat([B(0,-1.25,.04),B(.22,-1.7,.04),B(0,-2.2,.04),B(-.22,-1.7,.04)],G,'#6a4510',.03)}}
function winch(K,E,r){const G='#e8bd55';const ring=(rr,z)=>Array.from({length:18},(_,i)=>[Math.cos(i/18*TAU)*rr,Math.sin(i/18*TAU)*rr,z]);
  K.flat(ring(.74,.06),'#3b2a18','#14100c',.06);K.flat(ring(.58,.09),'#a8773c','#2b2620',.05);
  for(let i=0;i<6;i++){const a=i/6*TAU+.3;K.line([0,0,.12],[Math.cos(a)*.78,Math.sin(a)*.78,.12],'#3a2410',.13);K.dot([Math.cos(a)*.8,Math.sin(a)*.8,.13],.1,G)}
  K.dot([0,0,.18],.24,'#2b2620');K.dot([0,0,.22],.14,G)}
// ---- the causeway's two low stone rails with their end posts
function causeway(K,E,r){const G='#e8bd55';for(const x of [-2.25,2.25]){K.box(x,-2,0,.45,.16,2.4,0,'pale',{top:'stone'});
  K.box(x,-3.4,0,1,.4,.4,0,'pale',{top:'stone'});K.box(x,-3.4,1,1.18,.5,.5,0,'stone');
  K.frustum(x,-3.4,1.18,2.3,.38,.22,8,'pale');K.frustum(x,-3.4,2.3,2.65,.32,.27,8,'pale');K.frustum(x,-3.4,2.65,3.15,.19,.17,8,'pale');
  K.frustum(x,-3.4,3.1,3.26,.22,.22,8,'gold');for(let i=0;i<5;i++)K.dot([x+Math.cos(i*TAU/5+.6)*.18,-3.4+Math.sin(i*TAU/5+.6)*.18,3.4],.065,G);
  K.line([x,-2.98,1.18],[x,-2.98,2.45],'#e4ded0',.1);K.line([x-.2,-2.97,2.38],[x+.2,-2.97,2.38],G,.09);
  K.box(x,.4,0,.9,.32,.32,0,'pale',{top:'stone'});K.frustum(x,.4,.9,1.2,.2,.38,10,'gold');K.glow([x,.4,1.55],1,'255,165,60',.65);K.dot([x,.4,1.38],.2,'#ff8a2a');K.dot([x,.4,1.58],.11,'#ffe08a')}}
// ---- loose timber lying in a lane
function lumber(K,E,r){for(const [x0,y0,x1,y1,c] of [[-.55,-.25,.4,.3,'#9a7448'],[-.45,.28,.55,-.1,'#7d5a34'],[-.1,-.4,.2,.45,'#b08a58']]){K.line([x0,y0,.05],[x1,y1,.07],'#2a1c0c',.17);K.line([x0,y0,.09],[x1,y1,.11],c,.1)}}
function chimney(K,E,r){K.box(0,0,-.7,.95,.26,.22,0,'ashlar',{top:'stone'});K.box(0,0,.95,1.12,.33,.29,0,'stone');K.dot([0,0,1.18],.15,'#17120d')}
// ---- the pretty things of a town quarter: a tiered fountain, flower tubs, lamp posts and a string of pennants
function cityFountain(K,E,r){K.frustum(0,0,-.1,.55,1.02,.95,14,'pale');K.flat(Array.from({length:18},(_,i)=>[Math.cos(i/18*TAU)*.82,Math.sin(i/18*TAU)*.82,.57]),'#4fb7cc','#e9f6f4',.07);
  K.frustum(0,0,.55,1.35,.2,.14,10,'pale');K.frustum(0,0,1.35,1.55,.3,.5,12,'pale');K.flat(Array.from({length:14},(_,i)=>[Math.cos(i/14*TAU)*.4,Math.sin(i/14*TAU)*.4,1.57]),'#7fd0dd','#e9f6f4',.05);
  K.frustum(0,0,1.55,2.05,.1,.07,8,'pale');K.frustum(0,0,2.05,2.25,.14,.05,8,'gold');for(const q of [-1,1]){K.line([q*.1,0,2.1],[q*.42,.1,1.62],'rgba(210,244,250,.85)',.05);K.line([q*.42,.18,1.5],[q*.66,.35,.62],'rgba(210,244,250,.7)',.05)}K.glow([0,0,1.2],1.1,'170,230,255',.28)}
function planter(K,E,r){K.box(0,0,0,.38,.34,.26,0,'planks');for(let i=0;i<9;i++){const a=i*2.4,d=.06+(i%3)*.1,p=[Math.cos(a)*d,Math.sin(a)*d*.7,.48+(i%2)*.12];K.dot(p,.15,i%2?'#4f7a36':'#68963f');K.dot([p[0],p[1]+.05,p[2]+.1],.07,['#d8485c','#f2c14e','#f3eefc','#c65fa8'][i%4])}}
function lamp(K,E,r){K.box(0,0,0,.2,.16,.16,0,'stone');K.line([0,0,.2],[0,0,2.1],'#232027',.1);K.line([0,0,1.95],[.32,0,2.15],'#232027',.07);K.dot([.36,0,1.9],.17,'#ffd98a');K.line([.22,0,2.07],[.5,0,2.07],'#232027',.09);K.glow([.36,0,1.9],1.2,'255,196,100',.5)}
function pennants(K,E,r){const A=[-3.5,0,2.9],B=[3.5,0,2.9],at=t=>[A[0]+(B[0]-A[0])*t,0,2.9-.7*4*t*(1-t)];for(let i=0;i<16;i++)K.line(at(i/16),at((i+1)/16),'#3a2a18',.035);
  for(let i=1;i<16;i++){const p=at(i/16);K.flat([[p[0]-.17,0,p[2]],[p[0]+.17,0,p[2]],[p[0],0,p[2]-.42]],['#a8323a','#e0a93c','#2f6b78','#efe2bc'][i%4],'rgba(40,20,10,.6)',.025)}}
const add=(k,fn,box)=>P.add(k,fn,box); // box: [half width, height, depth below], hex units
add('bridge',bridge,[2.8,4,1.8]);add('gate_crown',greatGate('#8e1f28'),[3.2,6,1.8]);add('gate_crown_open',greatGate('#8e1f28',1),[3.2,6,1.8]);add('tower_banner',towerBanner('#8e1f28'),[1.4,0,5]);add('wall_banner',wallBanner('#8e1f28'),[.8,0,3.5]);add('winch',winch,[1.1,1,.8]);add('causeway',causeway,[3,8,1.8]);add('lumber',lumber,[.8,.5,.8]);add('chimney',chimney,[.6,2.2,1]);add('city_fountain',cityFountain,[1.5,3,1]);add('planter',planter,[.7,1.2,.6]);add('lamp',lamp,[1.8,3.6,.8]);add('pennants',pennants,[4,3.4,.6]);add('drum_crown',drumTower('#8e1f28'),[2,9.6,1.5]);add('keep_crown',greatKeep('#8e1f28'),[4,8.6,2]);add('inn',inn,[4.6,8,2]);add('tollhouse',tollhouse,[3,5.8,1.5]);add('cottage',cottage,[3.4,5.4,1.5]);add('barn',barn,[3.8,4.6,1.5]);
add('chapel',chapel,[4.8,10.4,2]);add('windmill',windmill,[3.2,6.8,2]);
})();
