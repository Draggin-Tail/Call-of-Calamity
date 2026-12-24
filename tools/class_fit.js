// Reads tools/class_sim.js runs: each class's win rate against its own tier, the tier gaps, and (runs with 'sec' or 'pas') what each secondary and passive is worth.
// One unit swapped in otherwise equal mixed teams (logistic fit). Several tags are shown side by side, then pooled.
// Run: node tools/class_fit.js <tag> [more tags]
const W=require('../tests/real_ld.js')().GAME_DATA,D=W.classes;const ids=Object.keys(D).filter(c=>D[c].selectable!==false&&!D[c].comrade);
const load=t=>[1,2].flatMap(s=>require(`/tmp/class_sim/${t}_${s}.json`));
function fit(M,rid){const F={},k=[];const ix=n=>F[n]===undefined?(F[n]=k.push(n)-1):F[n];ix('side');
 const X=M.map(([y,p,e])=>{const m=new Map([[0,1]]);const add=(L,s)=>{for(const u of L){const a=typeof u==='string'?[u]:u;const put=n=>{const i=ix(n);m.set(i,(m.get(i)||0)+s)};put('P:'+a[0]);if(a[1])put('S:'+a[1]);for(const q of a.slice(2))put('Q:'+q)}};add(p,1);add(e,-1);return[y,[...m]]});
 const n=k.length,R=k.map(q=>q==='side'?0.001:q[0]==='Q'?rid.Q:q[0]==='S'?rid.S:0.5);let b=new Float64Array(n),inv;
 for(let it=0;it<9;it++){const H=Array.from({length:n},(_,i)=>{const r=new Float64Array(2*n);r[i]=R[i];r[n+i]=1;return r}),g=Array.from(b,(v,i)=>-v*R[i]);
  for(const [y,x] of X){let z=0;for(const [i,v] of x)z+=v*b[i];const p=1/(1+Math.exp(-z)),w=p*(1-p);for(const [i,v] of x){g[i]+=(y-p)*v;for(const [j,q] of x)H[i][j]+=w*v*q}}
  for(let i=0;i<n;i++){const d=H[i][i];for(let c=0;c<2*n;c++)H[i][c]/=d;for(let r=0;r<n;r++)if(r!==i){const f=H[r][i];if(f)for(let c=i;c<2*n;c++)H[r][c]-=f*H[i][c]}}
  inv=H.map(r=>r.slice(n));b=b.map((v,i)=>v+inv[i].reduce((a,q,j)=>a+q*g[j],0))}
 const S=v=>100/(1+Math.exp(-v)),rel=(name,peers)=>{const i=F[name];if(i===undefined)return[NaN,0];const P=peers.map(q=>F[q]).filter(q=>q!==undefined);const m=P.reduce((a,q)=>a+b[q],0)/P.length;const v=new Float64Array(n);v[i]+=1;for(const q of P)v[q]-=1/P.length;let s=0;for(let a=0;a<n;a++)if(v[a])for(let c=0;c<n;c++)if(v[c])s+=v[a]*v[c]*inv[a][c];return[S(b[i]-m),49*Math.sqrt(s)]};
 const T=t=>ids.filter(c=>D[c].tier===t).map(c=>'P:'+c),mean=L=>L.reduce((a,q)=>a+b[F[q]],0)/L.length;
 return{rel,T,gap:(x,y)=>S(mean(T(x))-mean(T(y))),side:M.reduce((a,x)=>a+x[0],0)/M.length*100,n:M.length,k}}
const tags=process.argv.slice(2),ML=t=>load(t).flatMap(r=>r.ML),rid={Q:4,S:0.5},f=tags.map(t=>fit(ML(t),rid)),all=fit(tags.flatMap(ML),rid),pr=([a,b])=>a.toFixed(0)+' \u00b1'+b.toFixed(0);
[...f,all].forEach((x,i)=>console.log(tags[i]||'pooled','n',x.n,'side P',x.side.toFixed(0)+'%','entry v tier 2',x.gap(1,2).toFixed(0),'tier 2 v 3',x.gap(2,3).toFixed(0),'entry v tier 3',x.gap(1,3).toFixed(0)));
const S=all.k.filter(q=>q[0]==='S'),Q=all.k.filter(q=>q[0]==='Q');
for(const t of [1,2,3]){console.log('== tier',t,': '+tags.join(' | ')+' | pooled'+(S.length?' | as a secondary':''));for(const q of all.T(t).sort((a,b)=>all.rel(b,all.T(t))[0]-all.rel(a,all.T(t))[0]))console.log(D[q.slice(2)].name,'|',f.map(x=>pr(x.rel(q,x.T(t)))).join(' | '),'|',pr(all.rel(q,all.T(t))),S.length?'| '+pr(all.rel('S:'+q.slice(2),S)):'')}
if(Q.length)console.log('passives, best first (rough):',Q.map(q=>[W.passives[q.slice(2)].name,all.rel(q,Q)]).sort((a,b)=>b[1][0]-a[1][0]).map(q=>q[0]+' '+pr(q[1])).join(', '));
