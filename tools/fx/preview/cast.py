from eng import *
import random
RAMP={'fire':[(255,250,210),(255,200,70),(255,110,30),(150,30,20)],'frost':[(255,255,255),(200,240,255),(110,190,255),(50,90,190)],'lightning':[(255,255,255),(255,250,170),(255,215,50),(120,100,220)],
'holy':[(255,255,255),(255,245,190),(250,205,90),(180,120,40)],'dark':[(240,210,255),(175,100,240),(105,45,175),(35,12,60)],'poison':[(235,255,180),(170,230,70),(95,165,40),(45,80,25)],
'nature':[(240,255,200),(140,220,90),(65,160,65),(110,75,40)],'arcane':[(255,240,255),(225,160,255),(165,95,250),(80,45,170)],'spirit':[(245,255,255),(160,245,235),(70,195,195),(30,95,125)],
'song':[(255,250,220),(255,210,120),(240,140,170),(140,70,130)],'mind':[(255,240,250),(255,160,215),(235,85,170),(120,35,110)]}
CIRC={'fire':'ember','frost':'frost','lightning':'solar','holy':'solar','dark':'void','poison':'venom','nature':'venom','spirit':'spirit','song':'solar'}
def sq(d,x,y,r,c,a=255):x=int(x/2)*2;y=int(y/2)*2;d.rectangle((x-r,y-r,x+r-1,y+r-1),fill=c+(int(a),))
def ramp(el,p):R_=RAMP[el];return R_[min(3,max(0,int(p*4)))]
def glow(d,x,y,r,c,a):
    for k in range(4):q=r*(1-k*.22);d.ellipse((x-q,y-q,x+q,y+q),fill=c+(int(a*(.25+.25*k)),))
