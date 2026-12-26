# Met les trois jeux au même format : image + liste (classe, x, y, w, h) + classes annotées, puis fabrique des variantes avec d'autres niveaux.
import json,glob,os,random,cv2,numpy as np,pickle,re
from multiprocessing import Pool
C=['hdv','da','inferno','arcx','aigle','catapulte','monolithe','souffleur','chateau','autre']
NIH={'Town Hall':0,'Air Defense':1,'Inferno Tower':2,'X-Bow':3,'Eagle Artillery':4,'Scattershot':5,'Monolith':6,'Air Sweeper':7,'Clan Castle':8}
KER={'th13':0,'ad':1,'inferno':2,'xbow':3,'eagle':4,'scattershot':5,'airsweeper':7,'clancastle':8,'canon':9,'mortar':9,'bombtower':9,'wizztower':9}
TUILES={0:4,1:3,2:2,3:3,4:4,5:3,6:3,7:2,8:3,9:3}
SPR={0:'Town Hall',1:'Air Defense',2:'Inferno Tower',3:'X-Bow',4:'Eagle Artillery',5:'Scattershot',6:'Monolith',7:'Air Sweeper',8:'Clan Castle'}
AUT={'Wizard Tower':3,'Archer Tower':3,'Cannon':3,'Mortar':3,'Bomb Tower':2,'Hidden Tesla':2,'Elixir Storage':3,'Gold Storage':3,'Laboratory':3,'Firespitter':3,'Spiky Tower':3,'Firecracker Tower':3,'Ricochet Cannon':3,'Multi-Archer Tower':3}
def reels():
    L=[]
    for s in('scouting','battle'):
        d=f'dl/nih/{s}/1121x978/'; c=json.load(open(d+'annotations.json')); n={x['id']:x['name'] for x in c['categories']}
        A={}
        for a in c['annotations']: A.setdefault(a['image_id'],[]).append(a)
        for k,i in enumerate(sorted(c['images'],key=lambda i:i['file_name'])):
            b=[]
            for a in A[i['id']]:
                p=n[a['category_id']].split('/')
                if p[0]!='building' or 'destroyed' in p or p[1] in('Wall','upgrading'): continue
                b.append((NIH.get(p[1],9),*a['bbox']))
            L.append(dict(f=glob.glob(d+'images/'+os.path.basename(i['file_name']))[0],b=b,ok=[1]*10,val=k>=7,src=s))
    for sp in('train','valid','test'):
        c=json.load(open(f'dl/ker/{sp}/_annotations.coco.json')); n={x['id']:x['name'] for x in c['categories']}; A={}
        for a in c['annotations']: A.setdefault(a['image_id'],[]).append(a)
        for i in c['images']:
            L.append(dict(f=f"dl/ker/{sp}/{i['file_name']}",b=[(KER[n[a['category_id']]],*a['bbox']) for a in A.get(i['id'],[]) if n[a['category_id']] in KER],ok=[1]*9+[0],val=sp!='train',src='ker'))
    for k,f in enumerate(sorted(glob.glob('dl/5wy/*.json'))):
        b=[]
        for q in json.load(open(f))['shapes']:
            p=np.array(q['points']); a,z=p.min(0),p.max(0); b.append((1,*a,*(z-a)))
        L.append(dict(f=f[:-4]+'png',b=b,ok=[0,1]+[0]*8,val=k>=40,src='5wy'))
    return L
def sprites():
    S={}
    for f in glob.glob('dl/spr/*.png'):
        n=os.path.basename(f)[:-4]
        for c,p in SPR.items():
            if n.startswith(p): S.setdefault((c,TUILES[c]),[]).append(f)
        for p,t in AUT.items():
            if re.match(re.escape(p)+r'\d',n): S.setdefault((9,t),[]).append(f)
    return S
def coupe(d):
    im=cv2.imread(d['f']); g=im.max(2)
    y=np.where((g>24).mean(1)>.05)[0]; x=np.where((g>24).mean(0)>.05)[0]; y0,y1,x0,x1=y[0],y[-1]+1,x[0],x[-1]+1
    im=im[y0:y1,x0:x1]; s=1280/im.shape[1]
    im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC)
    return im,[(c,(a-x0)*s,(b-y0)*s,w*s,h*s) for c,a,b,w,h in d['b']]
