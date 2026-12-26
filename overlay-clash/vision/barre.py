# Fabrique app/src/main/assets/barre.bin : portraits réduits à 16x16 + masque, comparés ensuite aux cartes de la barre d'armée.
import cv2,glob,os,re,json,struct,sys,numpy as np,urllib.request,urllib.parse
G=16; HAUT=11  # on ignore le bas du portrait : niveau et bouton d'engin de siège le recouvrent
def modeles(d='dl/ico'):
    M=[]
    for f in sorted(glob.glob(d+'/[0-9]*.png')):
        n=os.path.basename(f)[:-4]; i=int(re.match(r'\d+',n)[0]); im=cv2.imread(f,-1)
        if im.ndim==2: im=cv2.cvtColor(im,cv2.COLOR_GRAY2BGRA)
        if im.shape[2]==3: im=np.dstack([im,np.full(im.shape[:2],255,np.uint8)])
        h,w=im.shape[:2]
        if n.endswith('h'): im=im[int(.32*w):int(.32*w)+w]   # portrait entier de héros : même cadrage que les troupes
        elif h<w: im=cv2.copyMakeBorder(im,w-h,0,0,0,cv2.BORDER_CONSTANT,value=(0,)*4)
        else: im=im[h-w:]
        a=im[...,3:].astype(np.float32)/255; p=cv2.resize(im[...,:3]*a,(G,G),interpolation=cv2.INTER_AREA); a=cv2.resize(a,(G,G),interpolation=cv2.INTER_AREA)
        m=(a>.85).astype(np.float32); p=p/np.maximum(a,.01)[...,None]
        m[HAUT:]=0; m[0]=0; m[:,0]=0; m[:,-1]=0
        if i>=28000000: m[:6,:7]=0   # pastille du familier
        M.append((i,n,p[...,::-1].copy(),m))
    return M
def ecrire(M,f):
    with open(f,'wb') as o:
        o.write(bytes([len(M)]))
        for i,_,p,m in M: o.write(struct.pack('>i',i)); o.write(np.dstack([p[:HAUT].clip(0,255),m[:HAUT]*255]).astype(np.uint8).tobytes())
SIEGES={4000051,4000052,4000062,4000075,4000087,4000091,4000092,4000135,4000188}
if __name__=='__main__':
    M=modeles()
    for i,n,p,m in list(M):   # au repérage, un « ! » cache le milieu des engins de siège
        m=m.copy(); m[:,6:11]=0
        if i in SIEGES and m.sum()>30: M.append((i,n+'!',p,m))
    ecrire(M,sys.argv[1])
