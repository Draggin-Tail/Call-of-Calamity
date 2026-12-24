// Reads tools/class_sim.js runs: each class's win rate against its own tier, and the tier gaps, for one unit swapped in otherwise equal mixed teams (logistic fit).
// Run: node tools/class_fit.js <tag> [later tag ...]
const D=require('../tests/real_ld.js')().GAME_DATA.classes;
const ids=Object.keys(D).filter(c=>D[c].selectable!==false&&!D[c].comrade),K=ids.length;
const fit=tag=>{const M=[];for(const s of [1,2])for(const r of require(`/tmp/class_sim/${tag}_${s}.json`))M.push(...r.ML);const X=M.map(([y,p,e])=>{const x=Array(K+1).fill(0);for(const c of p)x[ids.indexOf(c)]++;for(const c of e)x[ids.indexOf(c)]--;x[K]=1;return[y,x]});
let b=Array(K+1).fill(0),H;for(let it=0;it<12;it++){const g=b.map((v,i)=>i<K?-v*0.5:0);H=b.map((_,i)=>b.map((_,j)=>i===j&&i<K?0.5:0));for(const [y,x] of X){const p=1/(1+Math.exp(-x.reduce((a,v,i)=>a+v*b[i],0))),w=p*(1-p);const nz=x.map((v,i)=>v?i:-1).filter(i=>i>=0);for(const i of nz){g[i]+=(y-p)*x[i];for(const j of nz)H[i][j]+=w*x[i]*x[j]}}
const A=H.map((r,i)=>[...r,g[i],...r.map((_,j)=>+(i===j))]),n=K+1;for(let i=0;i<n;i++){let q=i;for(let r=i;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[q][i]))q=r;[A[i],A[q]]=[A[q],A[i]];const d=A[i][i];A[i]=A[i].map(v=>v/d);for(let r=0;r<n;r++)if(r!==i){const f=A[r][i];if(f)for(let c=i;c<2*n+1;c++)A[r][c]-=f*A[i][c]}}
b=b.map((v,i)=>v+A[i][n]);H.inv=A.map(r=>r.slice(n+1))}
const S=v=>100/(1+Math.exp(-v)),T=t=>ids.filter(c=>D[c].tier===t),m=t=>T(t).reduce((a,c)=>a+b[ids.indexOf(c)],0)/T(t).length;
const cse=v=>{let q=0;for(let i=0;i<=K;i++)if(v[i])for(let j=0;j<=K;j++)if(v[j])q+=v[i]*v[j]*H.inv[i][j];return Math.sqrt(q)};
const vec=(t,s)=>{const v=Array(K+1).fill(0);for(const c of T(t))v[ids.indexOf(c)]+=s/T(t).length;return v},add=(a,b)=>a.map((x,i)=>x+b[i]);
const o={n:M.length,side:M.reduce((a,x)=>a+x[0],0)/M.length*100,gap:{},c:{}};for(const [x,y] of [[1,2],[2,3],[1,3]]){const e=49*cse(add(vec(x,1),vec(y,-1)));o.gap[x+'v'+y]=[S(m(x)-m(y)),e]}
for(const c of ids){const v=vec(D[c].tier,-1);v[ids.indexOf(c)]+=1;o.c[c]=[S(b[ids.indexOf(c)]-m(D[c].tier)),49*cse(v)]}return o};
const R=process.argv.slice(2).map(fit);R.forEach((r,i)=>console.log(process.argv[2+i],'n',r.n,'side P',r.side.toFixed(0),Object.entries(r.gap).map(([k,v])=>k+' '+v[0].toFixed(0)+'±'+v[1].toFixed(0)).join('  ')));
for(const t of [1,2,3]){console.log('== tier',t);const L=R[R.length-1].c;for(const c of ids.filter(c=>D[c].tier===t).sort((a,b)=>L[b][0]-L[a][0]))console.log(D[c].name,R.map(r=>r.c[c][0].toFixed(0)).join(' -> '),'±'+L[c][1].toFixed(0))}
