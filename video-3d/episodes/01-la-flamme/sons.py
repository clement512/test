"""Musique et bruitages de « La flamme », placés à la seconde près."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "moteur"))
from son import *

bar=2.4
A=[(57,60,64),(53,57,60),(50,53,57),(52,56,59)]; B=[(53,57,60),(55,59,62),(48,52,55),(57,60,64)]; C=[(48,52,55),(55,59,62),(57,60,64),(53,57,60)]
b=0
while b*bar<D:
    t=b*bar;hope=37.9<=t+bar/2;low=21<t<30
    ch=(C if hope else A)[b%4]
    if t<49.3:
        for m in ch:put(mus,t,pad(m,bar+.9),.055 if not hope else .075)
        put(mus,t,pad(ch[0]-12,bar+.9),.08)
        pat=[0,1,2,1,2,1] if not hope else [0,2,1,2,0,2,1,2]
        if not low:
            for i,k in enumerate(pat):put(mus,t+i*bar/len(pat),bell(ch[k]+(24 if hope else 12)),.09 if not hope else .085,(-.4,.4)[i%2])
        else:put(mus,t,bell(ch[2]+12,3),.09)
    b+=1
# final plucks on the reveal
for i,m in enumerate((64,63,57)):put(mus,49.35+i*.17,bell(m,1.6),.2)
wind=noise(D,180,700)*(.6+.4*np.sin(2*np.pi*.11*np.arange(N)/SR));m=np.ones(N);a,c=int(3.35*SR),int(6.35*SR);m[a:c]=.08;m=np.convolve(m,np.ones(3000)/3000,'same')
put(fx,0,wind*m,.028)
for t in np.arange(.2,3.2,.449):step(t)
for t in np.arange(24,26.5,.24):step(t,.09)
for t in (41,41.3,42.2,42.5):step(t,.1)
for t in (3.35,6.35,9.65,14.8,29.15,42.95,45.9):whoosh(t)
# flame out
x=noise(.7,1500,9000);put(fx,7.1,x*np.exp(-np.arange(len(x))/SR*6),.13)
t=np.arange(int(1.2*SR))/SR;put(fx,7.15,np.sin(2*np.pi*(110-45*t)*t)*np.exp(-t*3),.3)
for k,q in enumerate((8.53,8.95,9.02,9.1,9.17,9.26)):
    t=np.arange(int(.12*SR))/SR;put(fx,q,(np.sin(2*np.pi*(420-k*35)*t)+.5*np.sin(2*np.pi*(1130-k*60)*t))*np.exp(-t*45),.22,(-.3,.3)[k%2])
# lantern latch, flame catching, chimes
for q in (31.9,32.2):
    t=np.arange(int(.08*SR))/SR;put(fx,q,np.sin(2*np.pi*2300*t)*np.exp(-t*70),.12)
x=noise(.6,300,2500);put(fx,37.75,x*np.hanning(len(x)),.2)
for i,m in enumerate((72,76,79,84,88)):put(fx,37.9+i*.07,bell(m,2.5),.11,(-.3,.3)[i%2])
for i in range(10):put(fx,43.1+i*.12,bell((72,74,76,79,81)[i%5]+12*(i//5),1.6),.07,(-.5,.5)[i%2])
for q in (17.3,):
    for k in range(4):
        t=np.arange(int(.05*SR))/SR;put(fx,q+k,np.sin(2*np.pi*(1500 if k%2 else 1200)*t)*np.exp(-t*90),.1)
finir()
