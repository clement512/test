"""Boîte à sons : instruments, bruitages, réverbération et export. Tout est synthétisé, aucun son extérieur."""
import json, os, sys, wave
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;ICI=os.path.dirname(os.path.abspath(sys.argv[0]));D=json.load(open(os.path.join(ICI,'episode.json')))['duree'];N=int(D*SR)
rng=np.random.default_rng(3);mus=np.zeros((N,2));fx=np.zeros((N,2))
def put(b,t,x,g=1,pan=0):
    i=int(t*SR);x=x[:max(0,N-i)];b[i:i+len(x),0]+=x*g*(1-max(0,pan));b[i:i+len(x),1]+=x*g*(1+min(0,pan))
f=lambda m:440*2**((m-69)/12)
def bell(m,d=2.2):
    t=np.arange(int(d*SR))/SR;q=f(m);return (np.sin(2*np.pi*q*t)*np.exp(-t*2.6)+.35*np.sin(2*np.pi*q*3.01*t)*np.exp(-t*7)+.12*np.sin(2*np.pi*q*6.2*t)*np.exp(-t*14))*np.minimum(1,t/.004)
def pad(m,d):
    t=np.arange(int(d*SR))/SR;x=sum(np.sin(2*np.pi*f(m)*(1+e)*t+k)+.3*np.sin(4*np.pi*f(m)*(1+e)*t) for k,e in enumerate((-.002,0,.0023)))/3
    return x*np.minimum(1,t/.7)*np.minimum(1,(d-t)/.9).clip(0)
def noise(d,lo,hi):return sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),rng.standard_normal(int(d*SR)))
def step(t,g=.12):
    d=.16;x=noise(d,900,5000)*np.exp(-np.arange(int(d*SR))/SR*28);put(fx,t,x,g,rng.uniform(-.3,.3))
def whoosh(t,g=.1,d=.35):
    n=int(d*SR);put(fx,t-d/2,noise(d,400,3000)*np.sin(np.pi*np.arange(n)/n)**2,g)
def save(n,x):
    w=wave.open(n,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((x.clip(-1,1)*32767).astype('<i2').tobytes());w.close()
def finir():
    # réverbération douce puis export
    ir=rng.standard_normal((int(1.6*SR),2))*np.exp(-np.arange(int(1.6*SR))/SR*3.6)[:,None];ir/=np.sqrt((ir**2).sum(0))
    for z,w in ((mus,.35),(fx,.2)):
        for c in (0,1):z[:,c]+=w*fftconvolve(z[:,c],ir[:,c])[:N]
    os.makedirs(sys.argv[1],exist_ok=True);save(os.path.join(sys.argv[1],'musique.wav'),mus);save(os.path.join(sys.argv[1],'bruitages.wav'),fx)
