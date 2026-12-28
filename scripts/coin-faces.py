'''Strikes the faces of the coin in Coin Cards: src/arch/assets/coin-heads, -tails and -rays.webp.

    pip install opencv-python-headless pillow fonttools brotli
    python3 scripts/coin-faces.py

Each is a height map worked out here (rays, letters, ring, words, beads, rim) and saved as
its slopes in red and green and how deep each place lies in blue. The words round the edge
are at the bottom of this file.'''
import tempfile
from pathlib import Path
import cv2,numpy as np
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from PIL import Image,ImageDraw,ImageFont
R=str(Path(__file__).resolve().parent.parent)+'/'
TMP=Path(tempfile.mkdtemp())
t=TTFont(R+'src/fonts/google-sans-normal-latin.woff2'); t.flavor=None
if 'fvar' in t: t=instancer.instantiateVariableFont(t,{a.axisTag:(600 if a.axisTag=='wght' else a.defaultValue) for a in t['fvar'].axes})
t.save(TMP/'gs.ttf')
p=TTFont(R+'src/fonts/playfair-display-500-italic-latin.woff2'); p.flavor=None; p.save(TMP/'pf.ttf')
n=3072; k=.492*n/.975          # px per coin radius
yy,xx=np.mgrid[0:n,0:n].astype(np.float32); x=(xx+.5-n/2)/k; y=(yy+.5-n/2)/k; r=np.hypot(x,y); th=np.arctan2(y,x)
sm=lambda a,b,v:(lambda q:q*q*(3-2*q))(np.clip((v-a)/(b-a),0,1))
def dist(mask): return cv2.distanceTransform((mask>127).astype(np.uint8),cv2.DIST_L2,5)/k
first_up=True
def legend(words,rad,cap):
  im=Image.new('L',(n,n)); fs=int(cap*k/.7); f=ImageFont.truetype(str(TMP/'gs.ttf'),fs); w=[f.getlength(c)/k for c in words]; gap=(2*np.pi*rad-sum(w))/len(words); a=-np.pi/2-(2*np.pi-gap/rad)/2+np.pi*0
  first=words.index('*') if first_up else 0; a=-np.pi/2-(sum(w[:first])+gap*first)/2/rad if first else -np.pi/2-np.pi+gap/rad/2
  for c,cw in zip(words,w):
    m=a+cw/2/rad; g=Image.new('L',(fs*2,fs*2)); d=ImageDraw.Draw(g)
    if c=='*': d.polygon([(fs+ (fs*.3 if i%2==0 else fs*.12)*np.cos(i*np.pi/4),fs+(fs*.3 if i%2==0 else fs*.12)*np.sin(i*np.pi/4)) for i in range(8)],fill=255)
    else: d.text((fs,fs+cap*k/2),c,font=f,fill=255,anchor='ms')
    g=g.rotate(-np.degrees(m+np.pi/2),resample=Image.BICUBIC); px=n/2+rad*k*np.cos(m)-fs; py=n/2+rad*k*np.sin(m)-fs
    im.paste(255,(int(round(px)),int(round(py))),g); a+=(cw+gap)/rad
  return np.array(im)
def word(s,width,dy=0):
  f=ImageFont.truetype(str(TMP/'pf.ttf'),1000); bb=f.getbbox(s); f=ImageFont.truetype(str(TMP/'pf.ttf'),int(1000*width*k/(bb[2]-bb[0]))); im=Image.new('L',(n,n)); d=ImageDraw.Draw(im); bb=d.textbbox((0,0),s,font=f)
  d.text((n/2-(bb[0]+bb[2])/2,n/2-(bb[1]+bb[3])/2+dy*k),s,font=f,fill=255); return np.array(im)
def strike(name,big,width,words,rays,dy=0):
  h=np.zeros((n,n),np.float32)
  letters=word(big,width,dy) if big else np.zeros((n,n),np.uint8); d=dist(letters); away=dist(255-letters) if big else np.ones((n,n),np.float32)
  # rays from the middle, dying away round the letters
  saw=np.abs(((th/(2*np.pi)*rays)%1)*2-1); fine=np.abs(((th/(2*np.pi)*rays*3)%1)*2-1)
  h+=(saw*.75+fine*.25)*.020*np.clip(r/.66,0,1)*sm(.02,.10,r)*(1-sm(.655,.665,r))*sm(.004,.05,away)
  h+=np.minimum(d,.034)*1.15                                # chiselled to a ridge
  h+=.012*(sm(.665,.673,r)-sm(.687,.695,r))                 # the ring
  leg=dist(legend(words,.775,.088)); h+=.016*sm(0,.011,leg)
  a=(th/(2*np.pi)*132)%1; bx=(a-.5)*2*np.pi/132*.878; b=np.hypot(bx,r-.878); h+=np.sqrt(np.clip(.0165**2-b*b,0,None))*1.1      # beads
  h+=.030*sm(.905,.925,r)-.012*sm(.955,.975,r)               # the rim
  h=cv2.GaussianBlur(h,(0,0),2.2)
  gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*k; gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*k
  low=cv2.GaussianBlur(h,(0,0),.02*k)-h
  o=np.stack([.5+.5*np.clip(gx/1.4,-1,1),.5+.5*np.clip(gy/1.4,-1,1),np.clip(.5-low*22,0,1)],2)
  o=cv2.resize(o,(2048,2048),interpolation=cv2.INTER_AREA); Image.fromarray((o*255).round().astype(np.uint8)).save(R+f'src/arch/assets/{name}.webp',quality=82,method=6); return cv2.resize(o,(700,700),interpolation=cv2.INTER_AREA)
A=strike('coin-heads','PG',1.06,'PRATHAMESH GAIKWAD * MADE TO BE PLAYED WITH * ',48)
B=strike('coin-tails','Play',1.10,'PULL IT * SPIN IT * THROW IT * TOSS IT AGAIN * ',48,.03)
C=strike('coin-rays','',1,'PRATHAMESH GAIKWAD * MADE TO BE PLAYED WITH * ',48)
strike('coin-26','26',1.12,'TWENTY TWENTY-SIX * THAT WAS THAT * ',48)
strike('coin-27','27',1.10,'TWENTY TWENTY-SEVEN * HERE WE GO * ',48,.02)
