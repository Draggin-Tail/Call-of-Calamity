import json,subprocess,importlib,sys,math
import eng
from eng import X,MID,GY,sheet,CW
D=json.loads(subprocess.check_output(['node','-e',"""const w=require(require('path').resolve(process.cwd(),'../../../tests/real_ld.js'))(),D=w.GAME_DATA,o=[];for(const [k,c] of Object.entries(D.classes)){if(c.tier)for(const id of c.ab){const A=D.abilities[id];o.push([c.id||k,c.name,id,A.n,A.k,A.area||'',(A.tags||[]).join(' ')])}}process.stdout.write(JSON.stringify(o))"""]))
W0={'wavy_purple':62,'wavy_blue':44,'impact_white':64,'big_hit':84,'electric_ring':42,'blood_impact':58}
H7=37.6
def hx(c):return '#%02x%02x%02x'%tuple(c[:3])+(('*%g'%c[3]) if len(c)>3 else '')
used={};out={};miss=[]
def key(k,c,s):
    if k.startswith('b:'):
        _,n,w=k.split(':');s=s*int(w)/W0[n];k='bk/'+n
    elif k.startswith('g:'):k=k[2:]
    elif k.startswith('d:'):k='hand/'+k[2:]
    used[k]=1;return k+(hx(c) if c else ''),round(s,2)
def conv(c,sid):
    foes=[u for u in c.u if u['who'].startswith('enemy')];al=[u for u in c.u if not u['who'].startswith('enemy')]
    u0=al[0];others=al[1:]
    f0=u0['xf'](0) if u0['xf'] else u0['x'];f1=u0['xf'](3000) if u0['xf'] else u0['x']
    hit=[u for u in foes if u['hits']];T=min(h for u in hit for h in u['hits']) if hit else None
    tg=(sorted(hit,key=lambda u:u['hits'][0]) or foes or others);tx=None
    if tg:
        t0=tg[0];tx=t0['xf'](T or 600) if t0['xf'] else t0['x']
    ox=[ (t['xf'](T or 600) if t['xf'] else t['x']) for t in tg[1:]]
    fl=[l for l in c.l if 'a' in l];st=[l for l in c.l if 'a' not in l and 'pf' not in l]
    cand=[l for l in fl if tx is not None and abs(l['a'][0]-f0)<50 and abs(l['b'][0]-tx)<60]
    if T is None:T=(cand[0]['t']+cand[0]['dur']) if cand else min([l['t']+max(0,0) for l in st] or [300])
    r={'T':T,'L':[]};pj=[l for l in cand if l['t']+l['dur']<=T+230 and l['t']<T]
    if pj:
        p=pj[0];k,s=key(p['k'],p['c'],p['s']);r['pj']=dict(k=k,s=s,**({'arc':round(p['arc']/H7,1)} if p['arc'] else {}),**({'spin':p['spin']} if p['spin'] else {}),**({'n':len(pj),'gap':int((pj[-1]['t']-pj[0]['t'])/(len(pj)-1))} if len(pj)>1 else {}))
        r['T']=T
    seen={}
    def where(x,k):
        best=[('u',f0)]
        if abs(f1-f0)>20:best=[('u',f1),('o',f0)]
        if tx is not None:best.append(('t',tx))
        for i,o in enumerate(ox):best.append(('t2',o))
        return min(best,key=lambda b:(abs(b[1]-x),b[0]!='t'))
    def yy(y):
        c_=[('b',MID),('g',GY),('h',GY-100)];w,b=min(c_,key=lambda q:abs(q[1]-y));return w,round((y-b)/H7,2)
    for l in st:
        f,pv,ms,imp=sheet(l['k']);on,bx=where(l['x'],l['k']);dx=round((l['x']-bx)/H7,2);w,dy=yy(l['y'])
        k,s=key(l['k'],l['c'],l['s'])
        if on=='t2':
            if (k,w) in seen:continue
            on='t';dx=0
        if on=='t':seen[(k,w)]=1
        o={}
        if abs(dx)>.12:o['dx']=dx
        if abs(dy)>.12:o['dy']=dy
        if l['flip']:o['flip']=1
        if l['rot']:o['rot']=l['rot']
        if l['until']:o['for']=int(min(1500,l['until']-l['t']))
        if l['rng']:o['rng']=list(l['rng'])
        if l['under']:o['under']=1
        if l['skip']:o['skip']=int(l['skip'])
        r['L'].append([k,on+w,int(l['t']-T),s]+([o] if o else []))
    for l in fl:
        if l in pj:continue
        a,ax=where(l['a'][0],'');b,bx=where(l['b'][0],'');a='t' if a=='t2' else a;b='t' if b=='t2' else b
        if l['a'][1]<20 or a==b: # falls from the sky or a short hop
            if any(q[0].startswith('fall') for q in r.get('F',[])):continue
        k,s=key(l['k'],l['c'],l['s']);r.setdefault('F',[]).append(['fly' if a!=b else 'fall',k,a,b,int(l['t']-T),int(l['dur']),s]+([dict(arc=round(l['arc']/H7,1))] if l['arc'] else []))
    if c.sh:r['sh']=[[int(t-T),a] for t,a in c.sh]
    if len(ox):r['gap']=int(max(60,min(120,(tg[1]['hits'][0]-T) if tg[1]['hits'] else 80)))
    return r
CL={'Rune Guard':'sentinel','Songweaver':'bard','Witch-hunter':'witch_hunter'}
for sid in range(1,13):
    m=importlib.import_module(f's{sid}')
    for c in m.C:
        cn=c.sub.split(':')[0];ids=[d for d in D if d[3]==c.n];ids=[d for d in ids if d[1]==cn or d[0]==CL.get(cn)] or ids
        if not ids:miss.append((sid,c.n));continue
        r=conv(c,sid);r['id']=ids[0][2];r['k']=ids[0][4];r['area']=ids[0][5];r['cls']=ids[0][0];r['sheet']=sid;r['n']=c.n;out[ids[0][2]]=r
json.dump(out,open('rx.json','w'));json.dump(sorted(used),open('used.json','w'))
print(len(out),'missing',miss)
for i,r in out.items():print(i,r['k'],r['area'],'T',r['T'],'pj',r.get('pj'),'gap',r.get('gap'),'sh',r.get('sh'),'\n   L',json.dumps(r['L']),'\n   F',json.dumps(r.get('F')) if r.get('F') else '')
