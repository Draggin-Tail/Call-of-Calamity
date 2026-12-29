from eng import *
def lance(n):
    c=Cell('Sanguine Lance',f'Blood Knight: one long blood spear').hero('blood_knight',wp='greatsword',hit=360,wind=120,back=1050)
    t0=360;v=.48;hs=[]
    for i in(1,2,3):
        h=int(t0+(X(i)-X(0)-20)/v);hs.append(h);c.foe(X(i),h)
        c.fx('shadow/shadow-spikes',X(i),GY+6,h+80,.45,RED,sp=.8);c.fx('impacts/blood-splat',X(i)-6,MID+4,h,.36)
    x0=X(0)+10;x1=X(4)+190;d=int((x1-x0)/v)
    for j in range(n-1,-1,-1):c.fly('projectiles/holy-lance-flight',(x0,MID+2),(x1,MID+2),t0+int(j*56/v),d,.8,(205,10,24,.8),clip=X(0)+18)
    c.fx('impacts/crit-hit',X(3),MID,hs[2],.5,RED).shake(hs[2],3);return c
C=[lance(2)]
c=Cell('Execute','Warrior: white arc, hit lines, big crit').hero('warrior',X(1),wp='greatsword',hit=560).foe(X(2),560)
c.fx('scifi/laser-sword-slash',X(2)-14,MID+2,560,.62,WHT).fx('b:impact_white:62',X(2),MID,560,1.0).fx('impacts/crit-hit',X(2),MID,600,.6).shake(560,6);C.append(c)
c=Cell('Coup de Grâce','Assassin: mark, reaping cut, blood').hero('assassin',X(1),wp='dagger',hit=760,wind=520).foe(X(2),760)
c.fx('status/target-mark',X(2),MID,100,.6,RED,land=False,until=700).fx('melee/scythe-reap',X(2),MID+14,760,.62,RED).fx('b:impact_white:58',X(2),MID,760).fx('impacts/blood-splat',X(2)-8,MID+2,800,.5).shake(760,5);C.append(c)
c=Cell('Hemorrhage','Berserker: deep axe cut, blood gush').hero('berserker',X(1),wp='axe',hit=480).foe(X(2),480)
c.fx('melee/axe-smear',X(2)-10,MID+2,480,.5,RED).fx('b:blood_impact:58',X(2),MID,460,1).fx('water/water-geyser',X(2),GY,640,.55,RED).fx('status/bleeding',X(2),GY,900,.8,land=False,until=2200).shake(480,4);C.append(c)
c=Cell('Exsanguinate','Berserker: blood is drunk back').hero('berserker',X(0),wp='axe',hit=480,back=1200).foe(X(1),480)
c.fx('melee/axe-smear',X(1)-10,MID+2,480,.5,RED).fx('impacts/blood-splat',X(1)-6,MID,500,.42)
for j in range(4):c.fly('projectiles/water-bolt-flight',(X(1),MID-6+j*5),(X(0)+8,MID),700+j*110,360,.5,RED,arc=(-1)**j*16)
c.fx('status/power-up-aura',X(0),GY,1000,.95,RED,land=False);C.append(c)
c=Cell('Crimson Reaping','Blood Knight: wide red arc').hero('blood_knight',X(1),wp='greatsword',hit=500).foe(X(2),500).foe(X(3)-14,560)
c.fx('scifi/laser-sword-slash',X(2)+8,MID+4,500,.95,RED).fx('impacts/blood-splat',X(2)-6,MID,520,.4).fx('impacts/blood-splat',X(3)-20,MID,580,.4).shake(500,4);C.append(c)
c=Cell('Bloodbath','Blood Knight: blood whirl all around').hero('blood_knight',X(2),wp='greatsword',hit=460,back=1100).foe(X(1),480).foe(X(3),540)
c.fx('melee/spin-slash',X(2),MID+6,460,.95,RED).fx('impacts/shockwave-ring',X(2),GY,500,.95,RED,under=True).fx('impacts/blood-splat',X(1)+6,MID,480,.4,flip=True).fx('impacts/blood-splat',X(3)-6,MID,540,.4).shake(480,4);C.append(c)
c=Cell('Crushing Blow','Bulwark: hammer smash, cracked ground').hero('bulwark',X(1),wp='maul',hit=560,wind=200).foe(X(2),560)
c.fx('impacts/ground-slam',X(2),GY+2,580,.85).fx('b:big_hit:84',X(2),MID,540).fx('impacts/crater-impact',X(2),GY+2,580,.8,under=True).shake(560,8);C.append(c)
c=Cell('Dragon Palm','Ascetic: jade burst through the foe').hero('ascetic',X(1),hit=640,wind=200,back=1200).foe(X(2),640)
c.fx('b:wavy_blue:40',X(1),GY+4,120,1,JADE,land=False,until=620,under=True).fx('wind/sonic-boom',X(2)+6,MID,640,.62,JADE).fx('b:big_hit:78',X(2),MID,620,1,JADE).fx('impacts/shockwave-ring:spirit' if 'spirit' in (E['impacts/shockwave-ring'].get('variants') or {}) else 'impacts/shockwave-ring',X(2),GY,700,.7,JADE,under=True).shake(640,6);C.append(c)
c=Cell('Pyre','Witch-hunter: burning blow, fire pillar').hero('warrior',X(1),wp='sword',hit=500).foe(X(2),500)
c.fx('scifi/laser-sword-slash',X(2)-8,MID+2,500,.6,ORG).fx('fire/fire-pillar',X(2),GY+2,620,.72).fx('fire/ground-flames',X(2),GY+4,900,.8,land=False,until=2200).shake(500,4);C.append(c)
c=Cell('Snipe','Marksman: aim, tracer, clean hit').hero('marksman',X(0),wp='crossbow',hit=860,wind=80,back=1300).foe(X(4)-26,900)
c.fx('status/target-mark',X(4)-26,MID,100,.62,land=False,until=840).fx('scifi/muzzle-flash',X(0)+26,MID,860,.6,land=False).fx('scifi/railgun-shot',X(0)+26,MID,860,.72,GOLD).fx('b:impact_white:64',X(4)-26,MID,880).fx('impacts/crit-hit',X(4)-26,MID,900,.55).shake(900,4);C.append(c)
if __name__=='__main__':sheet_out('vfx_1_finishers',C)
