import torch,cv2,numpy as np,pickle,random,sys,time
from torch.utils.data import Dataset,DataLoader
from modele import Vue
sys.path.insert(0,'src'); T=512; EP=int(sys.argv[1]); IT=int(sys.argv[2])
D=pickle.load(open('jeu.pkl','rb')); TR=[d for d in D if not d['val']]
P=np.array([{'scouting':6,'battle':6,'ker':2,'5wy':1,'scouting+':1.6,'battle+':1.3,'ker+':1,'5wy+':.4}[d['src']] for d in TR]); P=P/P.sum()
M=np.array([.485,.456,.406],np.float32)*255; S=np.array([.229,.224,.225],np.float32)*255
class J(Dataset):
    def __len__(s): return IT*12
    def __getitem__(s,i):
        r=np.random.default_rng((i,int(time.time()*1e3)%2**31)); d=TR[r.choice(len(TR),p=P)]; im=cv2.imread(d['f']); H,W=im.shape[:2]
        z=float(np.exp(r.uniform(np.log(.6),np.log(1.5)))); fl=r.random()<.5; n=int(T/z)
        cx=r.uniform(W*.15,W*.85); cy=r.uniform(H*.1,H*.85); A=np.array([[z,0,T/2-cx*z],[0,z*r.uniform(.94,1.06),0]],np.float32); A[1,2]=T/2-cy*A[1,1]
        x=cv2.warpAffine(im,A,(T,T),flags=cv2.INTER_AREA if z<1 else cv2.INTER_LINEAR,borderValue=(0,0,0))
        if r.random()<.7: x=cv2.convertScaleAbs(x,alpha=r.uniform(.7,1.3),beta=r.uniform(-20,20))
        if r.random()<.4:
            h=cv2.cvtColor(x,cv2.COLOR_BGR2HSV).astype(np.int16); h[...,0]=(h[...,0]+r.integers(-8,9))%180; h[...,1]=(h[...,1]*r.uniform(.7,1.3)).clip(0,255); x=cv2.cvtColor(h.astype(np.uint8),cv2.COLOR_HSV2BGR)
        if r.random()<.3: q=r.uniform(.5,.9); x=cv2.resize(cv2.resize(x,None,fx=q,fy=q,interpolation=cv2.INTER_AREA),(T,T))
        if r.random()<.3: x=cv2.imdecode(cv2.imencode('.jpg',x,[1,int(r.integers(40,85))])[1],1)
        t=np.zeros((10,T//4,T//4),np.float32); m=np.ones_like(t)
        for c in range(10):
            if not d['ok'][c]: m[c]=0
        yy,xx=np.mgrid[:T//4,:T//4]
        for c,a,b,w,h in d['b']:
            u=(A[0,0]*(a+w/2)+A[0,2])/4; v=(A[1,1]*(b+h/2)+A[1,2])/4
            if not(-2<u<T//4+2 and -2<v<T//4+2): continue
            sg=max(1.,.09*(w+h)/2*z/4); g=np.exp(-((xx-u.round())**2+(yy-v.round())**2)/(2*sg*sg)); t[c]=np.maximum(t[c],g)
            if not d['ok'][c]: m[c][g>.3]=1
        if fl: x=x[:,::-1]; t=t[:,:,::-1]; m=m[:,:,::-1]
        return torch.from_numpy(((x[...,::-1].astype(np.float32)-M)/S).transpose(2,0,1).copy()),torch.from_numpy(t.copy()),torch.from_numpy(m.copy())
def perte(o,t,m):
    p=o.sigmoid().clamp(1e-4,1-1e-4); pos=(t>.999).float()
    l=-(pos*(1-p)**2*p.log()+(1-pos)*(1-t)**4*p**2*(1-p).log())*m; return l.sum()/pos.sum().clamp(min=1)
if __name__=='__main__':
    torch.set_num_threads(3); n=Vue()
    if len(sys.argv)>3: n.load_state_dict(torch.load(sys.argv[3]))  # reprise
    e=Vue(pre=False); e.load_state_dict(n.state_dict()); op=torch.optim.AdamW(n.parameters(),2e-3,weight_decay=1e-2)
    N=EP*IT; sc=torch.optim.lr_scheduler.OneCycleLR(op,2.5e-3,total_steps=N,pct_start=.1); k=0
    for ep in range(EP):
        t0=time.time(); s=0; n.train()
        for x,t,m in DataLoader(J(),12,num_workers=2,drop_last=True):
            x=x.to(memory_format=torch.channels_last); l=perte(n(x),t,m); op.zero_grad(); l.backward(); torch.nn.utils.clip_grad_norm_(n.parameters(),5); op.step(); sc.step(); s+=l.item(); k+=1
            q=min(.998,(1+k)/(10+k))
            with torch.no_grad():
                for a,b in zip(e.state_dict().values(),n.state_dict().values()): a.copy_(a*q+b*(1-q) if a.dtype.is_floating_point else b)
        torch.save(e.state_dict(),'vue.pt'); print(ep,round(s/IT,3),f'{time.time()-t0:.0f}s',flush=True)
