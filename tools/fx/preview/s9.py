from tab import *
def rain(n,sub,hs,cnt,s,k=IMP):
    c=Cell(n,sub).unit('ally/archer',X(0),True,((0,0),(100,3),(300,5),(800,0)),'bow').fly(ARR,(X(0)+16,MID-10),(X(1)+10,-40),300,240,.8)
    rn=random.Random(n)
    for j in range(cnt):
        x=X(2)-20+rn.random()*(X(4)-X(2)+6);t=620+j*(900//cnt);y=GY-4+rn.random()*14;c.fly(ARR,(x-46,-20),(x,y),t,190,s,None).fx(k,x,y,t+190,.45,rot=70,skip=180)
    for i,x in enumerate(hs):c.foe(x,760+i*90,1100+i*70)
    return c
C=[
slf('Blur','Monk: afterimages shimmer','monk',None,[('scifi/cloak-shimmer','g',0,.95,TEAL,F(1400)),('wind/air-burst','g',0,.5,TEAL)],al=lambda t:.5 if 420<t<1500 and int(t/60)%3 else 1),
mel('Tiger Pounce','Monk: tiger claws rake the foe','monk',None,('melee/shadow-claw',1.35,ORG,8),[(CR,'b',30,.55,ORG),('smoke/landing-dust','g',0,.6)],shake=5),
None,
mel('Force Palm','Monk: shockwave through the body','monk',None,None,[('wind/sonic-boom','b',0,.6,BLU,dict(dx=6)),('b:big_hit:64','b',-20,1,BLU),(RING,'g',60,.7,BLU,dict(under=True))],push=50,shake=7),
mel('Savage Chop','Berserker: rough red-hot chop','berserker','axe',('melee/axe-smear',.5,ORG),[(CR,'b',0,.45,RED),('impacts/ground-slam','g',40,.5)],shake=5),
slf('Open a Vein','Berserker: blood paid, rage flares','berserker','axe',[(BL,'b',0,.34),('b:wavy_purple:46','g',120,1,RED,F(1200,under=True)),('status/bleeding','g',100,.8,None,F(1000))]),
mel('Reckless Swing','Berserker: wild double arc','berserker','greatsword',(ARC,.75,RED),[(ARC,'b',110,.6,ORG,dict(flip=True)),(CR,'b',0,.5,ORG)],shake=7),
mel('Rending Cleave','Berserker: ragged arc, three wounds','berserker','axe',('melee/axe-smear',.62,RED,16),[('melee/shadow-claw','b',40,1.1,RED),(BL,'b',60,.36),(BL,'b',120,.36,None,dict(dx=44))],shake=5).foe(X(3)-16,560),
slf('Come On Then','Berserker: roar waves draw the foes','berserker','axe',[('wind/sonic-boom','b',0,.7,RED,dict(dx=36)),('status/berserk','g',60,.9,None,F(1300)),(RING,'g',0,1.2,RED,dict(under=True))]).shake(300,5),
slf('Not Yet','Berserker: a burning refusal to die','berserker','axe',[('b:wavy_purple:60','g',0,1,GOLD,F(1500,under=True)),('holy/halo-crown','g',160,.8,RED,F(1300,dy=-90)),('b:big_hit:70','b',0,1,GOLD)]).shake(300,6),
None,
shot('Arcing Shot','Archer: high lob, hard landing','archer','bow',ARR,[(IMP,'b',0,.8,None,dict(rot=50,skip=180)),('smoke/landing-dust','g',0,.6),(CR,'b',0,.4,WHT)],s=1.0,dur=520,arc=100,shake=3),
None,
shot('Fading Shot','Archer: shot, then a backward hop','archer','bow',ARR,[(IMP,'b',0,.8,None,dict(skip=180)),(SP,'b',0,.7)],at=[('smoke/dash-dust','g',120,.7,None,dict(flip=True,land=False))]),
rain('Volley','Archer: arrows fall on the cluster',(X(2)+10,X(3)+10),12,.85),
rain('Arrow Storm','Archer: the sky goes dark with arrows',(X(2),X(3),X(4)-10),30,.8),
shot('Pincushion','Archer: arrows stick and stay','archer','bow',ARR,[(IMP,'b',0,1.0,None,dict(skip=180)),(IMP,'b',60,.8,None,dict(skip=180,dy=-20)),(IMP,'b',120,.8,None,dict(skip=180,dy=18)),('b:blood_impact:44','b',0,1)]),
shot('Disrupting Round','Marksman: rattling hit, broken focus','marksman','crossbow',BOLT,[('impacts/metal-clang','b',0,1.2),('lightning/static-burst','b',30,.45,STEEL),('arcane/shield-shatter','b',80,.7,VIO)],shake=5),
shot('Exit Wound','Marksman: in one side, out the other','marksman','crossbow',BOLT,[(BL,'b',0,.5),(BL,'b',90,.4,None,dict(dx=60)),('scifi/railgun-shot','b',0,.5,RED,dict(dx=-10))],d=2,shake=4).foe(X(3),780),
shot('Silencing Bolt','Marksman: a seal shuts the mouth','marksman','crossbow',BOLT,[('shadow/hex-sigil','b',0,.75,VIO),('status/silenced','h',160,.9,None,F(1200,dy=8))],tint=VIO),
shot('Weak Point','Marksman: the gap lights up','marksman','crossbow',BOLT,[('status/target-mark','b',0,.45,GOLD,F(1300)),('ui/treasure-glint','b',0,.9,None,F(900)),('g:derived/exposed','g',100,.9,None,F(1000))],s=.6),
shot('Warning Shot','Marksman: bolt at the feet','marksman','crossbow',BOLT,[('smoke/dust-puff','g',0,.8,None,dict(dx=-24)),('nature/rockfall','g',40,.35,None,dict(dx=-24)),('g:derived/fear','h',120,.9,None,F(1100))],far=X(3)-30),
mel("Hunter's Strike",'Tracker: spear drives the mark home','tracker','spear',('melee/spear-thrust',.95,ORG,-14),[('status/target-mark','b',0,.5,ORG),(BL,'b',30,.34)],shake=3),
None,
]
c=Cell('Chi Wave','Monk: a rolling wave of ki').hero('monk',X(0),hit=420,wind=160)
for i in(1,2,3):c.foe(X(i)+10,460+i*70).fx(CR,X(i)+10,MID,460+i*70,.45,JADE)
C[2]=c.fly('wind/wind-blade',(X(0),MID),(X(4),MID),400,340,1.0,JADE).fx('water/tidal-wave',X(2)+10,GY+6,600,1.1,JADE).fx('smoke/dash-dust',X(1),GY,440,1.0,JADE,land=False)
c=Cell('Rapid Fire','Archer: three arrows, three hits').unit('ally/archer',X(0),True,((0,0),(120,3),(300,5),(440,3),(500,5),(640,3),(700,5),(1000,0)),'bow').foe(X(3),580,780,980)
for j in range(3):c.fly(ARR,(X(0)+26,MID-6),(X(3)-6,MID-12+j*12),340+j*200,240,.9).fx(IMP,X(3)-6,MID-12+j*12,580+j*200,.8,skip=180).fx(SP,X(3),MID-12+j*12,580+j*200,.6)
C[10]=c
c=Cell('Ricochet','Archer: skips from foe to foe').unit('ally/archer',X(0),True,((0,0),(120,3),(340,5),(900,0)),'bow')
P=[(X(0)+26,MID),(X(2)-10,MID-10),(X(3),MID+16),(X(4)-20,MID-14)]
for j in range(3):c.fly(ARR,P[j],P[j+1],400+j*200,200,.9).fx(CR,*P[j+1],600+j*200,.4,GOLD).fx('impacts/metal-clang',*P[j+1],600+j*200,.8)
C[12]=c.foe(X(2)-10,600).foe(X(3),800).foe(X(4)-20,1000)
c=Cell('Bear Trap','Tracker: iron jaws snap shut').unit('ally/tracker',X(0),True).unit('enemy/squire',X(4)-30,False,((0,1),(200,2),(400,3),(560,6),(1200,0)),xf=dash(X(4)-10,X(2)+30,60,560),hits=(560,)).fx('arcane/rune-trap',X(2)+30,GY,60,.8,ORG,land=False,rng=(0,5),until=560,under=True)
C[23]=c.fx('melee/shadow-claw',X(2)+30,GY-16,560,1.0,STEEL).fx('impacts/metal-clang',X(2)+30,GY-14,560,1.2).fx('g:derived/pin',X(2)+30,GY,640,1.0,land=False,until=1900).fx(BL,X(2)+26,GY-20,580,.3).shake(560,4)
if __name__=='__main__':sheet_out('vfx_9_monk_archer_marksman',C,4)
