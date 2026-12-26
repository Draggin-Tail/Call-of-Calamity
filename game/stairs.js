// Stairs (user, 2026-12-24): every flight on every map is a solid block of real steps, treads and risers, laid along the board. Pictures only: the rules
// still walk the slope tiles (`stairs` + `slopes`, or `flights` on the castle maps). STAIRS.of() turns a map's stair tiles into blocks that CITY orders,
// draws and puts units on as it does a roof. A block is a parallelogram: P0 at the foot, A up the climb, B across it, rising from L to H in n treads.
(function(){
const P=window.PROPART,S3=Math.sqrt(3),key=(x,y)=>x+','+y,wood=new Set(['counting','library','parlor','greenroom','camp']);
P.mat('tread',['stone','#aba28c','rgba(150,134,106,.40)',1.6]);P.mat('riser',['ashlar','#7d7566','rgba(60,48,34,.22)',1.6]);P.mat('ptread',['stone','#e6d6ab','rgba(240,218,160,.62)',1.6]);P.mat('priser',['ashlar','#b49c6a','rgba(196,164,96,.45)',1.6]);
P.mat('dtread',['stone','#6e6a78','rgba(34,28,46,.62)',1.6]);P.mat('driser',['stone_dark','#3c3a46','rgba(16,12,24,.35)',1.6]);P.mat('wtread',['planks','#9a6a3a','rgba(196,132,66,.22)',1.4]);P.mat('wriser',['planks','#5a3a1e','rgba(50,24,8,.38)',1.4]);P.mat('stread',['snow','#e8eef4',null,1.6]);
const LOOKS={stone:['tread','riser','#ddd0ae'],palace:['ptread','priser','#fff3cf'],dark:['dtread','driser','#9a93ac'],wood:['wtread','wriser','#e2b678'],snow:['stread','riser','#ffffff']};
const look=()=>FLIGHTS.length||LOFM.courts?'palace':wood.has(THEME)?'wood':['volcanic','obsidian','cave','crypt','undercroft'].includes(THEME)?'dark':THEME==='snow'?'snow':'stone';
const U=(x,y)=>(x+.5*(y&1))*S3,in2=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&!VOID.has(key(x,y)),at=(u,v)=>{let best=null,d=1.1;const y0=Math.round(v/1.5);for(let y=y0-1;y<=y0+1;y++)for(let x=Math.round(u/S3)-1;x<=Math.round(u/S3)+1;x++){const q=Math.hypot(U(x,y)-u,y*1.5-v);if(q<d&&in2(x,y)){d=q;best=[x,y]}}return best};
const flat=z=>Array.isArray(z)?z[0]:z,common=(L,none)=>{L=L.map(flat);if(!L.length)return none;const c=new Map();for(const v of L)c.set(v,(c.get(v)||0)+1);return[...c].sort((a,b)=>b[1]-a[1])[0][0]};
// a block from its frame; tiles in climbing order do not matter
function make(P0,A,B,L,H,n,tiles,more){
  const pt=(s,t)=>[P0[0]+A[0]*s+B[0]*t,P0[1]+A[1]*s+B[1]*t],D=A[0]*B[1]-A[1]*B[0],inv=(u,v)=>{const x=u-P0[0],y=v-P0[1];return[(x*B[1]-y*B[0])/D,(A[0]*y-A[1]*x)/D]};
  let poly=[pt(0,0),pt(1,0),pt(1,1),pt(0,1)];const area=poly.reduce((a,p,i)=>{const q=poly[(i+1)%4];return a+p[0]*q[1]-q[0]*p[1]},0);if(area<0)poly=poly.reverse();
  return Object.assign({stair:1,kind:'stair',poly,pt,inv,A,B,L,H,n,tiles,lo:L,hi:H,z:(v,u)=>L+(H-L)*Math.max(0,Math.min(1,inv(u,v)[0]))},more)}
let KEY=null,KH=null,OUT=null;
function of(){if(KEY===LOFM&&KH===HT&&OUT)return OUT;KEY=LOFM;KH=HT;const S=STAIR,out=[],done=new Set(),city=!!LOFM.city&&!LOFM.upright,inFlight=new Set();
  for(const f of FLIGHTS)f.tiles.forEach(c=>inFlight.add(c+'')); // a castle's flights are drawn hex by hex (tile)
  const T=[...S].filter(([k])=>!inFlight.has(k)).map(([k,w])=>{const [x,y]=k.split(',').map(Number);return{x,y,k,w,h:HT[y][x],u:U(x,y),v:y*1.5,way:Math.abs(w[1])>.5?(w[1]<0?'n':'s'):w[0]>0?'e':'w'}}),by=new Map(T.map(t=>[t.k,t]));
  const seg=[]; // runs of stair tiles side by side in a row (climbing across the rows), or end to end (climbing along the row)
  for(const t of T.sort((a,b)=>a.y-b.y||a.x-b.x)){if(done.has(t.k))continue;const r=[t];done.add(t.k);const ns=t.way==='n'||t.way==='s',up=(a,b)=>ns?Math.abs(b-a)<.01:(e=>e>.2&&e<=1)(t.way==='e'?b-a:a-b);let c=t;for(;;){const q=by.get(key(c.x+1,c.y));if(!q||q.way!==t.way||!up(c.h,q.h)||done.has(q.k))break;r.push(q);done.add(q.k);c=q}seg.push({r,ns,way:t.way,y:t.y})}
  const used=new Set();
  for(const s0 of seg){if(used.has(s0))continue;used.add(s0);const G=[s0];let c=s0,dz=0;for(;;){const q=seg.find(q=>!used.has(q)&&q.y===c.y+1&&q.way===c.way&&q.r.length===c.r.length&&Math.abs(q.r[0].u-c.r[0].u)<1&&(e=>c.ns?(c.way==='n'?-e:e)>.2&&Math.abs(e)<=1&&(!dz||e===dz):!e)(q.r[0].h-c.r[0].h));if(!q)break;dz=q.r[0].h-c.r[0].h;used.add(q);G.push(q);c=q}
    const n=G.length,w=G[0].r.length,first=G[0],last=G[n-1];let k=S3/3;if(!city){const g=n>2?(last.r[0].u-first.r[0].u)/((n-1)*1.5):0;k=Math.abs(g)<.3?0:-g>0?S3/3:-S3/3} // how the sides lean: with the board, or straight up an upright one
    const v0=first.y*1.5-.75,v1=last.y*1.5+.75,rm=LOFM.upright&&first.ns,l0=G.reduce((a,g)=>a+g.r[0].u-S3/2+k*(g.y*1.5-v1),0)/n,left=rm&&first.r[0].x===0?-S3/4:l0,wd=(rm&&first.r[w-1].x===W-1?(W-.25)*S3:l0+w*S3)-left,lean=k*(v1-v0),tiles=G.flatMap(g=>g.r.map(t=>[t.x,t.y])); // left: where the left side meets the front edge
    const ends=(T,du,dv)=>T.map(t=>{const q=at(t.u+du,t.v+dv);return q&&[t.h,HT[q[1]][q[0]]+lip(...q),by.has(key(...q))]}).filter(q=>q&&Math.abs(q[1]-q[0])<=1.3).map(([h,z,st])=>st?[(h+z)/2]:z);
    let P0,A,Bv,foot,head,step,joins;if(first.ns){const n0=first.way==='n',lo=n0?last:first,hi=n0?first:last,dv=n0?-1.5:1.5,du=-k*dv;foot=ends(lo.r,-du,-dv);head=ends(hi.r,du,dv);if(!k){foot=foot.concat(ends(lo.r,-.86,-dv));head=head.concat(ends(hi.r,.86,dv))}
        P0=n0?[left,v1]:[left+lean,v0];A=n0?[lean,v0-v1]:[-lean,v1-v0];Bv=[wd,0];step=n;joins=!head.length||head.some(Array.isArray);foot=common(foot.filter(z=>flat(z)<lo.r[0].h),lo.r[0].h-.5);head=common(head.filter(z=>flat(z)>=hi.r[0].h),hi.r[0].h+.17)}
      else{const e=first.way==='e',lo=G.map(g=>g.r[e?0:w-1]),hi=G.map(g=>g.r[e?w-1:0]),d=e?S3:-S3;joins=!ends(hi,d,0).length||ends(hi,d,0).some(Array.isArray);foot=common(ends(lo,-d,0).filter(z=>flat(z)<lo[0].h),lo[0].h-.5);head=common(ends(hi,d,0).filter(z=>flat(z)>=hi[0].h),hi[0].h+.17);P0=e?[left,v1]:[left+wd,v1];A=[e?wd:-wd,0];Bv=[lean,v0-v1];step=w}
    out.push(make(P0,A,Bv,foot,head,step*3,tiles,{joins}))}
  out.forEach((b,i)=>{b.i='s'+i;const R=b.tiles.filter(t=>RUG.has(t+''));if(R.length){const t=R.map(([x,y])=>b.inv(U(x,y),y*1.5)[1]),e=.8/Math.hypot(...b.B);b.run=[Math.min(...t)-e,Math.max(...t)+e]}
    const rn=b.way!=='e'&&(LOFM.rugs||[]).find(r=>r.runner);if(rn){const v=b.pt(.5,0)[1],m=Math.hypot(...b.B),t=b.inv(ROOMS.midAt(rn,v),v)[1];if(Math.abs(b.B[1])<.01&&v>rn.v0&&v<rn.v1&&t>0&&t<1)b.run=[t-rn.w/2/m,t+rn.w/2/m]}});
  return OUT=out}
const low=(u,v)=>{const q=at(u,v);return q?HT[q[1]][q[0]]:null};
function paint(b,E,K){const L=E.LV,[top,face,edge]=LOOKS[look()],n=b.n,len=Math.hypot(...b.A),p=(s,t,z)=>[...b.pt(s,t),z*L],zs=i=>b.L+(i+1)*(b.H-b.L)/(n+1),un=v=>{const m=Math.hypot(...v);return[v[0]/m,v[1]/m]};
  const around=[];for(let i=0;i<=8;i++)for(const t of [-.7/Math.hypot(...b.B),1+.7/Math.hypot(...b.B)]){const q=low(...b.pt(i/8,t));if(q!==null)around.push(q)}const base=E.top?b.L:Math.max(0,Math.min(b.L,...(around.length?around:[b.L]))),a=un(b.A),NA=K.facing([b.B[1],-b.B[0],0]); // NA: turned below so that the riser's outward side is known
  const out=s=>{const m=[b.B[1],-b.B[0]],d=m[0]*b.A[0]+m[1]*b.A[1];return un(d*s>0?m:[-m[0],-m[1]])},down=[...out(-1),0],back=[...out(1),0],side=s=>{const m=[b.A[1],-b.A[0]],d=m[0]*b.B[0]+m[1]*b.B[1];return[...un(d*s>0?m:[-m[0],-m[1]]),0]},near=K.facing(down)>.02,order=[...Array(n).keys()];if(near)order.reverse(); // far steps first
  const thin=E.R*.02,sides=E.top?[]:[[0,side(-1)],[1,side(1)]].filter(q=>K.facing(q[1])>.02);
  // the sill: a course of stone where the flight meets the floor above
  const sill=.27/len,lie=()=>{K.face([p(1,0,b.H),p(1+sill,0,b.H),p(1+sill,1,b.H),p(1,1,b.H)],top,[0,0,1],{line:0})};
  if(near){if(!b.joins){lie();if(!E.top&&b.H-zs(n-1)>.02)K.face([p(1,0,zs(n-1)),p(1,1,zs(n-1)),p(1,1,b.H),p(1,0,b.H)],face,down,{line:0});K.line(p(1,0,b.H),p(1,1,b.H),edge,.045)}}
  const run=(i,s0,s1,z,z0)=>{if(!b.run)return;const [t0,t1]=[Math.max(.02,b.run[0]),Math.min(.98,b.run[1])],g=RUGC[1];if(near){K.flat([p(s0,t0,z),p(s0,t1,z),p(s0,t1,z0),p(s0,t0,z0)],RUGC[0]);K.flat([p(s0,t0,z),p(s0,t1,z),p(s0,t1,z0),p(s0,t0,z0)],'rgba(20,4,10,.35)')}K.flat([p(s0,t0,z),p(s1,t0,z),p(s1,t1,z),p(s0,t1,z)],RUGC[0]);for(const t of [t0,t1]){K.line(p(s0,t,z),p(s1,t,z),g,.06);if(near)K.line(p(s0,t,z),p(s0,t,z0),g,.05)}};
  for(const i of order){const s0=i/n,s1=(i+1)/n,z=zs(i),z0=i?zs(i-1):b.L;
    if(!near&&!E.top&&K.facing(back)>.02&&i===n-1)K.face([p(1,0,base),p(1,1,base),p(1,1,z),p(1,0,z)],face,back,{line:0});
    if(near&&!E.top){K.face([p(s0,0,z0),p(s0,1,z0),p(s0,1,z),p(s0,0,z)],face,down,{line:0});K.flat([p(s0,0,z0),p(s0,1,z0),p(s0,1,z0+(z-z0)*.4),p(s0,0,z0+(z-z0)*.4)],'rgba(10,6,8,.26)')}
    for(const [t,N] of sides){const m=b.pt((s0+s1)/2,t),rim=LOFM.courts&&low(m[0]+N[0]*.6,m[1]+N[1]*.6)===null,z0=rim?Math.max(base,b.L):base,Q=[p(s0,t,z0),p(s1,t,z0),p(s1,t,z),p(s0,t,z)];K.face(Q,LOFM.courts?'ashlar':face,N,{line:0});if(LOFM.courts)K.flat(Q,'rgba(196,164,96,.16)')} // at the rim of a court's board it stands on the ground there: below that is the cliff
    K.face([p(s0,0,z),p(s1,0,z),p(s1,1,z),p(s0,1,z)],top,[0,0,1],{line:0});
    if(i<n-1&&!E.top){const w=.16;K.flat([p(s1,0,z),p(s1,1,z),p(s1-w/n,1,z),p(s1-w/n,0,z)],'rgba(16,10,12,.22)')} // the shade the next step throws
    run(i,s0,s1,z,z0);
    for(const [t] of sides){K.line(p(s0,t,z0),p(s0,t,z),'rgba(24,16,12,.7)',.03);K.line(p(s0,t,z),p(s1,t,z),edge,.045)}
    K.line(p(s0,0,z),p(s0,1,z),'rgba(24,16,12,.75)',.075);K.line(p(s0,0,z),p(s0,1,z),edge,.045)}
  if(!near&&!b.joins)lie();
  if(b.posts||RAILS){ // a castle's flights keep a balustrade down each open side
    const R=[[.03,side(-1)],[.97,side(1)]].sort((x,y)=>K.facing(x[1])-K.facing(y[1])),m=Math.max(2,Math.round(len/1.1));for(const [t] of R){for(let j=0;j<=m;j++){const [u,v]=b.pt(j/m,t),z=(b.L+(b.H-b.L)*j/m)*L,big=j===0||j===m;K.box(u,v,z,z+(big?.72:.5),big?.13:.06,big?.13:.06,Math.atan2(a[1],a[0]),'ptread',{line:'rgba(90,70,36,.7)'});if(big)K.dot([u,v,z+.8],.12,'#f6eed2')}
      const e=z=>p(0,t,0).map((q,i)=>i===2?b.L*L+z:q),f=z=>p(1,t,0).map((q,i)=>i===2?b.H*L+z:q);K.line(e(.52),f(.52),'#6f5c3a',.17);K.line(e(.55),f(.55),'#f6eed2',.11)}}
}
// ---- a castle's flight, cut to its own hexes, so that it fits the ground on every side: each hex is painted in its turn, like any other
let FK=null,FIT=new Map();
function fit(k){if(FK!==LOFM){FK=LOFM;FIT=new Map();for(const f of FLIGHTS){const ends=z=>{const c=[];for(const [x,y] of f.tiles)for(const [a,b] of NB6(x,y))if(in2(a,b)&&!FLIGHT.has(key(a,b))&&HT[b][a]===z)c.push(z+lip(a,b));return c.length?common(c,z):z},[L,H]=[ends(f.from[2]),ends(f.to[2])],n=Math.max(3,Math.round((f.s1-f.s0)/.42)),q={...f,L,H,n,s:(u,v)=>u*f.a[0]+v*f.a[1],z:(u,v)=>L+(H-L)*Math.max(0,Math.min(1,(u*f.a[0]+v*f.a[1]-f.s0)/(f.s1-f.s0)))};for(const t of f.tiles)FIT.set(t+'',q)}}return FIT.get(k)||null}
function tile(k,u,v,E){const f=fit(k),K=P.pen({...E,wx:0,wy:0,d:0,s:1,oy:0,gx:0,gy:0}),L=E.LV,T=[0,1,2,3,4,5].map(i=>{const q=(-90+60*i)*Math.PI/180;return[u+Math.cos(q),v+Math.sin(q)]}),st=(f.s1-f.s0)/f.n,[top,face,edge]=LOOKS.palace,down=[-f.a[0],-f.a[1],0],near=K.facing(down)>.02;
  const cut=(Q,s,up)=>{const o=[];Q.forEach((p,i)=>{const q=Q[(i+1)%Q.length],x=(f.s(...p)-s)*up,y=(f.s(...q)-s)*up;if(x>=-1e-9)o.push(p);if(x>1e-9&&y<-1e-9||x<-1e-9&&y>1e-9){const t=x/(x-y);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}});return o};
  const bands=[];for(let i=-1;i<=f.n;i++){let Q=T;if(i>=0)Q=cut(Q,f.s0+i*st,1);if(i<f.n&&Q.length)Q=cut(Q,f.s0+(i+1)*st,-1);if(Q.length<3)continue;const ar=Q.reduce((a,p,j)=>{const q=Q[(j+1)%Q.length];return a+p[0]*q[1]-q[0]*p[1]},0);if(Math.abs(ar)<.004)continue;bands.push({i,Q,z:f.L+(f.H-f.L)*(i+1)/(f.n+1)})}
  if(near)bands.reverse(); // the far steps first
  for(const {i,Q,z} of bands){const z0=f.L+(f.H-f.L)*i/(f.n+1),on=(p,s)=>Math.abs(f.s(...p)-s)<1e-6;
    if(!E.top)Q.forEach((p,j)=>{const q=Q[(j+1)%Q.length],N=[q[1]-p[1],p[0]-q[0],0],m=Math.hypot(N[0],N[1]);if(m<.01||K.facing([N[0]/m,N[1]/m,0])<.02)return;const s=f.s0+i*st;
      if(on(p,s)&&on(q,s)){if(i<0)return;K.face([[...p,z0*L],[...q,z0*L],[...q,z*L],[...p,z*L]],face,down,{line:0});K.flat([[...p,z0*L],[...q,z0*L],[...q,(z0+(z-z0)*.4)*L],[...p,(z0+(z-z0)*.4)*L]],'rgba(10,6,8,.22)');return}
      if(on(p,s+st)&&on(q,s+st)&&i<f.n)return; // the next step stands there
      K.face([[...p,0],[...q,0],[...q,z*L],[...p,z*L]],'ashlar',[N[0]/m,N[1]/m,0],{line:0});K.flat([[...p,0],[...q,0],[...q,z*L],[...p,z*L]],'rgba(196,164,96,.16)');if(low((p[0]+q[0])/2+N[0]/m*.6,(p[1]+q[1])/2+N[1]/m*.6)===null)K.flat([[...p,0],[...q,0],[...q,z*L],[...p,z*L]],'rgba(44,30,14,.46)'); // at the rim of the board: as dark as the cliff beside it
      K.line([...p,z*L],[...q,z*L],edge,.045)});
    K.face(Q.map(p=>[...p,z*L]),top,[0,0,1],{line:0});
    if(i>=0)Q.forEach((p,j)=>{const q=Q[(j+1)%Q.length],s=f.s0+i*st;if(!on(p,s)||!on(q,s))return;K.line([...p,z*L],[...q,z*L],'rgba(70,50,24,.6)',.075);K.line([...p,z*L],[...q,z*L],edge,.045)})}}
window.STAIRS={fit,tile,of,paint,under:b=>b.L};
})();
