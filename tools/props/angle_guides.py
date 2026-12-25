"""Guide pictures for Gemini: boxes at the exact angles the battle camera shows (ground directions of 60 degrees, tilt .6: a slanted row runs 46 degrees
down the screen, not the 27 of ordinary isometric art), beside the props that are to be turned to fit them. Writes turn_N_boxes.png and turn_N_props.png
into the current folder. Run: python3 tools/props/angle_guides.py"""
import math,numpy as np
from PIL import Image,ImageDraw
import os
HERE=os.path.dirname(os.path.abspath(__file__));S=HERE+'/src/'
MAG=(255,0,255)
def box(d,cx,cy,k,L,Wd,H,face,front_long=False):
    """ground directions in degrees, y down the screen, camera tilt .6"""
    f=math.radians(face); fx,fy=math.cos(f),math.sin(f); sx,sy=-fy,fx
    a,b=(Wd/2,L/2) if front_long else (L/2,Wd/2)   # half size along the front direction, and across it
    P=lambda i,j,z:(cx+k*(fx*i+sx*j),cy+k*(.6*(fy*i+sy*j)-z))
    c=[(a,b),(a,-b),(-a,-b),(-a,b)]
    faces=[((0,1),(fx,fy),'F'),((1,2),(-sx,-sy),'S'),((2,3),(-fx,-fy),'B'),((3,0),(sx,sy),'S')]
    w=max(3,int(k*.045))
    # arrow on the ground, from the front face out
    def arrow():
        n=1.15 if not front_long else .95
        q=[(a+.12,.16),(a+n-.45,.16),(a+n-.45,.42),(a+n,0),(a+n-.45,-.42),(a+n-.45,-.16),(a+.12,-.16)]
        d.polygon([P(i,j,0) for i,j in q],fill=(40,90,255),outline=(10,20,80))
    for (p,q),n,kind in faces:
        if n[1]<=.01: continue
        A,B=c[p],c[q]
        col={'F':(70,130,255),'S':(176,176,176) if n[0]>0 else (205,205,205),'B':(140,140,140)}[kind]
        d.polygon([P(*A,0),P(*B,0),P(*B,H),P(*A,H)],fill=col); pts=[P(*A,0),P(*B,0),P(*B,H),P(*A,H),P(*A,0)]; d.line(pts,fill=(20,20,30),width=w,joint='curve')
    top=[P(*q,H) for q in c]; d.polygon(top,fill=(238,238,238)); d.line(top+[top[0]],fill=(20,20,30),width=w,joint='curve')
    t=[(.42*a,-.0),(0,0)]
    n=min(a,b)*.42
    q=[(-a*.72,n*.38),(a*.1,n*.38),(a*.1,n),(a*.78,0),(a*.1,-n),(a*.1,-n*.38),(-a*.72,-n*.38)]
    d.polygon([P(i,j,H) for i,j in q],fill=(40,90,255))
def sheet(name,rows,cols,W,Hh,k):
    im=Image.new('RGB',(W*2,Hh*2),MAG);d=ImageDraw.Draw(im);R=len(rows)
    for r,row in enumerate(rows):
        for c,(L,Wd,H,face,fl) in enumerate(row):
            fx=math.cos(math.radians(face));fy=math.sin(math.radians(face));sh=.45 if not fl else .3
            cx=(c+.5)*2*W/cols-fx*sh*k*2; cy=(r+.5)*2*Hh/R+ (H*.5)*k*2 - .6*fy*sh*k*2
            box(d,cx,cy,k*2,L,Wd,H,face,fl)
    im.resize((W,Hh),Image.LANCZOS).save(name)
cart=(2.5,1.55,3.2); 
sheet('turn_1_boxes.png',[[(2.4,1.6,1.4,120,0),(2.4,1.6,1.4,240,0)],[(4.3,1.8,3.6,120,0),(4.3,1.8,3.6,240,0)],[(*cart,120,0),(*cart,240,0)]],2,1200,1600,74)
sheet('turn_2_boxes.png',[[(*cart,120,0),(*cart,240,0)]]*4,2,1200,1800,72)
st=(3.4,1.6,3.2);te=(3.9,2.7,2.7)
sheet('turn_3_boxes.png',[[(*st,90,1),(*st,150,1),(*st,210,1),(*st,270,1)],[(*te,120,0),(*te,180,0),(*te,240,0)]],4,1800,1200,68)
def fl(p,on): return p.transpose(Image.FLIP_LEFT_RIGHT) if on else p
def cells(f,rows,want):
    im=Image.open(S+f).convert('RGB');W,H=im.size;out=[]
    for r in want: out.append([im.crop((c*W//3+ (6 if c else 0),r*H//4,(c+1)*W//3-(0 if c==2 else 6),(r+1)*H//4)) for c in (0,2)])
    return out
def ref(name,groups,cw,ch):
    im=Image.new('RGB',(cw*len(groups[0]),ch*len(groups)),MAG)
    for r,g in enumerate(groups):
        for c,p in enumerate(g):
            p=p.copy();p.thumbnail((cw-20,ch-20));im.paste(p,(c*cw+(cw-p.width)//2,r*ch+(ch-p.height)//2))
    im.save(name)
g=cells('turn_wagons.jpg',4,[0,1,2]);g=[[fl(p,q) for p,q in zip(r,w)] for r,w in zip(g,[(0,0),(0,1),(1,1)])];ref('turn_1_props.png',g,600,600)
g=cells('turn_carts.jpg',4,[0,1,2,3]);g=[[fl(p,q) for p,q in zip(r,w)] for r,w in zip(g,[(0,0),(0,1),(1,1),(0,1)])];ref('turn_2_props.png',g,600,600)
stall=cells('turn_wagons.jpg',4,[3])[0]

stall=[fl(stall[0],1),stall[1]]
t=Image.open(HERE+'/../../game/props/tent.png').convert('RGBA').crop((960,0,1280,240)).resize((960,720),Image.NEAREST);T=Image.new('RGB',t.size,MAG);a=t.split()[3].point(lambda v:255 if v>120 else 0);T.paste(t.convert('RGB'),(0,0),a)
im=Image.new('RGB',(1200,1200),MAG)
for i,p in enumerate(stall): p=p.copy();p.thumbnail((560,560));im.paste(p,(i*600+20,20))
T.thumbnail((640,480));im.paste(T,(280,660));im.save('turn_3_props.png')