def colle(im,f,x,bas,w):
    s=cv2.imread(f,cv2.IMREAD_UNCHANGED)
    if s is None or s.ndim<3 or s.shape[2]!=4: return None
    ys,xs=np.where(s[...,3]>40)
    if len(ys)<20: return None
    s=s[ys.min():ys.max()+1,xs.min():xs.max()+1]; h=int(w*s.shape[0]/s.shape[1]); w=int(w)
    if w<6 or h<6 or h>3*w: return None
    s=cv2.resize(s,(w,h),interpolation=cv2.INTER_AREA); x0=int(x-w/2); y0=int(bas-h)
    if x0<0 or y0<0 or x0+w>im.shape[1] or y0+h>im.shape[0]: return None
    a=(s[...,3:]/255.).astype(np.float32); r=im[y0:y0+h,x0:x0+w]; r[:]=(s[...,:3]*a*random.uniform(.85,1.05)+r*(1-a)).clip(0,255); return (x0,y0,w,h)
def variante(arg):
    d,im,b,k,S=arg; random.seed(k*7919+hash(d['f'])%99991); im=im.copy(); o=[]
    ref=[w/TUILES[c] for c,_,_,w,_ in b if c in(1,8,5,3)]
    if not ref: return None
    tw=float(np.median(ref))
    for c,x,y,w,h in sorted(b,key=lambda q:q[2]+q[4]):
        t=max(2,min(4,round(w/tw))); ch=[q for q in S if q[1]==t]; r=None
        if random.random()<(.8 if c==0 else .5) and ch:
            nc=(0,4) if c==0 else random.choice(ch)
            if nc[0]==0 and c!=0: nc=(9,3)
            if d['src']=='5wy' and nc[0]!=1: nc=(1,3)
            m=np.zeros(im.shape[:2],np.uint8); cv2.ellipse(m,(int(x+w/2),int(y+h/2)),(int(w*.45),int(h*.48)),0,0,360,255,-1)
            X0,Y0,X1,Y1=max(0,int(x-9)),max(0,int(y-9)),int(x+w+9),int(y+h+9)
            sv=im[Y0:Y1,X0:X1].copy(); im[Y0:Y1,X0:X1]=cv2.inpaint(sv,m[Y0:Y1,X0:X1],3,cv2.INPAINT_TELEA)
            r=colle(im,random.choice(S[nc]),x+w/2,y+h,nc[1]*tw*random.uniform(.85,1.1))
            if r: o.append((nc[0],*r))
            else: im[Y0:Y1,X0:X1]=sv
        if not r: o.append((c,x,y,w,h))
    f=f'jeu/{abs(hash(d["f"]))%10**9}_{k}.jpg'; cv2.imwrite(f,im,[1,92]); return dict(f=f,b=o,ok=d['ok'],val=False,src=d['src']+'+')
if __name__=='__main__':
    os.makedirs('jeu',exist_ok=True); L=reels(); S=sprites(); print({k:len(v) for k,v in S.items()}); R=[]; J=[]
    for i,d in enumerate(L):
        im,b=coupe(d); f=f'jeu/r{i}.png'; cv2.imwrite(f,im); R.append({**d,'f':f,'b':b})
        if not d['val']: J+=[(d,im,b,k,S) for k in range({'ker':4,'5wy':3}.get(d['src'],36))]
    with Pool(4) as p: V=[v for v in p.map(variante,J,chunksize=8) if v]
    pickle.dump(R+V,open('jeu.pkl','wb')); print(len(R),len(V),sum(r['val'] for r in R))
    v=[x for x in V if x['src']!='ker+']; o=[]
    for d in (v[5],v[90],V[-3],[x for x in V if x['src']=='ker+'][7]):
        im=cv2.imread(d['f'])
        for c,x,y,w,h in d['b']:
            if c<9: cv2.rectangle(im,(int(x),int(y)),(int(x+w),int(y+h)),[(0,0,255),(255,255,0),(0,128,255),(255,0,255),(0,255,255),(255,0,0),(255,255,255),(0,255,0),(128,0,255)][c],2)
        o.append(cv2.resize(im,(900,600)))
    cv2.imwrite('m.png',np.vstack([np.hstack(o[:2]),np.hstack(o[2:])]))
