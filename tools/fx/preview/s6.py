from cast import *
C=[]
def cell(n,sub,who,el,wp='staff',foe=True,x=0):
    c=Cell(n,sub);r=quick(c,el,X(x),120,300,wp);c.unit('ally/'+who,X(x),True,((0,0),(100,4),(r-40,5),(r+380,0)),wp);return c,r
def bolt(n,who,el,k,s,hits,tint=None,wp='staff',dur=240):
    c,r=cell(n,'Quick cast, 0.3 s',who,el,wp);h=r+dur;c.fly(k,(X(0)+44,MID-8),(X(3)-6,MID),r,dur,s,tint).foe(X(3),h)
    for a in hits:c.fx(a[0],X(3)+(a[4] if len(a)>4 else 0),{'b':MID,'g':GY+3}[a[1]],h+(a[5] if len(a)>5 else 0),a[2],a[3] if len(a)>3 else None)
    return c
C.append(bolt('Fire','wizard','fire','projectiles/fireball-flight',.55,[('explosions/small-explosion','b',.8),('fire/ground-flames','g',.6,None,0,120)]))
c=bolt('Frost','wizard','frost','projectiles/holy-lance-flight',.55,[('ice/ice-shatter','g',.7),('ice/ice-spike','g',.55,None,0,40)],(90,170,255));C.append(c)
c,r=cell('Lightning','Quick cast, 0.3 s','stormcaller','lightning');C.append(c.fx('lightning/chain-lightning',X(0)+40,MID-6,r+60,.62).foe(X(3),r+100).fx('lightning/static-burst',X(3),MID,r+130,.5).fx('impacts/hit-spark',X(3),MID,r+100,.8))
c,r=cell('Holy','Quick cast, 0.3 s','cleric','holy');C.append(c.fx('holy/holy-smite',X(3),GY+3,r+160,.75).foe(X(3),r+160).fx('impacts/shockwave-ring:solar',X(3),GY,r+200,.6,under=True))
C.append(bolt('Dark','necro','dark','g:derived/soul_bolt',.8,[('shadow/shadow-burst','b',.5),('shadow/shadow-tendrils','g',.8,None,0,140)],wp='wand'))
C.append(bolt('Poison','shaman','poison','projectiles/acid-glob-flight',.8,[('projectiles/acid-glob-impact','b',.8),('nature/poison-cloud','g',.9,None,0,160)]))
c,r=cell('Nature','Quick cast, 0.3 s','druid','nature');C.append(c.foe(X(3),r+190).fx('nature/fissure',X(0)+34,GY,r+190,1.2).fx('nature/thorn-wall',X(3),GY+6,r+200,.6).fx('nature/leaf-storm',X(3),MID,r+200,.7))
C.append(bolt('Arcane','enchanter','arcane','projectiles/magic-missile',.42,[('explosions/arcane-burst','b',.8),('impacts/hit-spark:void','b',.9)],wp='wand'))
c,r=cell('Spirit (heal)','Quick cast, 0.3 s','shaman','spirit');c.unit('ally/warrior',X(3),False)
for j in range(3):c.fly('projectiles/water-bolt-flight',(X(0)+40,MID-10),(X(3),MID),r+j*60,300,.5,TEAL,arc=(-1)**j*22)
C.append(c.fx('holy/regen-aura',X(3),GY+3,r+300,1.0,TEAL,land=False).fx('ui/heal-plus',X(3),MID,r+360,.8,TEAL,land=False))
c,r=cell('Song','Quick cast, 0.3 s','songweaver','song',None);c.unit('ally/warrior',X(2),False).unit('ally/archer',X(3)+10,False);C.append(c.fx('impacts/shockwave-ring:solar',X(0),GY,r+120,1.5,under=True).fx('status/haste',X(2),GY,r+200,.8,GOLD,land=False).fx('status/haste',X(3)+10,GY,r+280,.8,GOLD,land=False))
C.append(bolt('Mind','enchanter','mind','g:derived/mind_bolt',.4,[('impacts/crit-hit:spirit','b',.5,(255,110,200)),('status/confused','g',.8,(255,140,215),0,120)],wp='wand'))
c=Cell('Three 1 AP spells in a row','Shows the pace: about 0.6 s each');p=[(0,0)]
for i in range(3):
    t0=80+i*640;r=quick(c,'fire',X(0),t0);p+=[(t0,4),(r-40,5)];h=r+200;c.fly('projectiles/fireball-flight',(X(0)+44,MID-8),(X(3)-6,MID),r,200,.55).fx('explosions/small-explosion',X(3),MID,h,.8)
c.unit('ally/wizard',X(0),True,tuple(p+[(2200,0)]),'staff').foe(X(3),620,1260,1900);C.append(c)
if __name__=='__main__':sheet_out('vfx_6_quick_casts',C)
