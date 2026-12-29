from cast import *
import eng
eng.N=52
C=[]
def cell(n,sub,who,el,wp='staff',x=.45):
    c=Cell(n,sub);r=full(c,el,X(x),80,960,wp);c.unit('ally/'+who,X(x),True,((0,0),(100,4),(r-40,5),(r+620,0)),wp);return c,r
c,r=cell('Call of Flame','Fire: full cast','ranger','fire');C.append(c.fx('fire/meteor-strike',X(3)-6,GY+4,r+420,1.25).fx('explosions/big-explosion',X(3)-6,GY+8,r+470,.85,land=False,skip=70).fx('fire/ground-flames',X(2)+12,GY+4,r+700,.8,land=False,until=2950).fx('fire/ground-flames',X(4)-20,GY+4,r+760,.8,land=False,until=2950).foe(X(2)+20,r+440).foe(X(4)-24,r+440).shake(r+420,9))
c,r=cell('Ice Blast','Frost: full cast','wizard','frost');C.append(c.fx('ice/icicle-rain',X(3)-10,GY+4,r+420,.95).fx('explosions/frost-explosion',X(3)-10,GY+4,r+560,.8).fx('ice/freeze-encase',X(2)+20,GY+3,r+640,.9).fx('ice/freeze-encase',X(4)-24,GY+3,r+700,.9).foe(X(2)+20,r+420).foe(X(4)-24,r+480).shake(r+480,5))
c,r=cell('Tempest Surge','Lightning: full cast','stormcaller','lightning')
for i,(x,d) in enumerate(((X(2)+20,200),(X(4)-24,360),(X(3),520))):c.fx('lightning/lightning-strike',x,GY+3,r+d,1.0).fx('lightning/static-burst',x,MID,r+d+40,.5).shake(r+d,6)
C.append(c.fx('lightning/storm-field',X(3),GY,r+60,.8,land=False,under=True).foe(X(2)+20,r+200,r+560).foe(X(4)-24,r+360,r+800))
c,r=cell('Exorcism','Holy: full cast','cleric','holy');C.append(c.fx('holy/holy-sword-fall',X(3),GY+4,r+300,1.15).fx('holy/divine-beam',X(3),GY+4,r+420,1.0).fx('holy/holy-nova',X(3),MID+10,r+480,1.1).fx('holy/angel-feathers',X(3),MID-20,r+700,1.0).foe(X(3),r+300,r+480).shake(r+300,7))
c,r=cell('Rupture','Dark: full cast','shadowknight','dark',None);C.append(c.fx('shadow/void-implosion',X(3),MID,r+420,1.0).fx('shadow/shadow-spikes',X(3),GY+6,r+540,.95).fx('shadow/doom-mark',X(3),GY-108,r+200,.9,land=False).foe(X(3),r+480).shake(r+480,6))
c,r=cell('Poison','Full cast, for any big poison spell','shaman','poison');C.append(c.fx('explosions/toxic-explosion',X(3),GY+6,r+360,1.0).fx('nature/poison-cloud',X(2)+20,GY+4,r+560,1.0,land=False).fx('nature/poison-cloud',X(4)-24,GY+4,r+620,1.0,land=False).foe(X(2)+20,r+380).foe(X(4)-24,r+420).shake(r+360,5))
c,r=cell('Overgrowth','Nature: full cast','druid','nature');C.append(c.fx('nature/earth-spike',X(2)+20,GY+4,r+280,.75).fx('nature/earth-spike',X(4)-24,GY+4,r+420,.75).fx('nature/thorn-wall',X(3),GY+8,r+520,.8).fx('nature/leaf-storm',X(3),MID,r+500,1.4).foe(X(2)+20,r+280).foe(X(4)-24,r+420).shake(r+300,6))
c,r=cell('Gravity Well','Arcane: full cast','enchanter','arcane','wand');C.append(c.fx('arcane/gravity-well',X(3),MID,r+60,1.0,land=False,under=True,until=r+1100).fx('wind/vacuum-pull',X(3),MID,r+420,1.0,VIO).fx('explosions/arcane-burst',X(3),MID,r+620,1.2).foe(X(2)+10,r+620,xf=lambda t,r=r:X(2)+10+22*min(1,max(0,(t-r-150)/470))).foe(X(4)-14,r+620,xf=lambda t,r=r:X(4)-14-22*min(1,max(0,(t-r-150)/470))).shake(r+420,5))
c,r=cell('Chain Heal','Spirit: one main effect, then each ally','shaman','spirit');c.unit('ally/warrior',X(2)+10,False).unit('ally/archer',X(4)-24,False);C.append(c.fx('arcane/portal-summon:spirit',X(3),GY+4,r+380,.8).fx('holy/holy-heal',X(2)+10,GY+4,r+620,.9,TEAL).fx('holy/holy-heal',X(4)-24,GY+4,r+720,.9,TEAL))
c,r=cell('Dirge','Song: full cast','songweaver','song',None)
for j in range(3):c.fx('impacts/shockwave-ring:solar',X(.45),GY,r+j*170,1.3+.5*j,under=True)
C.append(c.fx('wind/sonic-boom',X(2),MID,r+280,.9,VIO).foe(X(2)+20,r+280).foe(X(4)-24,r+440).fx('impacts/crit-hit',X(2)+20,MID,r+280,.55,VIO).fx('impacts/crit-hit',X(4)-24,MID,r+440,.55,VIO).shake(r+280,5))
c,r=cell('Stasis','Mind: full cast','enchanter','mind','wand');C.append(c.fx('arcane/time-stop',X(3),MID,r+300,.7,(255,110,200)).fx('arcane/shield-shatter',X(3),MID,r+620,1.0,(255,130,210)).fx('status/confused',X(3),GY,r+760,.9,land=False).foe(X(3),r+300,r+640))
c=Cell('Cast interrupted','A hit breaks the circle and scatters the light');el='fire';c.dm=(80,900,(20,5,5));c.fx('arcane/magic-circle:ember',X(1),GY,80,1.0,land=False,rng=(0,4),under=True).fx('arcane/magic-circle:ember',X(1),GY,480,1.0,land=False,rng=(5,8),until=860,under=True)
c.l.append(dict(pf=lambda d,t,f=parts('fire',X(1),X(1)+24,GY-94,300,1500,46,1.25):f(d,t) if t<860 else None,under=False))
c.unit('ally/wizard',X(1),True,((0,0),(100,4),(860,6),(1500,0)),'staff',hits=(860,)).unit('enemy/squire',X(3),False,((0,0),(600,4),(800,5),(1300,0)),'dagger').fly('d:knife',(X(3)-20,MID),(X(1)+6,MID),660,200,1,spin=60).fx('arcane/shield-shatter',X(1),GY-20,860,1.5,ORG,land=False).fx('smoke/dust-puff',X(1)+24,GY-84,860,.7,land=False);C.append(c)
if __name__=='__main__':sheet_out('vfx_7_full_casts',C)
