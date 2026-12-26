// The stonework of the king's palace at Crown Keep (user, 2026-12-25: "Can you make the palace look better?"), after the user's reference picture: buttresses,
// moulded bands, tall traceried windows, louvred bell openings, a gabled porch with double doors, a great round window and pinnacles. Pictures only.
// A block asks for it with `gothic`: 'tower', 'front' (the nave), 'turret', 'wing', 'pier' (a bridge tower) or 'post' (a gatepost). city.js calls wall() for each wall seen and roof() once its roof is on.
(function(){
const LINE='rgba(74,52,26,.75)',PALE='#ead9ae',PANE='#34425c';
const tint=(h,k)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(h.slice(i,i+2),16)*k))).toString(16).padStart(2,'0')).join('');
const shade=(n,th)=>{const T=th*Math.PI/180,x=n[0]*Math.cos(T)-n[1]*Math.sin(T),y=n[0]*Math.sin(T)+n[1]*Math.cos(T);return .8+.34*(-.55*x+.4*y)};
// a pointed arch, w wide, from a to c (levels): points [along, height]
const lancet=(d,w,a,c,L)=>{const r=w*.85/L,s=Math.max(a,c-r),P=[[d-w/2,a],[d-w/2,s]];for(let i=1;i<=5;i++){const t=i/5;P.push([d-w/2+w/2*(1-Math.cos(t*Math.PI/2.6))/(1-Math.cos(Math.PI/2.6)),s+(c-s)*Math.sin(t*Math.PI/2.6)/Math.sin(Math.PI/2.6)])}
  for(let i=4;i>=1;i--){const q=P[1+i];P.push([2*d-q[0],q[1]])}P.push([d+w/2,s],[d+w/2,a]);return P};
