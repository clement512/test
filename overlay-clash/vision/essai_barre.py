# Barres fabriquées avec toutes les unités, pour mesurer la reconnaissance (test BarreTest, variables BARRES et NOMBRES).
# Avec un fichier de police en argument, chaque carte porte « x12 » et la taille va jusqu'à celle des grandes barres de téléphone.
import cv2,numpy as np,random,os,glob,sys
from PIL import Image,ImageDraw,ImageFont
P=sys.argv[1] if len(sys.argv)>1 else None; D='syn2' if P else 'syn'; os.makedirs(D,exist_ok=True)
from noms import N
from barre import SIEGES
random.seed(2)
def cart(i,w):
    k='Hero' if i>=28000000 else 'Spell' if i>=26000000 else 'Squad' if i>=4000197 else 'Super_Troop' if N[i].startswith('Super') or i in(4000055,4000057,4000058,4000063) else 'Troop'
    bg=cv2.resize(cv2.imread(f'dl/ico/bg_{k}.png',-1),(160,212)); c=bg[...,:3].copy()
    s=[s for s in(f'{i}h',f'{i}',f'{i}i') if os.path.exists(f'dl/ico/{s}.png')][0]; a=cv2.imread(f'dl/ico/{s}.png',-1)
    if a.shape[2]==3: a=np.dstack([a,np.full(a.shape[:2],255,np.uint8)])
    h=int(160*a.shape[0]/a.shape[1]); a=cv2.resize(a,(160,h),interpolation=cv2.INTER_AREA)[:210]; h=a.shape[0]; y=212-h if s[-1]!='h' else 0
    al=a[...,3:]/255.; c[y:y+h]=(a[...,:3]*al+c[y:y+h]*(1-al)).astype(np.uint8)
    c=c.copy(); cv2.rectangle(c,(8,165),(58,203),(40,40,40),-1); cv2.putText(c,'12',(14,195),0,.9,(255,)*3,3)
    if P and k!='Hero' and i not in SIEGES:
        m=Image.fromarray(c); ImageDraw.Draw(m).text((156,3),'x12',font=ImageFont.truetype(P,40),fill=(255,)*3,stroke_width=4,stroke_fill=(0,)*3,anchor='rt'); c=np.array(m)
    return cv2.resize(c,(w,int(w*212/160)),interpolation=cv2.INTER_AREA)
ids=[i for i in N if any(os.path.exists(f'dl/ico/{i}{s}.png') for s in('','h','i'))]; print(len(ids),'unités'); rest=[]
for f in glob.glob(D+'/*'): os.remove(f)
F=[cv2.imread(f) for f in sorted(glob.glob('ppm/scouting*'))]
for f in range(36):
    if len(rest)<9: rest+=random.sample(ids,len(ids))
    A=random.choice([(1280,576),(1280,591),(1280,720),(1280,640)]); s=random.uniform(.09,.2 if P else .135); w=int(s*A[1]); im=cv2.resize(F[f%10],A)
    t=im[int(A[1]*.2):int(A[1]*.2)+A[1]-int(A[1]*.83)]; im[int(A[1]*.83):]=(t*.45).astype(np.uint8)
    x=random.randint(20,120); y=A[1]-int(w*212/160)-random.randint(3,12); L=[]
    while len(L)<9 and x+w<A[0]:
        i=rest.pop(0); c=cart(i,w); im[y:y+c.shape[0],x:x+w]=c; x+=w+int(w*random.choice([.1,.1,.25])); L.append(i)
    im=cv2.GaussianBlur(im,(3,3),.6); cv2.imwrite(f'{D}/{f:02d}_{"-".join(map(str,L))}.ppm',im)
