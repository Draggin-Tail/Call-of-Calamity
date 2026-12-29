from eng import *
C=[]
def st(n,sub,who,wp=None,poses=((0,0),(250,3),(1300,0)),**k):return Cell(n,sub).unit('ally/'+who,X(2),True,poses,wp,**k)
x=X(2)
PV='fire/ground-flames'
C.append(st('Riposte Stance','Warrior: steel guard, blade glint','warrior').fx('holy/shield-bubble',x,GY+4,250,.62,STEEL,land=False,until=1500).fx('impacts/parry',x+16,MID,700,.72,STEEL))
C.append(st('Breaker Stance','Warrior: ember aura, shattering sparks','warrior').fx('b:wavy_purple:46',x,GY+6,250,1,ORG,land=False,until=1700,under=True).fx('impacts/parry',x,MID,560,.95,ORG))
C.append(st('Vanguard Stance','Warrior: blue wind, forward rush lines','warrior').fx('b:wavy_blue:44',x,GY+6,250,1,BLU,land=False,until=1700,under=True).fx('wind/wind-gust',x+8,MID,520,.8,BLU))
C.append(st('Reckless Stance','Berserker: roaring red flames','berserker','axe',((0,0),(250,4),(1400,0))).fx('b:wavy_purple:62',x,GY+8,250,1,RED,land=False,until=1800,under=True).fx('status/berserk',x,GY+4,350,.85,land=False,until=1800).fx('impacts/shockwave-ring',x,GY,340,.8,RED,under=True).shake(320,4))
C.append(st('Mantis Stance','Monk: coiled green rings, ready to strike','monk',None,((0,0),(250,4),(1400,0))).fx('b:electric_ring:42',x,MID,250,1,GRN,land=False,until=1500,under=True).fx('nature/leaf-storm',x,MID+6,420,.75,GRN))
C.append(st('Willow Stance','Monk: drifting leaves, soft wind','monk').fx('wind/updraft',x,GY+4,250,.85,TEAL,land=False,until=1700).fx('ambient/falling-leaves',x,MID-6,250,.55,land=False,until=2200).fx('nature/leaf-storm',x,MID+10,520,.95))
C.append(st('Fortify','Bulwark: stone skin, a barrier locks in','bulwark').fx('status/petrified',x,GY,420,.85).fx('scifi/energy-shield',x,GY+4,480,.62,STEEL,land=False,until=1700).fx('impacts/ground-slam',x,GY+2,420,.6,under=True).shake(420,4))
C.append(st('Barkskin','Warden: roots climb, bark and thorns','warden').fx('nature/vine-snare',x,GY+4,420,.95).fx('status/petrified',x,GY,560,.85,BROWN).fx('nature/thorn-wall',x,GY+8,700,.5))
C.append(st('Death Defiance','Blood Knight: blood paid, a dark halo','blood_knight').fx('impacts/blood-splat',x-4,MID,260,.32).fx('b:wavy_purple:50',x,GY+6,420,1,(150,10,30),land=False,until=1900,under=True).fx('holy/halo-crown',x,GY-88,560,.8,RED,land=False,until=2200))
C.append(st('Vanish','Rogue: a puff of smoke, and gone','rogue',al=lambda t:1 if t<380 else max(0,1-(t-380)/180) if t<1900 else min(1,(t-1900)/300)).fx('impacts/death-poof',x,MID+6,400,1.35,land=False,skip=70).fx('smoke/smoke-screen',x,GY+6,360,.5,(90,80,120),land=False))
C.append(st('Steady Aim','Marksman: the sight narrows and locks','marksman').fx('status/target-mark',x,MID,220,1.0,GOLD,land=False,until=640).fx('status/target-mark',x,MID,640,.7,GOLD,land=False,until=1040).fx('ui/treasure-glint',x+26,MID-6,1000,.8,land=False,rng=(0,9)).fx('impacts/shockwave-ring:solar',x,GY,1000,.6,under=True))
C.append(st('Poison Coat','Rogue: venom drips down the blade','rogue','dagger',((0,0),(250,5),(1500,0))).fx('melee/dagger-slash',x+36,MID+4,480,.8,GRN).fx('status/bleeding',x+36,MID+34,420,.8,GRN,land=False,until=1700).fx('ambient/magic-motes:venom',x+24,MID,400,.6,land=False,until=1600))
if __name__=='__main__':sheet_out('vfx_3_stances',C)