function wall(b,E,K,W){const {e,n,A,D,len,floor,minTop,out,lit}=W,L=E.LV,t=[(D[0]-A[0])/len,(D[1]-A[1])/len],k=shade(n,E.th),c=h=>tint(h,k),south=n[1]>.9,half=len/2,
  q=(d,z,o=0)=>[A[0]+t[0]*(half+d)+n[0]*o,A[1]+t[1]*(half+d)+n[1]*o,z*L],
  shape=(P,o,f,st,w)=>K.flat(P.map(([d,z])=>q(d,z,o)),f,st,w),line=(d0,z0,d1,z1,o,h,w)=>K.line(q(d0,z0,o),q(d1,z1,o),h,w),
  // a block of stone standing proud of the wall
  slab=(d0,d1,z0,z1,o,m='ctop')=>{K.face([q(d1,z0),q(d1,z0,o),q(d1,z1,o),q(d1,z1)],m,[t[0],t[1],0],{line:LINE});K.face([q(d0,z0),q(d0,z0,o),q(d0,z1,o),q(d0,z1)],m,[-t[0],-t[1],0],{line:LINE});
    K.face([q(d0,z0,o),q(d1,z0,o),q(d1,z1,o),q(d0,z1,o)],m,n,{line:LINE});K.face([q(d0,z1),q(d1,z1),q(d1,z1,o),q(d0,z1,o)],m,[0,0,1],{line:LINE})},
  band=(z,h=.16,o=.13)=>{slab(-half-.02,half+.02,z,z+h,o);line(-half,z-.05,half,z-.05,.02,'rgba(50,32,14,.3)',.09)},
  glow=(P,o)=>{if(lit)shape(P,o,`rgba(255,190,84,${.55*lit})`)},
  // a tall window: a moulded frame, dark leaded glass, a mullion and a small ring in its head
  win=(d,w,a,z)=>{shape(lancet(d,w+.26,a-.06,z+.16,L),.03,c(PALE),LINE,.03);const G=lancet(d,w,a,z,L);shape(G,.04,c(PANE),LINE,.04);glow(G,.045);
    const s=z-w*.85/L;for(let y=a+.42;y<s-.1;y+=.42)line(d-w/2,y,d+w/2,y,.05,c('#76808c'),.025);line(d,a,d,s+.05,.05,c(PALE),.06);
    if(w>.5){for(const x of [-w/4,w/4]){line(d+x-w/4,s-.08,d+x,s+.16,.05,c(PALE),.045);line(d+x+w/4,s-.08,d+x,s+.16,.05,c(PALE),.045)}shape(Array.from({length:12},(_,i)=>{const a=i*Math.PI/6;return[d+Math.cos(a)*w*.17,s+w*.36/L+Math.sin(a)*w*.17/L]}),.055,c('#5d7892'),c(PALE),.045)}
    slab(d-w/2-.16,d+w/2+.16,a-.17,a-.05,.12)},
  // a bell opening: slats between two shafts
  louvre=(d,w,a,z)=>{shape(lancet(d,w+.24,a-.05,z+.15,L),.03,c(PALE),LINE,.03);shape(lancet(d,w,a,z,L),.04,c('#3c241c'),LINE,.04);for(let y=a+.12;y<z-w*.5/L;y+=.2)line(d-w/2+.05,y,d+w/2-.05,y,.05,c('#9c6248'),.09)},
  free=d=>{const o=out((half+d)/len);return o===null?floor:o},
  // hidden by whatever stands against the wall there
  see=(d,w,a,f)=>{if(a>Math.max(free(d-w/2),free(d+w/2))+.25)f()},
  corbels=z=>{for(let d=-half+.2;d<half-.1;d+=.36)slab(d,d+.17,z-.22,z,.13)};
  if(b.gothic==='tower'){const h=minTop;band(floor+.05,.3,.1);
    for(const z of [floor+3,floor+5.6])see(0,len*.6,z,()=>band(z));
    for(const s of [-1,1]){const d=s*(half-.3);slab(d-.3,d+.3,floor,floor+5.6,.24);slab(d-.24,d+.24,floor+5.6,h-.5,.15);slab(d-.36,d+.36,floor+2.95,floor+3.16,.3)}
    for(const d of [-.62,.62])see(d,.8,floor+6.1,()=>louvre(d,.8,floor+6.1,h-.85));
    if(!(south&&b.drape))for(const d of [-.75,.75])for(const z of [.75,3.55])see(d,.62,floor+z,()=>win(d,.62,floor+z,floor+z+1.75));
    else for(const d of [-1.42,1.42])for(const z of [1.1,3.8])win(d,.36,floor+z,floor+z+1.2);
    corbels(h-.28);slab(-half-.05,half+.05,h-.28,h+.02,.26);
    if(south&&b.drape){const z=floor+5.45,e=z-b.drape,w=.62; // a long cloth, gold-edged, from a rod
      shape([[-w,z],[w,z],[w,e],[0,e+.45],[-w,e]],.27,c('#d9a03a'),LINE,.03);shape([[-w+.13,z],[w-.13,z],[w-.13,e+.26],[0,e+.62],[-w+.13,e+.26]],.28,c('#2e3b57'));
      for(const d of [-.24,.1,.32])line(d,z-.1,d,e+.75,.285,'rgba(10,16,32,.32)',.07);line(-.08,z-.1,-.08,e+.8,.285,'rgba(150,170,205,.2)',.06);
      line(-w-.18,z+.02,w+.18,z+.02,.3,'#3a2a14',.11);for(const d of [-w-.2,w+.2])K.dot(q(d,z+.02,.3),.1,'#e2b24c')}return}
  if(b.gothic==='turret'){band(floor+.05,.26,.1);for(const s of [-1,1]){const d=s*(half-.13);slab(d-.13,d+.13,floor,minTop-.2,.12)}
    for(let z=floor+2.5;z<minTop-1;z+=2)see(0,len*.6,z,()=>band(z,.13,.15));for(let z=floor+.75;z+1.3<minTop-.2;z+=2)see(0,.44,z,()=>win(0,.44,z,z+1.3));slab(-half-.03,half+.03,minTop-.2,minTop+.02,.2);return}
  if(b.gothic==='pier'||b.gothic==='post'){const pier=b.gothic==='pier',f=pier?1:floor,h=minTop,x=.17; // f: the deck of the bridge; below it the pier goes down into the river
    if(pier&&floor<f){slab(-half-.02,half+.02,floor,floor+.45,.16);see(0,len*.6,f-.2,()=>band(f-.12,.2,.17))}else band(floor+.04,.24,.12);
    for(const s of [-1,1]){const d=s*(half-x);slab(d-x,d+x,Math.max(floor,pier?f+.1:floor),h-.3,.1);if(pier)slab(d-x-.04,d+x+.04,f+1.5,f+1.64,.15)}
    if(!pier){const r=h-floor;if(r>.9)shape(lancet(0,len-1,floor+.42,h-.42,L),.02,c('#b9a272'),c(PALE),.07)}
    else if(south){const z=h-.55,w=.3,e=z-1.5;shape([[-w,z],[w,z],[w,e],[0,e+.26],[-w,e]],.13,c('#d9a03a'),LINE,.03);shape([[-w+.08,z],[w-.08,z],[w-.08,e+.17],[0,e+.38],[-w+.08,e+.17]],.14,c('#2e3b57'));line(-.08,z-.06,-.08,e+.45,.145,'rgba(150,170,205,.22)',.05);line(.1,z-.06,.1,e+.42,.145,'rgba(10,16,32,.35)',.05);line(-w-.1,z+.02,w+.1,z+.02,.16,'#3a2a14',.08)}
    else see(0,.4,f+.75,()=>win(0,.4,f+.75,h-.6));
    corbels(h-.2);slab(-half-.04,half+.04,h-.2,h+.02,.2);return}
  const front=b.gothic==='front'&&south,bays=Math.max(1,Math.round(len/1.75)),w=len/bays;
  if(front){const f=floor,R=[],g=(P,o,h)=>shape(P,o,c(h),LINE,.04);band(f+.05,.26,.1);
    for(const s of [-1,1]){win(s*2.02,.52,f+.75,f+2.75);slab(s*2.45-.13,s*2.45+.13,f,minTop,.16)}
    band(f+3.55,.15,.12);for(const d of [-2.02,2.02])win(d,.4,f+4.05,f+5.2);
    // the great round window
    const z=minTop-1.12,ring=(r,o,h,st=LINE,lw=.04)=>shape(Array.from({length:32},(_,i)=>[Math.cos(i*Math.PI/16)*r,z+Math.sin(i*Math.PI/16)*r/L]),o,c(h),st,lw),at=(a,r)=>[Math.cos(a)*r,z+Math.sin(a)*r/L];
    ring(1.36,.05,PALE);ring(1.22,.06,'#b79f6c');ring(1.12,.07,PANE);if(lit)shape(Array.from({length:32},(_,i)=>at(i*Math.PI/16,1.1)),.075,`rgba(255,190,84,${.5*lit})`);
    const col=['#8f5f86','#5f86b4','#c98e4a','#5f9c84'],blob=(a,r,s,h)=>{const m=at(a,r);shape(Array.from({length:10},(_,j)=>[m[0]+Math.cos(j*Math.PI/5)*s,m[1]+Math.sin(j*Math.PI/5)*s/L]),.08,c(h),c(PALE),.05)};
    for(let i=0;i<12;i++){const a=i*Math.PI/6;blob(a,.87,.19,col[i%4]);const p=at(a+Math.PI/12,.3),r=at(a+Math.PI/12,1.12);line(p[0],p[1],r[0],r[1],.085,c(PALE),.05)}for(let i=0;i<6;i++)blob(i*Math.PI/3,.47,.17,col[(i+1)%4]);ring(.24,.09,'#dca640',c(PALE),.05);
    // the porch
    const pw=1.6,pz=f+2.5,O=.42;for(const s of [1,-1])K.face(s>0?[q(pw,f),q(pw,f,O),q(pw,pz,O),q(pw,pz)]:[q(-pw,f),q(-pw,f,O),q(-pw,pz,O),q(-pw,pz)],'cream',[t[0]*s,t[1]*s,0],{line:LINE});
    const pk=pz+1.02,dz=1.02*L,dl=Math.hypot(pw,dz);for(const s of [1,-1])K.face([q(s*(pw+.14),pz-.1),q(s*(pw+.14),pz-.1,O+.1),q(0,pk,O+.1),q(0,pk)],'rdeep',[t[0]*s*dz/dl,t[1]*s*dz/dl,pw/dl],{line:LINE});
    K.face([q(-pw,f,O),q(pw,f,O),q(pw,pz,O),q(0,pk-.06,O),q(-pw,pz,O)],'cream',n,{line:LINE});
    const o=O+.01;for(const [m,h,x] of [[2.62,2.82,PALE],[2.4,2.68,'#b9a272'],[2.22,2.56,PALE]])g(lancet(0,m,f,f+h,L),o+(2.7-m)*.02,x);g(lancet(0,2,f,f+2.42,L),o+.02,'#5b3c26');
    const top=d=>f+2.42-Math.abs(d)*.98;for(const d of [-.8,-.6,-.4,-.2,.2,.4,.6,.8])line(d,f+.04,d,top(d)-.1,o+.03,c('#3c2616'),.035);for(const y of [.4,1.25])for(const s of [-1,1]){line(s*.08,f+y,s*.94,f+y,o+.035,c('#2c2a30'),.07)}
    line(0,f,0,f+2.36,o+.04,c(PALE),.08);for(const s of [-1,1])K.dot(q(s*.17,f+.9,o+.05),.07,'#e2b24c');
    for(const [h,x] of [['rgba(60,42,20,.8)',.2],[c('#f4e6c0'),.14]])for(const s of [-1,1])line(s*(pw+.14),pz-.08,0,pk,O+.12,h,x);shape([[0,pk-.55],[.12,pk-.42],[0,pk-.29],[-.12,pk-.42]],o+.02,c('#dca640'),LINE,.03);
    line(0,pk,0,pk+.35,O+.1,c(PALE),.09);K.dot(q(0,pk+.38,O+.1),.1,'#e2b24c');return}
  // the wings and the sides of the nave: a buttress between the bays, a tall window in each
  band(floor+.05,.26,.1);const eave=Math.min(minTop,floor+7);
  for(let i=0;i<bays;i++){const d=-half+w*(i+.5),g=Math.max(free(d-.3),free(d+.3),floor),room=minTop-g;if(room<1.5)continue;
    if(room>4.6){const m=g+room*.5;win(d,Math.min(.72,w*.45),g+.8,m-.35);win(d,Math.min(.72,w*.45),m+.35,minTop-.6)}else win(d,Math.min(.78,w*.48),g+Math.min(.75,room*.25),minTop-.55)}
  for(let i=0;i<=bays;i++){const x=.15,d=Math.max(-half+x,Math.min(half-x,-half+w*i)),g=Math.max(free(Math.max(-half+.1,d-.2)),free(Math.min(half-.1,d+.2)),floor),h=minTop-g;if(h<1.7)continue;slab(d-x,d+x,g,g+h*.5,.26);slab(d-x*.8,d+x*.8,g+h*.5,minTop-.3,.14)}
  if(minTop-Math.max(floor,free(0))>1){corbels(minTop-.1);slab(-half,half,minTop-.12,minTop,.2)}}
