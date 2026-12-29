import json,math,sys
from functools import lru_cache
from PIL import Image,ImageDraw,ImageFont,ImageEnhance
import numpy as np
import os
RP=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../..'))+'/';P=os.environ.get('PVFX','/tmp/pack/').rstrip('/')+'/';B=os.environ.get('BRACKEYS','/tmp/brk/brackeys_vfx_bundle').rstrip('/')+'/predrawn/';OUT=os.environ.get('OUT','.')+'/'
E={e['id']:e for e in json.load(open(P+'pack.json'))['effects']}
I=json.loads(next(l for l in open(RP+'game/fx_index.js') if l.startswith('window.FX_INDEX'))[len('window.FX_INDEX = '):].strip().rstrip(';'))
RED=(215,18,30);GOLD=(250,190,60);VIO=(135,60,225);GRN=(110,205,60);STEEL=(165,185,210);TEAL=(60,200,180);ORG=(255,130,40);JADE=(70,200,120);WHT=(235,235,245);BLU=(80,150,255);BROWN=(150,110,60)
FX=2;R=37.6;HEX=65;CW,CH=330,218;GY=182;DT=60;N=42
def rec(fr,t):
    a=np.asarray(fr,dtype=np.float32)/255;rgb,al=a[...,:3],a[...,3:]
    l=(rgb@np.array([.299,.587,.114],dtype=np.float32))[...,None];dim=t[3] if len(t)>3 else 1;l=l*dim;t=np.array(t[:3],dtype=np.float32)/255
    rgb=np.where(l<.5,2*l*t,1-2*(1-l)*(1-t));return Image.fromarray((np.concatenate([rgb,al],-1)*255).clip(0,255).astype('uint8'),'RGBA')
def drawn(k):
    if k=='knife':
        im=Image.new('RGBA',(17,7));d=ImageDraw.Draw(im);d.rectangle((0,2,5,4),fill=(92,58,34));d.line((6,1,6,5),fill=(200,170,80));d.polygon([(7,1),(13,1),(16,3),(13,5),(7,5)],fill=(200,210,225));d.line((7,2,14,2),fill=(255,255,255));return im
    if k=='keg':
        im=Image.new('RGBA',(20,25));d=ImageDraw.Draw(im);d.rounded_rectangle((1,5,18,24),5,fill=(120,74,38),outline=(40,24,14));d.line((6,6,6,23),fill=(150,98,54));d.line((12,6,12,23),fill=(92,54,28))
        for y in(9,19):d.rectangle((1,y,18,y+1),fill=(120,126,138))
        d.line((10,5,12,1),fill=(220,200,150));return im
    im=Image.new('RGBA',(22,29));d=ImageDraw.Draw(im);d.polygon([(1,3),(11,0),(20,3),(20,16),(11,28),(1,16)],fill=(70,105,160),outline=(28,34,48));d.polygon([(4,5),(11,3),(11,24),(4,15)],fill=(100,140,195));d.line((11,2,11,25),fill=(215,190,110));d.line((3,10,18,10),fill=(215,190,110));return im
