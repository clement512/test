import torch,cv2,numpy as np,pickle,sys
from modele import Vue
C=['hdv','da','inferno','arcx','aigle','catapulte','monolithe','souffleur','chateau','autre']; M=np.array([.485,.456,.406],np.float32)*255; S=np.array([.229,.224,.225],np.float32)*255
def net(p='vue.pt'):
    n=Vue(pre=False); n.load_state_dict(torch.load(p)); return n.eval()
def voir(n,im):
    H,W=im.shape[:2]; h=(H+31)//32*32; w=(W+31)//32*32; x=np.zeros((h,w,3),np.uint8); x[:H,:W]=im
    with torch.no_grad(): p=n(torch.from_numpy(((x[...,::-1].astype(np.float32)-M)/S).transpose(2,0,1)[None].copy())).sigmoid()
    q=torch.nn.functional.max_pool2d(p,5,1,2); return [(int(c),float(p[0,c,y,z]),z*4+2,y*4+2) for c,y,z in ((p==q)&(p>.1))[0].nonzero().tolist()]
if __name__=='__main__':
    n=net(); D=[d for d in pickle.load(open('jeu.pkl','rb')) if d['val']]
    for g in(('scouting',),('battle',),('ker',),('5wy',)):
        R={c:[] for c in range(10)}; N=[0]*10
        for d in D:
            if d['src'] not in g: continue
            P=voir(n,cv2.imread(d['f']))
            for c in range(10):
                if not d['ok'][c]: continue
                B=[b for b in d['b'] if b[0]==c]; N[c]+=len(B); pris=set()
                for q in sorted([p for p in P if p[0]==c],key=lambda p:-p[1]):
                    j=[i for i,b in enumerate(B) if i not in pris and abs(q[2]-b[1]-b[3]/2)<max(10,b[3]*.45) and abs(q[3]-b[2]-b[4]/2)<max(10,b[4]*.45)]
                    if j: pris.add(j[0])
                    R[c].append((q[1],bool(j)))
        print('==',g[0]); 
        for c in range(10):
            if N[c]:
                o=[]
                for s in(.25,.35,.45):
                    v=[b for a,b in R[c] if a>s]; o.append(f'{s}: R{sum(v)/N[c]:.2f} P{sum(v)/max(1,len(v)):.2f}')
                print(f'{C[c]:10}{N[c]:4}',' | '.join(o))
