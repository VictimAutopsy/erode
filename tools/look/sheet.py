# sheet.py OUT.jpg cols tileW name...   (names in out/pics without .jpg; the sheet goes to out/)
import sys,os
from PIL import Image,ImageDraw
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out','')
out,c,tw,*n=sys.argv[1:];c=int(c);tw=int(tw);ims=[Image.open(S+'pics/'+k+'.jpg') for k in n];th=max(round(tw*i.height/i.width) for i in ims);r=(len(ims)+c-1)//c
o=Image.new('RGB',(c*tw,r*th))
for i,m in enumerate(ims):
    m=m.resize((tw,round(tw*m.height/m.width)),Image.LANCZOS);d=ImageDraw.Draw(m);d.rectangle((0,0,9+7*len(n[i]),14),fill=(0,0,0));d.text((4,2),n[i],fill=(255,255,255));o.paste(m,(i%c*tw,i//c*th))
o.save(S+out,quality=88)
