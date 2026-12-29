from tab import *
def crier(n,sub,exs,t=420):return slf(n,sub,'warlord',None,[(RING+':solar','g',0,1.7,None,dict(under=True)),('wind/sonic-boom','b',0,.45,GOLD,dict(dx=30))]+exs,t=t)
C=[
shot('Buckler Bolt','Siegebreaker: quick snap shot','siegebreaker','crossbow',BOLT,[(IMP,'b',0,.8,None,dict(skip=180)),(CR,'b',0,.4,STEEL)],at=[('scifi/muzzle-flash','b',0,.6,None,dict(dx=32,land=False))],dur=180,shake=3),
slf('Dig In','Siegebreaker: braces, plates lock','siegebreaker','crossbow',[('impacts/crater-impact','g',0,.8,None,dict(under=True)),('ice/ice-wall','g',60,.85,BROWN,dict(dx=26)),('status/petrified','g',80,.8,STEEL)]).shake(300,5),
shot('Breaching Shot','Siegebreaker: punches through shields','siegebreaker','crossbow',BOLT,[('arcane/shield-shatter','b',0,1.2,BLU),(CR,'b',0,.6,ORG),('scifi/railgun-shot','b',0,.6,ORG,dict(dx=-120))],s=1.1,shake=6),
shot('Counter-Battery','Siegebreaker: blast that breaks casts','siegebreaker','crossbow',BOLT,[('explosions/small-explosion','g',0,1.0),('arcane/shield-shatter','b',60,.9,VIO)],shake=6),
shot('Sapper Shell','Siegebreaker: the shell burrows, then blows','siegebreaker','crossbow',BOLT,[('impacts/crater-impact','g',0,.7),('explosions/big-explosion','g',160,.6,None,dict(land=False,skip=70))],shake=7).foe(X(4)-10,900),
None,
slf('Reload','Siegebreaker: gears click, steam vents','siegebreaker','crossbow',[('smoke/steam-vent','b',0,.6,None,dict(dx=20,land=False)),('impacts/metal-clang','b',0,.8,None,dict(dx=20)),('impacts/metal-clang','b',260,.8,None,dict(dx=20)),('status/haste','g',260,.8)]),
mel('Gale Strike','Zen Archer: spear rides a gust','zen_archer','spear',('melee/spear-thrust',1.0,TEAL,-14),[('wind/wind-gust','b',0,.9),(SP,'b',0,.8)],push=48,shake=4),
None,
None,
slf('Lofty Focus','Zen Archer: wind lifts, eyes sharpen','zen_archer','bow',[('wind/updraft','g',0,1.0,TEAL,F(1300)),('g:derived/watch','b',300,.8,None,F(900)),('ui/treasure-glint','h',300,.7,None,F(600))],yf=lambda t:14*min(1,max(0,(t-300)/300))*min(1,max(0,(2100-t)/300))),
mel('Silencing Strike','Ranger: green cut, sealed voice','ranger','dagger',('melee/dagger-slash',1.1,GRN),[('nature/leaf-storm','b',0,.7),('status/silenced','h',120,.9,None,F(1100,dy=8))]),
mel('Hawkeye Strike','Ranger: a hawk-swift line of light','ranger','dagger',(ARC,.6,GRN),[('b:impact_white:54','b',0,1),(CR,'b',0,.5,GRN)],hit=620,shake=4),
None,
slf('Camouflage','Ranger: leaves swirl, then nobody','ranger',None,[('nature/leaf-storm','b',60,1.2),('nature/sprout-burst','g',0,1.1)],al=lambda t:1 if t<460 else max(.0,1-(t-460)/240) if t<1900 else min(1,(t-1900)/300)),
None,
mel('Soul Palm','Ascetic: spirit light passes through','ascetic',None,('impacts/punch-hit',1.0,TEAL,8),[(CR+':spirit','b',0,.5),('ambient/magic-motes:spirit','b',60,.7,None,F(900))]),
mel('Transference','Ascetic: the harm becomes healing','ascetic',None,('impacts/punch-hit',1.2,TEAL,8),[(CR+':spirit','b',0,.6),('shadow/shadow-tendrils','g',40,.7,TEAL)]).unit('ally/warrior',X(4)-30,False).fly('projectiles/water-bolt-flight',(X(2),MID),(X(4)-30,MID),660,300,.6,TEAL,arc=24).fx('holy/regen-aura',X(4)-30,GY+4,960,1.0,TEAL,land=False),
slf('Sever','Ascetic: the thread snaps both ways','ascetic',None,[(RING+':spirit' if 'spirit' in (E[RING].get('variants') or {}) else RING,'g',0,1.3,TEAL,dict(under=True)),(CR+':spirit','b',0,.8),('arcane/shield-shatter','b',60,1.0,TEAL)]).foe(X(1),360).foe(X(3),360).shake(320,5),
mel("Hunter's Cut",'Witch-hunter: white witchfire on steel','warrior','sword',(ARC,.65,WHT),[('fire/incinerate','g',40,.9,TEAL),(CR,'b',0,.45,TEAL)],shake=4),
shot('Seize the Breath','Witch-hunter: tears the mana out','warrior',None,'projectiles/water-bolt-flight',[('wind/vacuum-pull','b',0,.7,BLU),('status/silenced','h',200,.8,None,F(900,dy=8))],s=.01).fly('projectiles/water-bolt-flight',(X(3),MID),(X(0),MID),820,360,.6,BLU,arc=24),
crier("King's Peace",'Crier: a golden law settles',[('holy/sanctuary','g',200,.8,GOLD,dict(land=False,under=True)),('ui/level-up','g',60,.8,GOLD)]),
None,
None,
]
c=Cell('Harpoon','Siegebreaker: hooked and dragged in').unit('ally/siegebreaker',X(0),True,((0,0),(130,3),(360,5),(760,4),(1200,0)),'crossbow').foe(X(4)-20,680,xf=dash(X(4)-20,X(1)+6,760,1100)).fly('g:derived/javelin_flight',(X(0)+30,MID),(X(4)-26,MID),420,260,1.0).fx(BL,X(4)-26,MID,680,.34)
C[5]=c.fx('smoke/dash-dust',X(3),GY,820,1.0,flip=True,land=False).fx('smoke/dash-dust',X(2),GY,940,1.0,flip=True,land=False).fx('impacts/metal-clang',X(4)-26,MID,680,1.0).shake(680,3)
c=mel('Flying Kick','Zen Archer: sails in on the wind','zen_archer',None,None,[('impacts/punch-hit','b',0,1.4),('wind/sonic-boom','b',0,.5),('smoke/landing-dust','g',80,.7)],push=34,shake=5);c.u[0]=dict(c.u[0],xf=dash(X(0),X(1)+16,220,480),yf=lambda t:34*math.sin(math.pi*min(1,max(0,(t-220)/300))));C[8]=c.fx('wind/wind-gust',X(0)+40,MID,400,.7)
c=Cell("Heaven's Descent",'Zen Archer: falls like a spear of sky').unit('ally/zen_archer',X(0),True,((0,0),(160,4),(560,5),(1100,0)),'spear',xf=dash(X(0),X(2)+4,220,620),yf=lambda t:0 if t<220 else 105*math.sin(math.pi*min(1,(t-220)/400)) if t<620 else 0).foe(X(3),620)
C[9]=c.fx('holy/divine-beam',X(3)-4,GY+4,640,.95,TEAL).fx('impacts/ground-slam',X(3)-8,GY+4,620,.85).fx(CR,X(3),MID,620,.6,TEAL).shake(620,8)
c=Cell('Hail of Thorns','Ranger: thorns rain and take root').unit('ally/ranger',X(0),True,((0,0),(100,3),(320,5),(800,0)),'bow').foe(X(2)+20,720,1000).foe(X(4)-30,800,1060)
for j in range(14):x=X(2)+6+(j*53)%118;c.fly('projectiles/thorn-shot-flight',(x-40,-20),(x,GY),540+j*45,190,.6).fx('projectiles/thorn-shot-impact',x,GY,730+j*45,.5,rot=70)
C[13]=c.fx('nature/thorn-wall',X(3),GY+8,1100,.85).fx('nature/spore-burst',X(2)+20,GY,900,.9)
c=Cell('Null Arrow','Ranger: a dome where magic dies').unit('ally/ranger',X(0),True,((0,0),(100,3),(320,5),(800,0)),'bow').unit('enemy/squire',X(3),False).fly(ARR,(X(0)+26,MID),(X(3),GY),360,300,.9,INK,arc=40).fx('arcane/dispel',X(3),MID+10,680,1.0,INK).fx('scifi/emp-pulse',X(3),GY-8,680,.75,VIO)
C[15]=c.fx('scifi/energy-shield:void',X(3),GY+6,760,1.25,land=False,until=2200).fx('status/silenced',X(3),GY-92,900,.8,land=False,until=2200)
c=shot('Lien','Reckoner: a golden chain and a seal','rogue',None,'ui/coin-pickup',[('shadow/hex-sigil','b',0,.75,GOLD),('g:derived/pin','g',80,1.0,GOLD,F(1200))],s=.8,arc=40,dur=320);C[22]=c
c=Cell('Foreclose','Reckoner: every debt called at once').unit('ally/rogue',X(0),True,((0,0),(160,4),(460,5),(1100,0))).fx(RING+':solar',X(0),GY,460,1.6,under=True)
for i,x in enumerate((X(1)+20,X(2)+20,X(3)+20)):h=560+i*90;c.foe(x,h).fx('shadow/hex-sigil',x,MID,h,.65,GOLD).fx('ui/coin-pickup',x,MID-10,h+60,1.4).fx(CR,x,MID,h,.45,GOLD).fly('ui/coin-pickup',(x,MID),(X(0),MID),h+120,380,.7,arc=40)
C[23]=c.shake(560,5)
if __name__=='__main__':sheet_out('vfx_11_siege_wind_and_law',C,4)
