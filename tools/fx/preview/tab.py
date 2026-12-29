from cast import *
def dash(x0,x1,t0,t1):return lambda t:x0 if t<t0 else x1 if t>t1 else x0+(x1-x0)*(t-t0)/(t1-t0)
def put(c,exs,x,t):
    for e in exs:
        k,w,dt,s=e[:4];tint=e[4] if len(e)>4 else None;kw=dict(e[5]) if len(e)>5 else {}
        xx=x+kw.pop('dx',0);y={'b':MID,'g':GY+4,'h':GY-100,'c':MID,'l':GY}[w]+kw.pop('dy',0)
        if 'for_' in kw:kw['until']=t+dt+kw.pop('for_');kw['land']=False
        c.fx(k,xx,y,t+dt,s,tint,**kw)
    return c
def mel(n,sub,who,wp,sl,exs,hit=480,push=0,shake=3,x=1,poses=None):
    c=Cell(n,sub).hero(who,X(x),wp=wp,hit=hit);f=X(x+1);c.foe(f,hit,**({'xf':dash(f,f+push,hit,hit+200)} if push else {}))
    if sl:c.fx(sl[0],f-10+(sl[3] if len(sl)>3 else 0),MID+2,hit,sl[1],sl[2] if len(sl)>2 else None)
    put(c,exs,f,hit);return c.shake(hit,shake) if shake else c
def shot(n,sub,who,wp,pj,exs,s=.8,tint=None,hit=430,d=3,dur=260,arc=0,spin=0,at=(),push=0,shake=0,far=None):
    c=Cell(n,sub).unit('ally/'+who,X(0),True,((0,0),(130,3),(hit-60,5),(hit+480,0)),wp);h=hit+dur;f=X(d)
    c.fly(pj,(X(0)+30,MID),(far or f-6,MID),hit,dur,s,tint,arc=arc,spin=spin).foe(f,h,**({'xf':dash(f,f+push,h,h+240)} if push else {}))
    if at:put(c,at,X(0),hit)
    put(c,exs,f,h);return c.shake(h,shake) if shake else c
def slf(n,sub,who,wp,exs,poses=((0,0),(200,4),(900,0)),t=300,x=2,**k):return put(Cell(n,sub).unit('ally/'+who,X(x),True,poses,wp,**k),exs,X(x),t)
def aid(n,sub,who,wp,o,exs,cx=(),t=520,pj=None):
    c=Cell(n,sub).unit('ally/'+who,X(1),True,((0,0),(160,4),(420,5),(950,0)),wp).unit('ally/'+o,X(3),False)
    if cx:put(c,cx,X(1),280)
    if pj:c.fly(pj[0],(X(1)+24,MID-8),(X(3),MID),420,260,pj[1],pj[2],arc=30)
    return put(c,exs,X(3),t+(160 if pj else 0))
F=lambda ms,**k:dict(for_=ms,**k)
SL='melee/quickdraw-slash';ARC='scifi/laser-sword-slash';SP='impacts/hit-spark';CR='impacts/crit-hit';BL='impacts/blood-splat';RING='impacts/shockwave-ring';AURA='status/power-up-aura';BOLT='g:derived/bolt_flight';ARR='projectiles/arrow-flight';IMP='projectiles/arrow-impact'
PINK=(240,110,170);YEL=(255,225,90);GREY=(150,155,165);INK=(70,50,110)