def parts(el,x,hx,hy,t0,dur,n,big=1):
    """the gathering: particles born round the caster, pulled into the hand"""
    rn=random.Random(el+str(n));P_=[(rn.random(),rn.random(),rn.random()) for _ in range(n)]
    def f(d,t):
        g=(t-t0)/dur
        if 0<=g<1:
            glow(d,hx,hy,(5+13*g)*big,RAMP[el][1],150*g)
            for i,(a,b,c) in enumerate(P_):
                st=a*.55;life=.45;p=(g-st)/life
                if not 0<=p<1:continue
                e=p*p*(3-2*p);an=b*6.283;col=ramp(el,1-p*.99);rr=2 if c<.6 else 3
                if el=='fire':sx=x+(b-.5)*70*big;px=sx+(hx-sx)*e+math.sin(p*9+i)*5*(1-p);py=GY-4+(hy-GY+4)*e;sq(d,px,py,rr+(1-p)*1.5,col)
                elif el=='frost':r=(58*big)*(1-e);px=hx+math.cos(an)*r;py=hy+math.sin(an)*r*.9;q=2+rr;d.polygon([(px,py-q*1.6),(px+q*.7,py),(px,py+q*1.6),(px-q*.7,py)],fill=col+(255,))
                elif el=='lightning':
                    if (int(t/DT)+i)%3:continue
                    r=(50*big)*(1-.5*p);pts=[];k=random.Random(i*77+int(t/DT))
                    for j in range(5):q=j/4;pts.append((hx+math.cos(an)*r*(1-q)+(k.random()-.5)*14*(0<j<4),hy+math.sin(an)*r*(1-q)+(k.random()-.5)*14*(0<j<4)))
                    d.line(pts,fill=RAMP[el][2]+(255,),width=4);d.line(pts,fill=(255,255,255,255),width=2)
                elif el=='holy':sx=hx+(b-.5)*60*big;px=sx+(hx-sx)*e;py=hy-78*big*(1-e);d.line((px,py-12*(1-p)-2,px,py),fill=RAMP[el][1]+(200,),width=2);sq(d,px,py,2,col);d.line((px-5,py,px+5,py),fill=col+(230,),width=2)
                elif el=='dark':r=62*big*(1-e);w=an+p*3.2;px=hx+math.cos(w)*r;py=hy+(GY-hy)*.55*(1-e)+math.sin(w)*r*.4;sq(d,px,py,rr+2*(1-p),RAMP['dark'][3]);sq(d,px,py,rr,ramp('dark',.75-p*.7))
                elif el=='poison':px=x+(b-.5)*60*big*(1-e)+(hx-x)*e+math.sin(p*8+i)*4;py=GY-2+(hy-GY)*e;q=2+rr*(1.3-p*.4);d.ellipse((px-q,py-q,px+q,py+q),outline=col+(255,),fill=RAMP[el][2]+(110,),width=2)
                elif el=='nature':r=54*big*(1-e);w=an+p*4.5;px=hx+math.cos(w)*r;py=hy+(1-e)*40+math.sin(w)*r*.45;q=5;u_=w*2;d.polygon([(px+math.cos(u_)*q,py+math.sin(u_)*q),(px+math.cos(u_+1.6)*q*.5,py+math.sin(u_+1.6)*q*.5),(px-math.cos(u_)*q,py-math.sin(u_)*q),(px-math.cos(u_+1.6)*q*.5,py-math.sin(u_+1.6)*q*.5)],fill=(RAMP[el][1] if i%3 else RAMP[el][2])+(255,))
                elif el=='arcane':r=50*big*(1-e*.95);w=an+p*5;px=hx+math.cos(w)*r;py=hy+math.sin(w)*r;q=rr+1;d.rectangle((px-q,py-q,px+q,py+q),outline=col+(255,),width=2)
                elif el=='spirit':
                    w0=(i%3)*2.094+g*9;r=46*big*(1-g)
                    for j in range(5):w=w0-j*.22;sq(d,hx+math.cos(w)*r,hy+18*(1-g)+math.sin(w)*r*.5,max(1,3-j*.5),RAMP[el][min(3,j)],255-j*40)
                elif el=='song':px=x+(b-.5)*74*big*(1-e*.7);py=GY-10-(GY-10-hy)*e+math.sin(p*7+i)*5;d.ellipse((px-3,py-2,px+3,py+3),fill=col+(255,));d.line((px+3,py,px+3,py-10),fill=col+(255,),width=2);d.line((px+3,py-10,px+7,py-7),fill=col+(255,),width=2)
                else:
                    if i%4:continue
                    r=48*big*(1-e);d.ellipse((hx-r,hy-r*.8,hx+r,hy+r*.8),outline=col+(230,),width=2)
        e=t-t0-dur
        if 0<=e<130: # the release
            q=e/130;r=(15+12*q)*big;c=RAMP[el][0]+(int(255*(1-q*.6)),);w=max(2,int(5*(1-q)))
            glow(d,hx,hy,r*.55,RAMP[el][1],250*(1-q)) if q<.6 else None;d.line((hx-r,hy,hx+r,hy),fill=c,width=w);d.line((hx,hy-r,hx,hy+r),fill=c,width=w)
            rr=(16+24*q)*big;d.ellipse((x-rr,GY-rr*.36,x+rr,GY+rr*.36),outline=RAMP[el][1]+(int(230*(1-q)),),width=3)
    return f
def quick(c,el,x,t0,dur=300,wp='staff',n=20,big=1):
    hx,hy=x+(24 if wp else 13),GY-(94 if wp else 84);c.l.append(dict(pf=parts(el,x,hx,hy,t0,dur,n,big),under=False));return t0+dur+40
def full(c,el,x,t0,dur=960,wp='staff',tint=None):
    v=CIRC.get(el);k='arcane/magic-circle'+(':'+v if v and v in (E['arcane/magic-circle'].get('variants') or {}) else '')
    c.dm=(t0,t0+dur+700,tint or tuple(int(q*.22) for q in RAMP[el][3]))
    c.fx(k,x,GY,t0,1.0,land=False,rng=(0,4),under=True);c.fx(k,x,GY,t0+400,1.0,land=False,rng=(5,8),until=t0+dur-1,under=True);c.fx(k,x,GY,t0+dur,1.0,land=False,rng=(9,19),under=True,sp=.8)
    return quick(c,el,x,t0+260,dur-260,wp,46,1.25)
