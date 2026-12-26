import torch,torch.nn as nn,torch.nn.functional as F,timm
class Vue(nn.Module):
    """Carte de centres au quart de la taille : un canal par type de bâtiment."""
    def __init__(s,k=10,pre=True):
        super().__init__(); s.b=timm.create_model('mobilenetv4_conv_small.e2400_r224_in1k',pretrained=pre,features_only=True,out_indices=(1,2,3))
        d=48; s.l=nn.ModuleList([nn.Conv2d(c,d,1) for c in(32,64,96)])
        def bl(): return nn.Sequential(nn.Conv2d(d,d,5,padding=2,groups=d,bias=False),nn.BatchNorm2d(d),nn.Conv2d(d,d,1,bias=False),nn.BatchNorm2d(d),nn.ReLU())
        s.c=nn.ModuleList([bl(),bl(),bl()]); s.t=nn.Sequential(bl(),nn.Conv2d(d,k,1)); nn.init.constant_(s.t[1].bias,-4.)
    def forward(s,x):
        a,b,c=s.b(x); c=s.c[0](s.l[2](c)); b=s.c[1](s.l[1](b)+F.interpolate(c,scale_factor=2.,mode='nearest')); a=s.c[2](s.l[0](a)+F.interpolate(b,scale_factor=2.,mode='nearest')); return s.t(a)