// what stands on the roof's edge: pinnacles round a tower's spire, tracery and coping on the gable of the nave
const pinnacle=(K,u,v,z,L,s=1)=>{K.box(u,v,z*L-.1,z*L+.55*s,.17*s,.17*s,0,'ctop',{line:LINE});K.spike(u,v,z*L+.55*s,.23*s,.8*s,'ctop',4,[0,0],()=>.125,{line:LINE});K.dot([u,v,z*L+1.4*s],.06*s,'#e2b24c')};
// a stone cap and ball on a gatepost
const cap=(K,b,L)=>{const m=b.poly.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]),at=(k,z)=>b.poly.map(p=>[m[0]+(p[0]-m[0])*k,m[1]+(p[1]-m[1])*k,z]),z=b.hi*L,join=(A,B)=>A.map((p,i)=>[p,A[(i+1)%4],B[(i+1)%4],B[i]]),T=[m[0],m[1],z+.72];
  const A=at(.86,z),B=at(.86,z+.16),C=at(.3,z+.5),D=at(.3,z+.62);K.solid([...join(A,B),...join(B,C),...join(C,D),D],'ctop',{line:LINE});K.dot([m[0],m[1],z+.84],.25,'#8a734a');K.dot([m[0],m[1],z+.85],.21,'#ead9ae');K.dot([m[0]-.05,m[1],z+.92],.09,'#fbf1d2')};
