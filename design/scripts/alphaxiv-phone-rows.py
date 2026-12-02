# Finds rows of text/ink in a region of an alphaXiv phone screenshot and prints them in CSS px.
#   python3 design/scripts/alphaxiv-phone-rows.py <name> x0 x1 y0 y1 [#bgcolour]   (coords in image px)
import sys,os
from PIL import Image
f,x0,x1,y0,y1=sys.argv[1],*map(int,sys.argv[2:6])
bg=tuple(int(sys.argv[6][i:i+2],16) for i in (1,3,5)) if len(sys.argv)>6 else None
im=Image.open(os.path.join(os.path.dirname(__file__),'..','screenshots','refs','alphaxiv','phone',f+'.png')).convert('RGB'); px=im.load()
K=im.size[0]/(440 if im.size[0]<im.size[1] else 956)  # image px per CSS px
if not bg: bg=px[x1-2,y0]
def ink(x,y):
    p=px[x,y]; return sum(abs(p[i]-bg[i]) for i in range(3))>60
runs=[];cur=None
for y in range(y0,y1):
    xs=[x for x in range(x0,x1) if ink(x,y)]
    if xs:
        if cur is None: cur=[y,y,min(xs),max(xs)]
        else: cur[1]=y;cur[2]=min(cur[2],min(xs));cur[3]=max(cur[3],max(xs))
    elif cur: runs.append(cur);cur=None
if cur: runs.append(cur)
for a,b,l,r in runs: print(f'y {a/K:6.1f}-{b/K:6.1f}  h {(b-a+1)/K:5.1f}  x {l/K:6.1f}-{r/K:6.1f}')
