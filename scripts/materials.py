# /// script
# dependencies = ["numpy","pillow","scipy"]
# ///
"""Build leaf cards and periodic granite cobbles for the walk."""
from pathlib import Path
from PIL import Image
from scipy.ndimage import gaussian_filter
import numpy as np

out = Path('public/materials')
im = Image.open('art/folhas.png').convert('RGB').resize((512,512), Image.Resampling.LANCZOS)
rgb = np.array(im).astype(float)
alpha = np.clip((245-rgb[:,:,2]) * 2, 0, 255)
im.putalpha(Image.fromarray(alpha.astype('uint8')))
im.save(out/'leaves.webp', quality=86)
gold = np.stack([rgb[:,:,1] * 1.45, rgb[:,:,1]*1.04, rgb[:,:,2]*.5, alpha], axis=2)
Image.fromarray(np.clip(gold,0,255).astype('uint8')).save(out/'ipe.webp',quality=84)

# Build a wrapped, uneven running bond pattern with worn edges and joints.
rng = np.random.default_rng(1963)
N = 1024
def noise(s):
    n = gaussian_filter(rng.normal(size=(N,N)),s,mode='wrap')
    return n/n.std()
y,x = np.indices((N,N))/N
fine,mid,cloud = noise(.6),noise(2.4),noise(13)
y = y*16 + cloud*.025 + mid*.009
x = x*8 + np.floor(y)*.5 + noise(23)*.025+mid*.005
v,u = (np.floor(y).astype(int)%16,np.floor(x).astype(int)%8)
a,b = 1-abs(2*(x%1)-1), .5-abs(y%1-.5)
gap = np.minimum(a,b)-np.maximum(0,.115-a-b)*.6+fine*.008
t = np.clip((gap-.005)/.085,0,1)
chip = rng.uniform(.86,1.13,(16,8))[v,u]
h = gaussian_filter(.5*(1-(1-t)**2)+.25*chip+cloud*.034+mid*.022+fine*.013,.8,mode='wrap')
base = (.53+.47*np.sqrt(t))*(chip+fine*.09+mid*.07+cloud*.055)
nx,ny = [(np.roll(h,1,i)-np.roll(h,-1,i))*3 for i in (1,0)]
norm = np.stack([nx,-ny,np.ones_like(nx)],axis=2)
norm /= np.linalg.norm(norm,axis=2)[:,:,None]
for name, data in [('stone_base',base[:,:,None]*[156,141,124]), ('stone_normal',(norm+1)*127.5)]:
    Image.fromarray(np.clip(data,0,255).astype('uint8')).save(out/(name+'.webp'), quality=86)
