"""Normalize pinned Eurostat JSON-stat responses without losing provisional flags."""
import json,pathlib
root=pathlib.Path(__file__).resolve().parents[1]
series={}
configs=[('gdp','nama_10_gdp','CP_MEUR'),('growth','nama_10_gdp','CLV_PCH_PRE'),('per-capita','nama_10_pc','CP_EUR_HAB')]
for name,code,unit in configs:
 d=json.loads((root/f'data/eurostat-{name}.json').read_text())
 assert d['dimension']['geo']['category']['index']=={'RS':0}
 assert d['dimension']['unit']['category']['index']=={unit:0}
 assert d['dimension']['na_item']['category']['index']=={'B1GQ':0}
 assert all(n==1 for n in d['size'][:-1]) and d['id'][-1]=='time'
 records=[]
 for year,index in d['dimension']['time']['category']['index'].items():
  v=d['value'].get(str(index));flag=d.get('status',{}).get(str(index),'')
  if v is not None:records.append({'year':int(year),'value':v,'flag':flag,'status':d.get('extension',{}).get('status',{}).get('label',{}).get(flag,'')})
 series[name]={'code':code,'unit':unit,'updated':d['updated'],'records':sorted(records,key=lambda x:x['year']),'url':f'https://ec.europa.eu/eurostat/databrowser/view/{code}/default/table?lang=en','api':f'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{code}?lang=EN&geo=RS&na_item=B1GQ&unit={unit}&sinceTimePeriod=2022'}
p=root/'dist/data/atlas.json';atlas=json.loads(p.read_text());atlas['economy']={'source':'Eurostat','retrieved':'2026-12-11','scope':'Serbia, national accounts','series':series};p.write_text(json.dumps(atlas,separators=(',',':'),ensure_ascii=False))
print('Integrated three Eurostat series, with units, years and original quality flags.')
