"""Rebuild the compact atlas from public Natural Earth and Mapzen terrain data."""
import json, math, pathlib, subprocess
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1]
CACHE=ROOT/'.cache'; CACHE.mkdir(exist_ok=True)
def fetch(url,name):
 p=CACHE/name
 if not p.exists():
  subprocess.run(["curl","--fail","--location","--silent","--show-error","--max-time","60",url,"-o",str(p)],check=True)
 return p
base='https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/'
def dataset(name):
 p=pathlib.Path('/tmp/ne-'+name+'.json')
 if not p.exists():p=fetch(base+{'countries':'ne_10m_admin_0_countries','cities':'ne_10m_populated_places','rivers':'ne_10m_rivers_lake_centerlines'}[name]+'.geojson',name+'.json')
 return json.loads(p.read_text())['features']
def ring_contains(x,y,ring):
 hit=False
 for a,b in zip(ring,ring[1:]+ring[:1]):
  if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:hit=not hit
 return hit
def contains(x,y,g):
 ps=g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]
 return any(ring_contains(x,y,p[0]) and not any(ring_contains(x,y,h) for h in p[1:]) for p in ps)
def project(lon,lat):return [(lon-18)*79.9,(46.5-lat)*111.2]
features=dataset('countries'); countries=[]
for f in features:
 p=f['properties']
 if p['ADMIN'] in ['Republic of Serbia','Serbia','Kosovo','Romania','Bulgaria','Hungary','Croatia','Bosnia and Herzegovina','Montenegro','Macedonia','North Macedonia','Albania']:
  countries.append({'name':p['ADMIN'],'geometry':f['geometry']})
serbia=next(f for f in countries if f['name'] in ['Serbia','Republic of Serbia']);kosovo=next(f for f in countries if f['name']=='Kosovo')
tiles={}
def elevation(lon,lat):
 z=7;n=2**z; tx=(lon+180)/360*n;ty=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
 x,y=int(tx),int(ty)
 if (x,y) not in tiles:
  p=fetch(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',f'{z}-{x}-{y}.png')
  tiles[x,y]=Image.open(p).convert('RGB')
 r,g,b=tiles[x,y].getpixel((int((tx-x)*256),int((ty-y)*256)))
 return round(r*256+g+b/256-32768)
R=4;cols=64;rows=89;cells=[]
for row in range(rows):
 for col in range(cols):
  x=math.sqrt(3)*R*(col+.5*(row%2));y=1.5*R*row;lon=18+x/79.9;lat=46.5-y/111.2
  own=1 if contains(lon,lat,serbia['geometry']) else 2 if contains(lon,lat,kosovo['geometry']) else 0
  cells.append({'e':elevation(lon,lat),'o':own})
cities=[]
for f in dataset('cities'):
 p=f['properties'];lon,lat=f['geometry']['coordinates']
 if p['ADM0NAME']=='Serbia':cities.append({'name':p['NAME'],'lon':lon,'lat':lat,'population':p['POP_MAX'],'source':'Natural Earth POP_MAX; mixed historical vintages, not 2022 census','kind':'city'})
# Additional geographic anchors; no unverified statistical values.
for name,lon,lat in [('Užice',19.8488,43.8556),('Kraljevo',20.687,43.724),('Novi Pazar',20.512,43.137),('Valjevo',19.884,44.275),('Sombor',19.112,45.774),('Šabac',19.693,44.748),('Smederevo',20.927,44.664),('Požarevac',21.187,44.621),('Bor',22.099,44.074),('Zaječar',22.278,43.904),('Leskovac',21.947,42.998),('Vranje',21.9,42.55),('Pirot',22.586,43.154),('Kruševac',21.333,43.58),('Kikinda',20.465,45.829),('Vršac',21.304,45.12),('Sremska Mitrovica',19.612,44.977),('Jagodina',21.258,43.977)]:
 cities.append({'name':name,'lon':lon,'lat':lat,'population':None,'source':'Manually curated approximate city-center coordinates','kind':'city'})
rivers=[]
for f in dataset('rivers'):
 g=f['geometry']; lines=g['coordinates'] if g['type']=='MultiLineString' else [g['coordinates']]
 for line in lines:
  chunk=[]
  for p in line:
   if 17.8<p[0]<23.7 and 41.6<p[1]<46.6:chunk.append(p[:2])
   elif chunk:
    if len(chunk)>1:rivers.append({'name':f['properties'].get('name'), 'points':chunk})
    chunk=[]
  if len(chunk)>1:rivers.append({'name':f['properties'].get('name'),'points':chunk})
wonders=[{'name':'Studenica Monastery','lon':20.531,'lat':43.487,'kind':'wonder','tag':'UNESCO · 1986','description':'A medieval monastery whose marble churches preserve outstanding Byzantine frescoes.','url':'https://whc.unesco.org/en/list/389/'},{'name':'Gamzigrad–Romuliana','lon':22.186,'lat':43.899,'kind':'wonder','tag':'UNESCO · 2007','description':'The fortified Roman imperial palace and memorial complex of Emperor Galerius.','url':'https://whc.unesco.org/en/list/1253/'},{'name':'Stari Ras and Sopoćani','lon':20.373,'lat':43.119,'kind':'wonder','tag':'UNESCO · 1979','description':'A group of medieval monuments illustrating the early history and art of the Serbian state. Coordinates mark Sopoćani.','url':'https://whc.unesco.org/en/list/96/'}]
marine=json.loads(fetch(base+'ne_10m_geography_marine_polys.geojson','marine-polygons.json').read_text())['features']
adriatic=next(f['geometry'] for f in marine if f['properties']['name']=='Adriatic Sea')
result={'adriatic':adriatic,'grid':{'radius':R,'cols':cols,'rows':rows},'projection':{'origin':[18,46.5],'kmPerDegree':[79.9,111.2]},'cells':cells,'countries':countries,'rivers':rivers,'cities':cities,'wonders':wonders,'metadata':{'built':'2026-12-11','elevation':'Mapzen Terrarium z7, one pixel sample per hex center; not mean elevation','boundaries':'Natural Earth geometry. The solid outer line follows the territory claimed by Serbia, including Kosovo and Metohija. The shared boundary is dashed. Kosovo declared independence in 2008 and its status is disputed.','terrain':'ESA WorldCover 2021 v200 classifies land cover. Mapzen Terrarium elevations supply relief. Game pieces are schematic.','population':'Natural Earth POP_MAX mixed historical vintages. Not comparable to current municipal census totals.'}}
(ROOT/'dist/data/atlas.json').write_text(json.dumps(result,separators=(',',':'),ensure_ascii=False))
print(f'Built {len(cells)} hexes, {sum(c["o"]==1 for c in cells)} Serbia hexes, {len(cities)} cities, {len(rivers)} river segments')
