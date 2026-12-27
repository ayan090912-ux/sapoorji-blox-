"""Tileable albedo/relief sources created from a deterministic seed; 1 UV = one repeat."""
from PIL import Image,ImageDraw
import numpy as np
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'data'
rng=np.random.default_rng(148)
S=512
def grain(color,m):
 a=np.zeros((S,S),float)
 for k,w in [(8,.34),(64,.21),(256,.3),(512,.61)]:
  r=Image.fromarray(rng.normal(128,30,(k,k)).astype('uint8')).resize((S,S),Image.Resampling.BICUBIC)
  a+=(np.asarray(r)*1.-128)*w
 return Image.fromarray(np.uint8(np.clip(np.array(color)[None,None,:]+a[:,:,None]*m,0,255)))
for name,c,m,w,h in [('paving',(188,178,158),.48,8,16),('cement',(188,185,176),.45,4,4),('bitumen',(69,73,74),.6,0,0),('meadow',(113,132,68),.72,0,0),('lime',(234,222,198),.27,3,1)]:
 im=grain(c,m);d=ImageDraw.Draw(im,'RGBA')
 if w:
  u,v=S/w,S/h
  for i in range(-1,w+1):
   for j in range(h):
    x=(i+(.5 if j%2 and h==16 else 0))*u;y=j*v
    d.rectangle((x,y,x+u,y+v),fill=(*([int(rng.choice([20,255]))]*3),int(rng.integers(1,24))),outline=(35,33,33,80),width=1)
    d.line((x+1,y+1,x+u-1,y+1),fill=(255,255,255,100))
 if name=='lime':
  for i in range(480):
   x=int(rng.random()*512);d.line((x,511,x,511-rng.exponential(34)),fill=(64,47,27,int(rng.integers(2,24))))
 im.save(out/(name+'.jpg'),quality=91)
im=grain((34,54,78),.19);d=ImageDraw.Draw(im,'RGBA')
for i in range(8):
 for j in range(12):
  x=i*64;y=j*512/12;d.rectangle((x,y,x+64,y+512/12),fill=(50,82,130,int(rng.random()*100)),outline=(204,219,239,115))
  d.line((x+32,y,x+32,y+42),fill=(230,240,255,80))
d.rectangle((0,0,511,511),outline='#b3b6b4',width=8);im.save(out/'pv.jpg',quality=95)
