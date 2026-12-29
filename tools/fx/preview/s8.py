from tab import *
C=[
mel('Strike','Squire: clean cut, bright spark','squire','sword',(SL,.75),[(SP,'b',0,.9)]),
mel('Shield Bash','Squire: shield ring and shove','squire',None,None,[('melee/shield-bash','b',0,.85,None,dict(dx=-24)),('impacts/block-guard','b',0,.8,None,dict(dx=-14))],push=30,shake=5),
aid('Cover Me','Squire: a shield closes over the ally','squire',None,'archer',[('scifi/energy-shield','g',0,.62,BLU,F(1100)),('impacts/block-guard','b',0,.9)]),
aid('Rally','Squire: gold wind lifts the ally','squire','sword','warrior',[('wind/updraft','g',0,.9,GOLD,F(900)),('status/haste','g',80,.9,GOLD)],[('wind/air-burst','b',0,.45,GOLD,dict(dx=26))]),
mel('Leg Strike','Scout: low cut, foe slowed','scout','dagger',('melee/dagger-slash',1.0,BLU),[('status/slowed','g',120,.9,None,F(1100)),('smoke/dust-puff','g',40,.6)]),
mel('Hit and Fade','Scout: cut, then gone in dust','scout','dagger',('melee/dagger-slash',1.1),[(SP,'b',0,.8),('smoke/dash-dust','g',260,.8,None,dict(dx=-70,land=False))]),
shot('Mark Prey','Scout: the mark burns on','scout','bow',ARR,[('status/target-mark','b',0,.65,RED,F(1300)),(IMP,'b',0,.6,None,dict(skip=180))]),
mel('Sundering Strike','Warrior: armor cracks and flies','warrior','sword',(SL,.75,ORG),[('impacts/metal-clang','b',0,1.0),('arcane/shield-shatter','b',60,.7,STEEL)]),
mel('Cleave','Warrior: wide steel arc','warrior','greatsword',(ARC,.95,STEEL,18),[(SP,'b',0,.9),(CR,'b',40,.45,WHT,dict(dx=40))],shake=5).foe(X(3)-16,540),
mel('Shatter','Warrior: guard bursts like glass','warrior','greatsword',(ARC,.6,WHT),[('arcane/shield-shatter','g',40,1.25,BLU,dict(dy=-30)),('impacts/rock-shatter','b',30,.9)],shake=6),
mel('Break the Line','Warrior: thrown back in a dust wave','warrior','sword',(SL,.8),[('wind/sonic-boom','b',0,.55),('smoke/dash-dust','g',60,1.0,None,dict(land=False))],push=64,shake=6),
mel('Shield Slam','Bulwark: heavy slam, stars','bulwark',None,None,[('melee/shield-bash','b',0,1.0,None,dict(dx=-26)),('impacts/ground-slam','g',30,.7),('status/stun-stars','h',160,.8,None,F(900))],shake=7),
mel('Rampart Strike','Bulwark: shield light behind the blow','bulwark','mace',(ARC,.6,BLU),[('scifi/shield-hit','g',0,.75),(CR,'b',0,.5,BLU)],shake=5),
slf('Phalanx Wall','Bulwark: a wall of light, three wide','bulwark','spear',[('holy/barrier-block','b',0,1.15,BLU,dict(dx=58,dy=8,land=False)),('ice/ice-wall','g',60,1.1,BLU,dict(dx=52)),('impacts/ground-slam','g',0,.7,None,dict(dx=50))]).shake(300,5),
mel('Battering Charge','Bulwark: rams through the line','bulwark','mace',None,[('melee/shield-bash','b',0,.9,None,dict(dx=-24)),('impacts/crater-impact','g',60,.8),('nature/fissure','g',160,1.0,BROWN,dict(dx=-6))],push=30,shake=8),
aid('Bastion Call','Bulwark: a chain of light pulls the ally','bulwark',None,'archer',[('scifi/energy-shield','g',260,.62,BLU,F(1000)),('wind/vacuum-pull','b',0,.5,BLU)],pj=('scifi/bullet-tracer',.9,BLU)),
slf('None Shall Pass','Bulwark: crossed shields, golden line','bulwark','halberd',[('scifi/energy-shield','g',60,.68,GOLD,F(1300)),(RING,'g',0,1.0,GOLD,dict(under=True)),('impacts/block-guard','b',0,1.1,None,dict(dx=30))]).shake(300,4),
mel('Backstab','Rogue: dark flash, deep stab','rogue','dagger',('melee/dagger-slash',1.2,VIO),[(CR,'b',0,.55,VIO),(BL,'b',40,.36,None,dict(dx=-6))],shake=4),
mel('Cheap Shot','Rogue: low blow, weapon flies','rogue','dagger',('impacts/punch-hit',1.2),[('smoke/dust-puff','b',0,.7),('status/stun-stars','h',120,.8,None,F(900)),('impacts/metal-clang','g',160,.8)]),
None,
mel('Sapping Coat','Rogue: blade drinks blue mana','rogue','dagger',('melee/dagger-slash',1.0,BLU),[('ui/mana-pickup','b',120,1.0),('ambient/magic-motes:frost','b',0,.7,None,F(900))]),
mel('Dazing Coat','Rogue: yellow daze on the blade','rogue','dagger',('melee/dagger-slash',1.0,YEL),[('lightning/static-burst','b',0,.35,YEL),('status/stun-stars','h',80,.9,None,F(1000))]),
mel('Lift','Rogue: snatches the foe\'s buff','rogue',None,None,[('ui/star-burst-pickup','b',0,1.0,GOLD),('smoke/dust-puff','g',40,.6)]).fly('ui/gem-pickup',(X(2),MID-10),(X(1)+6,MID-6),560,360,.9,GOLD,arc=36),
mel('Pressure Point','Monk: one sharp nerve strike','monk',None,('impacts/punch-hit',.9,JADE,8),[('ui/click-ripple','b',0,1.1,JADE),('ui/click-ripple','b',90,1.5,JADE),('status/slowed','g',160,.8,None,F(900))]),
]
c=Cell('Fan of Knives','Rogue: knives fan out over the cone').hero('rogue',X(0),hit=420,wind=160).foe(X(2),640).foe(X(3),720)
for j in range(5):c.fly('d:knife',(X(0)+22,MID),(X(3)+16,MID-50+j*24),420+j*18,320,1,spin=0)
C[19]=c.fx(SP,X(2),MID,640,.7).fx(SP,X(3),MID,720,.7).fx('b:blood_impact:40',X(2),MID,640).fx('b:blood_impact:40',X(3),MID,720)
if __name__=='__main__':sheet_out('vfx_8_tanks_and_fighters',C,4)
