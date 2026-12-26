import torch,sys
from eval import net
class E(torch.nn.Module):
    def __init__(s,n):
        super().__init__(); s.n=n; s.register_buffer('m',torch.tensor([.485,.456,.406]).view(1,3,1,1)*255); s.register_buffer('d',torch.tensor([.229,.224,.225]).view(1,3,1,1)*255)
    def forward(s,x):
        p=s.n((x.permute(0,3,1,2).float()-s.m)/s.d).sigmoid(); return p*(torch.nn.functional.max_pool2d(p,5,1,2)==p)
torch.onnx.export(E(net()).eval(),torch.zeros(1,576,1280,3,dtype=torch.uint8),sys.argv[1],input_names=['image'],output_names=['centres'],dynamic_axes={'image':{1:'h',2:'l'},'centres':{2:'h4',3:'l4'}},opset_version=17,dynamo=False)
import onnxruntime as o,numpy as np,time,os
s=o.InferenceSession(sys.argv[1]); x=np.random.randint(0,255,(1,1120,1280,3),np.uint8); t=time.time(); r=s.run(None,{'image':x})[0]; print(r.shape,os.path.getsize(sys.argv[1])/1e6,'Mo',time.time()-t)