GRID={'wavy_purple':(6,5),'wavy_blue':(6,5),'impact_white':(6,5),'big_hit':(6,5),'electric_ring':(6,5),'blood_impact':(6,5)}
FN={'wavy_purple':'wavy_purple_6x5','wavy_blue':'wavy_blue_6x5','impact_white':'impact_white_6x4','big_hit':'big_hit_6x5','electric_ring':'electric_ring_6x5','blood_impact':'blood_impact_6x5'}
@lru_cache(None)
def sheet(k):
    """frames, pivot, ms, impact"""
    if k.startswith('d:'):
        im=drawn(k[2:]);return [im],(im.width/2,im.height if k!='d:knife' else 3),60,0
    if k.startswith('b:'):
        _,n,w=k.split(':');w=int(w);c,r=GRID[n];im=Image.open(B+FN[n]+'.png').convert('RGBA');cw,ch=im.width/c,im.height/r;h=max(1,round(w*ch/cw));o=[]
        for i in range(c*r):
            q=im.crop((round(i%c*cw),round(i//c*ch),round((i%c+1)*cw),round((i//c+1)*ch))).resize((w,h),Image.BOX);a=np.asarray(q).copy();a[...,3]=np.where(a[...,3]>70,np.minimum(255,a[...,3].astype(int)*3//2),0);o.append(Image.fromarray(a))
        if n in('big_hit','impact_white'):
            c_=[np.count_nonzero(np.asarray(q)[...,3]) for q in o];m=max(c_[:12]);o=o[c_.index(m)+1:]
        return o,((w/2,h) if 'wavy' in n else (w/2,h/2)),45,0
    if k.startswith('g:'):
        e=I[k[2:]];im=Image.open(RP+'game/'+e['src']).convert('RGBA');w,h,n,ms,pv,imp=e['w'],e['h'],e['n'],e['ms'],(e['px'],e['py']),e['impact']
    else:
        i,_,v=k.partition(':');e=E[i];art=(e['variants'][v] if v else e)['artifacts']['lit']['grid']['sheet'];im=Image.open(P+art).convert('RGBA');w,h=e['size'];n=e['frames'];ms=e['frame_ms'];pv=tuple(e['pivot']) if any(e['pivot']) else (w/2,h/2);imp=e.get('impact_ms')
    fr=[im.crop((j%8*w,j//8*h,(j%8+1)*w,(j//8+1)*h)) for j in range(n)]
    if imp is None:imp=ms*max(range(n),key=lambda j:np.count_nonzero(np.asarray(fr[j])[...,3]))
    return fr,pv,ms,imp
@lru_cache(None)
def fr(k,i,s,tint,flip,rot):
    f,pv,ms,imp=sheet(k);q=f[i]
    if tint:q=rec(q,tint)
    w,h=max(1,round(q.width*s)),max(1,round(q.height*s));q=q.resize((w,h),0).resize((w*FX,h*FX),0);px,py=pv[0]*s*FX,pv[1]*s*FX
    if flip:q=q.transpose(0);px=q.width-px
    if rot:
        W,H=q.size;D=int(math.hypot(W,H)*1.2);c=Image.new('RGBA',(D*2,D*2));c.paste(q,(int(D-px),int(D-py)));q=c.rotate(-rot,0);px=py=D
    b=q.getbbox()
    if not b:return None
    return q.crop(b),px-b[0],py-b[1]
GRIP={4:(.36,.085,-42),5:(.115,.51,158)};GRIPB={4:(.362,.09,-42),5:(.105,.355,176)}
HOLD=dict(sword=17,dagger=16,axe=21,mace=18,katana=17,greatsword=22,maul=31,spear=80,halberd=78,javelin=68,claws=38,bow=28,crossbow=51,handxbow=15,staff=74,wand=15)
@lru_cache(None)
def pose(who,p,right,wp,white,al):
    mon=who.startswith('mon/');im=Image.open(RP+f'game/sprites/key/{who if mon else "human/"+who}.png').convert('RGBA').crop((p%4*300,p//4*300,p%4*300+300,p//4*300+300));C=Image.new('RGBA',(900,900))
    if wp and p in GRIP:
        g=GRIP[p];w=Image.open(RP+f'game/sprites/key/weapon/{wp}.png').convert('RGBA')
        if g[2]>90 or(p==4 and wp in('axe','halberd','katana')):w=w.transpose(1)
        t=Image.new('RGBA',(900,900));t.paste(w,(450-HOLD[wp],450-w.height//2));t=t.rotate(-g[2],Image.BICUBIC);C.alpha_composite(t.crop((0,0,900,900)).transform((900,900),Image.AFFINE,(1,0,450-(300+g[0]*300),0,1,450-(300+g[1]*300))))
    C.alpha_composite(im,(300,300))
    if right:C=C.transpose(0)
    z=1.7*(1.853 if mon else 1.7)*R/300;ay=.94 if mon else .84;q=C.resize((int(900*z),int(900*z)),Image.LANCZOS)
    if white:a=np.asarray(q).copy();a[...,:3]=a[...,:3]//2+127;q=Image.fromarray(a)
    if al<1:a=np.asarray(q).copy();a[...,3]=(a[...,3]*al).astype('uint8');q=Image.fromarray(a)
    b=q.getbbox();return q.crop(b),450*z-b[0],(300+300*ay)*z-b[1]
F1=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',17);F2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12)
X=lambda i:46+HEX*i
MID=GY-42
class Cell:
    def __init__(s,name,sub):s.n,s.sub,s.u,s.l,s.sh,s.hx=name,sub,[],[],[],[];s.dm=None;s.pt=[]
    def unit(s,who,x,right=True,poses=((0,0),),wp=None,xf=None,al=None,hits=(),yf=None):s.u.append(dict(who=who,x=x,right=right,p=poses,wp=wp,xf=xf,al=al,hits=hits,yf=yf));return s
    def hero(s,who,x=None,wp=None,wind=250,hit=480,back=1000,**k):return s.unit('ally/'+who,X(0) if x is None else x,True,((0,0),(wind,4),(hit-60,5),(back,0)),wp,**k)
    def foe(s,x,*hits,who='squire',**k):
        p=[(0,0)]
        for h in hits:p+=[(h,6),(h+420,0)]
        return s.unit('enemy/'+who,x,False,tuple(p),hits=hits,**k)
    def fx(s,k,x,y,at=0,s_=1,tint=None,flip=False,rot=0,land=True,rng=None,until=None,under=False,sp=1,skip=0):
        f,pv,ms,imp=sheet(k);t0=at-(imp-skip)*sp if land else at;s.l.append(dict(k=k,x=x,y=y,t=t0,s=s_,c=tint,flip=flip,rot=rot,rng=rng,until=until,under=under,ms=ms*sp,skip=skip*sp));return s
    def fly(s,k,a,b,t,dur,s_=1,tint=None,arc=0,spin=0,under=False,clip=0):s.l.append(dict(k=k,a=a,b=b,t=t,dur=dur,s=s_,c=tint,arc=arc,spin=spin,under=under,clip=clip,ms=sheet(k)[2]));return s
    def shake(s,t,a=4):s.sh.append((t,a));return s
    def draw(s,t):
        im=Image.new('RGBA',(CW,CH),(52,66,58,255));d=ImageDraw.Draw(im);ox=oy=0
        for a,b in s.sh:
            if a<=t<a+240:ox=int(b*(1 if (t//DT)%2 else -1));oy=ox//2
        for i in range(5):
            x=X(i)+ox;d.polygon([(x-32,GY+oy),(x-16,GY-13+oy),(x+16,GY-13+oy),(x+32,GY+oy),(x+16,GY+13+oy),(x-16,GY+13+oy)],fill=(64,82,70),outline=(40,52,46))
        if s.dm:
            t0,t1,col=s.dm;a=min(1,max(0,(t-t0)/200))*min(1,max(0,(t1-t)/260))
            if a>0:im.alpha_composite(Image.new('RGBA',im.size,col+(int(165*a),)))
        def layer(L):
            if 'pf' in L:
                pl=Image.new('RGBA',im.size);L['pf'](ImageDraw.Draw(pl),t);im.alpha_composite(pl);return
            if 'a' in L:
                p=(t-L['t'])/L['dur']
                if not 0<=p<=1:return
                pos=lambda p:(L['a'][0]+(L['b'][0]-L['a'][0])*p,L['a'][1]+(L['b'][1]-L['a'][1])*p-4*L['arc']*p*(1-p));x,y=pos(p);x2,y2=pos(p+.02);n=len(sheet(L['k'])[0]);rot=round(math.degrees(math.atan2(y2-y,x2-x))/5)*5+(int(t/DT)*L['spin'])%360;i=int(t/L['ms'])%n
            else:
                f=sheet(L['k'])[0];a,b=L['rng'] or(0,len(f)-1);e=t-L['t'];x,y,rot=L['x'],L['y'],L['rot']
                if e<L['skip']:return
                i=int(e//L['ms'])
                if L['until']:
                    if e<0 or t>L['until']:return
                    i%=b-a+1
                i+=a
                if e<0 or i>b:return
            q=fr(L['k'],i,L['s'],L['c'],L.get('flip',False),rot)
            if q:
                lx,ly=int(x-q[1])+ox,int(y-q[2])+oy;t_=Image.new('RGBA',im.size);t_.paste(q[0],(lx,ly))
                if L.get('clip'):t_.paste((0,0,0,0),(0,0,int(L['clip']),CH))
                im.alpha_composite(t_)
        for L in s.l:
            if L['under']:layer(L)
        for u in sorted(s.u,key=lambda u:not u['who'].startswith('enemy')):
            p=[q for a,q in u['p'] if a<=t][-1];x=u['xf'](t) if u['xf'] else u['x'];y=GY+4-(u['yf'](t) if u['yf'] else 0);al=round(u['al'](t),1) if u['al'] else 1
            if al<=0:continue
            wh=any(h<=t<h+70 for h in u['hits']);q=pose(u['who'],p,u['right'],u['wp'],wh,al);sd=Image.new('RGBA',im.size);ImageDraw.Draw(sd).ellipse((x-20+ox,GY-5+oy,x+20+ox,GY+7+oy),fill=(0,0,0,int(70*al)));im.alpha_composite(sd)
            t_=Image.new('RGBA',im.size);t_.paste(q[0],(int(x-q[1])+ox,int(y-q[2])+oy));im.alpha_composite(t_)
        for L in s.l:
            if not L['under']:layer(L)
        d=ImageDraw.Draw(im);d.rectangle((0,0,CW-1,CH-1),outline=(28,36,32));d.text((9,6),s.n,font=F1,fill=(255,236,190),stroke_width=2,stroke_fill=(20,26,22));d.text((9,28),s.sub,font=F2,fill=(205,215,205),stroke_width=2,stroke_fill=(20,26,22));return im.convert('RGB')
def sheet_out(name,cells,cols=3):
    rows=-(-len(cells)//cols);fs=[]
    for k in range(N):
        S=Image.new('RGB',(CW*cols,CH*rows))
        for i,c in enumerate(cells):S.paste(c.draw(k*DT),(i%cols*CW,i//cols*CH))
        fs.append(S)
    H={}
    for f in fs[::3]:
        a=np.asarray(f)[::2,::2]>>2;u,c=np.unique(a.reshape(-1,3),axis=0,return_counts=True)
        for x,y in zip(map(tuple,u),c):H[x]=H.get(x,0)+int(y)
    px=[]
    for x,y in H.items():
        sat=max(x)-min(x);px+=[tuple(int(v)*4+2 for v in x)]*max(1,int(y**.42*(1+sat/30)))
    n=len(px);w_=int(n**.5)+1;px+=px[:w_*w_-n];m=Image.new('RGB',(w_,w_));m.putdata(px[:w_*w_]);pal=m.quantize(255,method=Image.MEDIANCUT);q=[f.quantize(palette=pal,dither=0) for f in fs]
    q[0].save(OUT+f'{name}.gif',save_all=True,append_images=q[1:],duration=DT,loop=0,optimize=False)
    import os;print(name,os.path.getsize(OUT+f'{name}.gif')//1024,'KB')
