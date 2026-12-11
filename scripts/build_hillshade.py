"""Shade the WorldCover terrain with the same Mapzen Terrarium tiles as the hex elevations."""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
data = root / 'dist/data'
meta = json.loads((data/'landcover.json').read_text())
west,south,east,north = meta['bounds']
width,height = meta['overview']['width'],meta['overview']['height']
lons = west+(np.arange(width)+.5)*(east-west)/width
lats = north-(np.arange(height)+.5)*(north-south)/height
x = (lons+180)/360*32768 - .5
y = (1-np.arcsinh(np.tan(np.deg2rad(lats)))/np.pi)*16384 - .5
tx,ty = int(x.min()//256),int(y.min()//256)
nx,ny = int(x.max()//256)+1-tx,int(y.max()//256)+1-ty
dem = np.zeros((ny*256,nx*256),dtype='float32')
for j in range(ny):
    for i in range(nx):
        rgb=np.array(Image.open(root/f'.cache/7-{tx+i}-{ty+j}.png').convert('RGB'),dtype='float32')
        dem[j*256:(j+1)*256,i*256:(i+1)*256]=rgb[:,:,0]*256+rgb[:,:,1]+rgb[:,:,2]/256-32768
x-=tx*256
y-=ty*256
ix,iy=x.astype(int),y.astype(int)
fx,fy=x-ix,(y-iy)[:,None]
tops=dem[iy[:,None],ix]*(1-fx)+dem[iy[:,None],ix+1]*fx
bottoms=dem[iy[:,None]+1,ix]*(1-fx)+dem[iy[:,None]+1,ix+1]*fx
heights=tops*(1-fy)+bottoms*fy
dy,dx=np.gradient(heights)
slope=dx/(111200*np.cos(np.deg2rad(lats))[:,None]*(east-west)/width)+dy/(111200*(north-south)/height)
alpha=np.clip(abs(slope)*270,0,105).astype('uint8')
mask=Image.new('L',(width,height))
draw=ImageDraw.Draw(mask)
for country in json.loads((data/'atlas.json').read_text())['countries']:
    if country['name'] not in ('Republic of Serbia','Kosovo'): continue
    for i,ring in enumerate(country['geometry']['coordinates']):
        draw.polygon([((a-west)*width/(east-west),(north-b)*height/(north-south)) for a,b in ring],fill=0 if i else 255)
rgba=np.empty((height,width,4),dtype=np.uint8)
rgba[:,:,:3]=np.where((slope>0)[:,:,None],[255,251,221],[32,49,47])
rgba[:,:,3]=np.minimum(alpha,np.asarray(mask))
Image.fromarray(rgba).save(data/'terrain-shade.png',optimize=True)
