from tab import *
W='mon/spirit_warder'
def pet(n,sub,exs,slash=True,x0=1,hit=620):
    c=Cell(n,sub).unit('ally/beastlord',X(0),True,((0,0),(150,4),(420,5),(900,0)),'claws').unit(W,X(x0),True,((0,0),(300,1),(420,2),(hit-60,5),(hit+400,0)),xf=dash(X(x0),X(3)-52,300,hit)).foe(X(3),hit)
    c.fx('smoke/dash-dust',X(x0)+10,GY,320,.8,land=False);put(c,exs,X(3),hit);return c.shake(hit,5)
C=[
mel('Command Strike','Warlord: the blow marks the foe','warlord','sword',(ARC,.62,GOLD),[(CR,'b',0,.5,GOLD),('g:derived/orders','h',120,.9,None,F(1200))]),
aid('Hold!','Warlord: the ally locks into a guard','warlord','sword','warrior',[('scifi/energy-shield','g',0,.66,GOLD,F(1100)),('impacts/block-guard','b',0,1.0)],[('wind/sonic-boom','b',0,.45,GOLD,dict(dx=30))]),
aid('Strike!','Warlord: the ally burns to attack','warlord','sword','warrior',[('b:wavy_purple:46','g',0,1,ORG,F(1200,under=True)),('impacts/parry','b',40,.6,ORG)],[('wind/sonic-boom','b',0,.45,ORG,dict(dx=30))]),
slf('Doctrine','Warlord: a banner of light unfurls','warlord','sword',[('ui/level-up','g',0,.85,GOLD),('g:derived/ground_banner','g',200,1.0,None,F(1300,dx=-34)),(RING+':solar','g',100,1.0,None,dict(under=True))]),
mel('Banner Plant','Warlord: strike, then the banner lands','warlord','sword',(ARC,.6,WHT),[('g:derived/ground_banner','g',320,1.2,None,F(1500,dx=-96)),('impacts/ground-slam','g',340,.6,None,dict(dx=-96)),(RING+':solar','g',360,1.1,None,dict(dx=-96,under=True))]),
None,
mel('Hidden Strike','Assassin: a needle of light','assassin','dagger',('melee/spear-thrust',.8,WHT,-8),[('b:blood_impact:38','b',0,1),('ui/treasure-glint','b',0,.7,None,F(300))],shake=2),
None,
mel('Garrote','Assassin: red wire tightens','assassin',None,None,[('melee/whip-crack','b',-60,.7,RED,dict(dx=-26,dy=-16)),('ui/click-ripple','b',0,1.1,RED,dict(dy=-20)),('g:derived/grievous','h',160,.9,None,F(1100))],shake=2),
shot('Headshot','Assassin: silence, then one bolt','assassin','handxbow',BOLT,[('b:impact_white:60','b',0,1,None,dict(dy=-26)),(CR,'b',0,.6,RED,dict(dy=-26)),(BL,'b',30,.4,None,dict(dy=-22))],hit=760,dur=140,at=[('scifi/muzzle-flash','b',0,.5,None,dict(dx=30,land=False))],shake=6),
shot('Sign Contract','Assassin: a black seal is stamped','assassin',None,'d:knife',[('shadow/hex-sigil','b',0,.8,RED),('status/target-mark','b',200,.6,RED,F(1200))],s=1),
shot('Poisoned Cup','Assassin: a slow green sickness','assassin',None,'projectiles/acid-glob-flight',[('nature/spore-burst','b',0,.8,GRN),('g:derived/sickened','g',160,1.0,None,F(1200)),('ambient/magic-motes:venom','b',0,.7,None,F(1200))],s=.5,arc=40,dur=340),
slf('Way Out','Assassin: a rift is left behind','assassin','dagger',[('shadow/void-rift','b',0,.6,None,dict(land=False,under=True)),('shadow/shadow-step','g',100,.8)]),
None,
slf('Siphon Strength','Blood Knight: blood drawn into the blade','blood_knight','greatsword',[(BL,'b',0,.3),('fire/fire-cast','b',360,.8,RED,dict(dx=24,dy=-52)),(AURA,'g',200,.95,RED)]),
mel('Crimson Tithe','Blood Knight: drains every drop','blood_knight','greatsword',(ARC,.65,RED),[(BL,'b',0,.42)]).fly('projectiles/water-bolt-flight',(X(2),MID-10),(X(1),MID),640,320,.6,RED,arc=22).fly('projectiles/water-bolt-flight',(X(2),MID+6),(X(1),MID),760,320,.6,RED,arc=-20).fx('holy/regen-aura',X(1),GY+4,960,.9,RED,land=False),
aid('Blood Link','Blood Knight: a red thread joins them','blood_knight',None,'warrior',[(AURA,'g',0,.9,RED),('status/bleeding','g',100,.7,RED,F(900))],[(BL,'b',0,.28)],pj=('projectiles/water-bolt-flight',.7,RED)),
mel('Reckoning','Blood Knight: the whole debt bursts','blood_knight','greatsword',(ARC,.7,RED),[('fire/lava-burst','g',40,1.0,RED),(RING,'g',40,1.2,RED,dict(under=True)),('shadow/shadow-spikes','g',120,.6,RED),(BL,'b',40,.5)],shake=9),
None,
mel('Knotted Blow','Warden: a root-wrapped fist','warden','mace',('impacts/punch-hit',1.3,GRN,8),[('impacts/wood-splinter','b',0,1.2),('nature/vine-snare','g',100,.9)],shake=5),
pet("Sic 'Em",'Beastlord: the Warder leaps and bites',[('melee/shadow-claw','b',0,1.2,TEAL),(CR,'b',0,.45,TEAL)]),
mel('Feral Rend','Beastlord: twin claw rakes','beastlord','claws',('melee/shadow-claw',1.3,ORG,8),[('melee/shadow-claw','b',110,1.3,RED,dict(flip=True)),(BL,'b',120,.4)],shake=4),
None,
slf('Guard Order','Beastlord: the Warder shields you','beastlord',None,[('nature/leaf-storm','b',0,.9,TEAL),('scifi/energy-shield','g',300,.7,TEAL,F(1100,dx=30))]).unit(W,X(3)+40,False,((0,0),(300,1),(420,2),(620,0)),xf=dash(X(3)+40,X(2)+58,300,600)),
]
c=Cell('Overrun','Warlord: tramples the whole line').unit('ally/warlord',X(0),True,((0,0),(180,1),(280,2),(380,5),(1100,0)),'sword',xf=dash(X(0),X(4)-20,220,700)).fx('fire/fire-dash',X(1)+20,GY-8,360,.85,GOLD).fx('fire/fire-dash',X(3)-10,GY-8,560,.85,GOLD)
for i in(1,2,3):h=260+i*110;c.foe(X(i)+10,h,yf=lambda t,h=h:22*math.sin(math.pi*min(1,max(0,(t-h)/260)))).fx(CR,X(i)+10,MID,h,.42,GOLD).shake(h,4)
C[5]=c
c=Cell('Shadowstep Strike','Assassin: smoke out, blade in').unit('ally/assassin',X(0),True,((0,0),(440,4),(560,5),(1000,0)),'dagger',xf=lambda t:X(0) if t<360 else X(2),al=lambda t:1 if t<300 or t>420 else 0).foe(X(3),600).fx('shadow/shadow-step',X(0),MID+8,320,.7,skip=300).fx('shadow/shadow-step',X(2),MID+8,420,.7,skip=300)
C[7]=c.fx('melee/dagger-slash',X(3)-6,MID,600,1.2,VIO).fx(CR,X(3),MID,610,.5,VIO).fx(BL,X(3)-6,MID,640,.36).shake(600,4)
c=Cell('Arcane Shiv','Shadowmage: a knife of shadow, mana stolen').unit('ally/shadowmage',X(0),True,((0,0),(130,4),(360,5),(900,0))).foe(X(3),620).fly('d:knife',(X(0)+20,MID),(X(3)-6,MID),380,240,1.1,VIO,spin=0).fx('shadow/shadow-burst',X(3),MID,620,.36).fx(CR,X(3),MID,620,.42,VIO)
C[13]=c.fly('projectiles/water-bolt-flight',(X(3),MID),(X(0),MID),800,380,.45,BLU,arc=26).fx('ui/mana-pickup',X(0),MID,1180,1.0,land=False)
c=Cell('Shared Wounds','Blood Knight: wounds trade places').unit('ally/blood_knight',X(1),True,((0,0),(160,4),(420,5),(1000,0))).foe(X(3),760).fly('projectiles/water-bolt-flight',(X(1),MID-8),(X(3),MID-8),440,320,.65,RED,arc=34).fly('projectiles/water-bolt-flight',(X(3),MID+8),(X(1),MID+8),440,320,.65,TEAL,arc=-34)
C[18]=c.fx(BL,X(3)-6,MID,760,.42).fx('holy/regen-aura',X(1),GY+4,780,.95,TEAL,land=False)
c=pet('Rampage Order','Beastlord: master and Warder together',[('melee/shadow-claw','b',0,1.3,TEAL),(CR,'b',60,.7,ORG),(BL,'b',80,.4)],hit=600);c.u[0]=dict(c.u[0],xf=dash(X(0),X(2)-20,260,560),p=((0,0),(200,1),(320,2),(500,4),(620,5),(1000,0)));C[22]=c.fx('melee/shadow-claw',X(3)-4,MID,680,1.3,ORG,flip=True).shake(680,6)
if __name__=='__main__':sheet_out('vfx_10_leaders_and_killers',C,4)
