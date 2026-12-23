# the same parts of several pictures side by side: crops.py out.jpg W "x,y,share;…" file[:how] …   how: stretch = plain bilinear to the first size
import sys
from PIL import Image
out,W,R=sys.argv[1],int(sys.argv[2]),[tuple(map(float,r.split(','))) for r in sys.argv[3].split(';')]
A=[Image.open(f.split(':')[0]).convert('RGB') for f in sys.argv[4:]];H=int(W*.6);im=Image.new('RGB',(W*len(A),H*len(R)))
for j,(x,y,s) in enumerate(R):
    for i,a in enumerate(A):
        w,h=a.size;cw=w*s;ch=cw*.6;b=(x*w-cw/2,y*h-ch/2,x*w+cw/2,y*h+ch/2);im.paste(a.resize((W,H),Image.BILINEAR if cw<W else Image.LANCZOS,box=b),(i*W,j*H))
im.save(out,quality=92);print(out,im.size)
