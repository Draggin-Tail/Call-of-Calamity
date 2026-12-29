from eng import *
C=[]
AB=json.loads(next(l for l in open(RP+'game/fx_index.js') if l.startswith('window.FX_MAP'))[len('window.FX_MAP = '):].strip().rstrip(';'))['byAbility']
def k(i,r='summon'):
    v=AB[i][r]
    if v.startswith('derived/') or v in I:return 'g:'+v
    return v
def cast(n,sub,who,x=0,wp='staff'):return Cell(n,sub).unit('ally/'+who,X(x),True,((0,0),(150,4),(620,5),(1100,0)),wp)
def rev(n,sub,i,who):
    c=cast(n,sub,who,1).unit('ally/warrior',X(3),False,((0,7),(1150,3),(1500,0)));return c.fx(k(i),X(3),GY+4,1000,1.0)
C.append(rev('Rise Again','Cleric: angelic light (was a plain portal)','rise_again','cleric'))
C.append(rev('Return to Seed','Druid: life sprouts (was a plain portal)','return_to_seed','druid_m'))
C.append(rev('Call Back the Spirit','Shaman: blue spirit (was a plain portal)','call_back_spirit','shaman'))
C.append(rev("Martyr's Return",'Paladin: martyr light (was a plain portal)','martyrs_return','paladin'))
def swap(n,sub,i,who,a,b,t=760,**kw):
    c=Cell(n,sub).unit('ally/'+who,X(a),True,((0,0),(150,4),(t-100,5),(t+250,0)),xf=lambda q:X(a) if q<t else X(b),al=lambda q:1 if q<t-120 or q>t+120 else 0)
    return c.fx(k(i),X(a),MID if 'rift' in k(i) else GY,t-240,.62,land=False).fx(k(i),X(b),MID if 'rift' in k(i) else GY,t-60,.62,land=False)
C.append(swap('Ride the Lightning','Stormcaller: storm at both ends (was nothing)','ride_lightning','stormcaller',0,3).fx('lightning/lightning-strike',X(3),GY,760,.7).foe(X(4)))
C.append(swap('Root Walk','Warden: leaves out, leaves in (was nothing)','root_walk','warden',0,3).fx('nature/vine-snare',X(3),GY+2,900,.8))
c=swap('Trade Shadows','Shadowmage: two rifts, swap (was nothing)','trade_shadows','rogue',1,3)
c.unit('enemy/squire',X(3),False,xf=lambda q:X(3) if q<760 else X(1),al=lambda q:1 if q<640 or q>880 else 0);C.append(c)
c=cast('Grave Toll','Necromancer: soul flies to an ally (was nothing)','necro',0,'wand').unit('ally/warrior',X(4)-8,False).fx(k('grave_toll'),X(2),MID,500,.62,land=False)
for j in range(3):c.fly('projectiles/water-bolt-flight',(X(2),MID),(X(4)-14,MID),800+j*110,420,.55,VIO,arc=(-1)**j*18)
C.append(c.fx('g:derived/shield',X(4)-8,GY+4,1180,.95,VIO,land=False,until=2200))
c=cast('Break the Totem','Shaman: totem bursts (was nothing)','shaman').foe(X(2)+20,820).foe(X(4)-10,860).fx(k('break_totem'),X(3),GY,300,.7,land=False,rng=(0,9),under=True).fx('fire/campfire',X(3),GY,0,.85,land=False,until=780)
C.append(c.fx('impacts/shockwave-ring',X(3),GY,820,1.1,ORG,under=True).fx('impacts/rock-shatter',X(3),GY-10,800,1.0).fx('fire/lava-burst',X(3),GY,820,.8).shake(800,6))
c=cast('Skyfall','Wizard: ember circle (was a small arrow)','wizard',2);C.append(c.fx('arcane/magic-circle:ember',X(2),GY,200,.9,land=False,under=True).fx('ambient/rising-embers',X(2),GY+4,400,.7,land=False,until=2100).fx('fire/fire-cast',X(2)+4,GY-104,700,.8))
c=cast('Fight as One','Warlord: golden call to all (was an arrow)','warlord',2,'sword').unit('ally/warrior',X(1)-6,True).unit('ally/archer',X(3)+6,False)
C.append(c.fx('impacts/shockwave-ring:solar',X(2),GY,620,1.3,under=True).fx('ui/star-burst-pickup',X(1)-6,MID,800,1.1).fx('ui/star-burst-pickup',X(3)+6,MID,800,1.1).fx('status/power-up-aura',X(1)-6,GY,860,.9,GOLD,land=False).fx('status/power-up-aura',X(3)+6,GY,860,.9,GOLD,land=False))
c=cast('Black Mantle','Shadowknight: cloaked in dark (was an arrow)','shadowknight',2,None);C.append(c.fx(k('black_mantle','self'),X(2),MID,300,.8,land=False,under=True).fx('status/power-up-aura:void',X(2),GY,500,1.0,land=False,until=2100).fx('shadow/shadow-tendrils',X(2),GY+4,720,.9))
if __name__=='__main__':sheet_out('vfx_5_bug_fixes',C)