function corners(b){const m=b.poly.reduce((a,p)=>[a[0]+p[0]/4,a[1]+p[1]/4],[0,0]);return b.poly.map(p=>[p[0]+(m[0]-p[0])*.08,p[1]+(m[1]-p[1])*.08])}
function gable(b,E,K,l,r,up){const L=E.LV,k=shade([0,1],E.th),c=h=>tint(h,k),w=(r[0]-l[0])/2,mu=(l[0]+r[0])/2,z0=b.hi,q=(d,z,o=.05)=>[mu+d,l[1]+o,z*L],H=d=>up*(1-Math.abs(d)/w);
  for(const d of [-1.4,-.94,-.47,0,.47,.94,1.4]){const a=z0+.42,z=z0+H(d)-.55;if(z-a<.3)continue;const P=lancet(d,.32,a,z,L);K.flat(P.map(([x,y])=>q(x,y)),c('#a8925f'),c('#efe0b6'),.06)}
  K.line(q(-w+.1,z0+.2,.07),q(w-.1,z0+.2,.07),c(PALE),.13);
  for(const s of [-1,1]){K.limb(q(s*(w+.12),z0-.12,.1),q(0,z0+up+.06,.1),.16,.16,'ctop');for(let i=1;i<6;i++){const t=i/6,p=q(s*(w+.12)*(1-t),z0-.02+(up+.08)*t,.12);K.dot([p[0]+s*.05,p[1],p[2]+.12],.1,c(PALE))}}}
window.PALACE={wall,cap,pinnacle,corners,gable};
})();
