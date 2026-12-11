"""Join verified RZS Table 4 annual-average estimates to mapped city points.
Source: https://publikacije.stat.gov.rs/G2023/HtmlE/G20231179.html
Published 2023-07-03. Transcribed from the published HTML table, retrieved 2026-12-11.
These are estimates for administrative city areas, NOT census settlement counts.
"""
import csv,json,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
p=root/'dist/data/atlas.json';data=json.loads(p.read_text())
rows={r['name']:r for r in csv.DictReader((root/'data/rzs-population-2022.csv').open())}
# Complete the administrative-city roster using the corresponding GeoNames seats.
settlements=json.loads((root/'dist/data/settlements.json').read_text())
existing={c['name'] for c in data['cities']}
for name,gazetteer_id in [('Pančevo','787237'),('Loznica','3196153'),('Prokuplje','786690')]:
 if name in existing: continue
 seat=next(s for s in settlements if s['id']==gazetteer_id and s['name']==name)
 data['cities'].append({'name':name,'kind':'city','lon':seat['lon'],'lat':seat['lat'],'locationSource':seat['url']})
if {c['name'] for c in data['cities']}!=set(rows):
 raise ValueError('City points and RZS city roster differ')
for c in data['cities']:
 r=rows[c['name']]
 c.update({k:int(r[k]) for k in ['population','men','women']})
 assert c['men']+c['women']==c['population'],c['name']
 c['source']='RZS · 2022 annual-average estimate · administrative city area'
 c['sourceRow']=r['source_row'];c['year']=2022
 c['sourceUrl']='https://publikacije.stat.gov.rs/G2023/HtmlE/G20231179.html'
 c['populationUnit']='Administrative city area, including surrounding settlements'
data['metadata']['population']='RZS release G20231179, Table 4: 2022 annual-average population estimates, administrative city areas. National header separately shows the final 2022 census total.'
p.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=False))
print(f'Joined {len(rows)} RZS records; all sex totals reconcile.')
