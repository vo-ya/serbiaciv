"""Build local RZS population/employment records from pinned official HTML extracts.
Source: RZS G20231025 Table10 (2022 registered employment; preliminary release),
G20231179 Table4 (2022 annual-average population estimates).
Both sources were retrieved through the web reader on 2026-12-11 after direct
HTTP downloads returned403. No statistical observations are synthesized.
The raw extracted records are pinned in data/rzs-territories-2022.json.
"""
import json,pathlib,copy,re,unicodedata
ROOT=pathlib.Path(__file__).resolve().parents[1]
raw=json.loads((ROOT/'data/rzs-territories-2022.json').read_text())
national=next(x for x in raw if x['sourceName']=='REPUBLIKA SRBIJA')
local=[copy.deepcopy(x) for x in raw if x['level']!='aggregate']
belgrade=copy.deepcopy(next(x for x in raw if x['sourceName']=='Beogradska oblast'));belgrade['name']='Belgrade';belgrade['level']='administrative-city';local.insert(0,belgrade)
city_names={'Sombor','Pančevo','Vršac','Kikinda','Subotica','Zrenjanin','Sremska Mitrovica','Valjevo','Šabac','Loznica','Čačak','Jagodina','Kruševac','Kraljevo','Novi Pazar','Kragujevac','Bor','Zaječar','Leskovac','Pirot','Smederevo','Prokuplje'}
parent_of={**{n:'Belgrade' for n in ['Barajevo','Voždovac','Vračar','Grocka','Zvezdara','Zemun','Lazarevac','Mladenovac','Novi Beograd','Obrenovac','Palilula (Beograd)','Rakovica','Savski venac','Sopot','Stari grad','Surčin','Čukarica']},**{n:'Grad Niš' for n in ['Medijana','Niška Banja','Palilula (Niš)','Pantelej','Crveni Krst']},'Užice':'Grad Užice','Sevojno':'Grad Užice','Požarevac':'Grad Požarevac','Kostolac':'Grad Požarevac','Vranje':'Grad Vranje','Vranjska Banja':'Grad Vranje'}
sector_labels={'A':'Agriculture, forestry and fishing','B':'Mining and quarrying','C':'Manufacturing','D':'Electricity, gas, steam and air conditioning','E':'Water, sewerage and waste management','F':'Construction','G':'Wholesale and retail trade; motor vehicle repair','H':'Transport and storage','I':'Accommodation and food services','J':'Information and communication','K':'Finance and insurance','L':'Real estate','M':'Professional, scientific and technical activities','N':'Administrative and support services','O':'Public administration, defence and social security','P':'Education','Q':'Health and social work','R':'Arts, entertainment and recreation','S':'Other services'}
for r in local:
 if r['name'] in city_names:r['level']='administrative-city'
 r['isAggregate']=r['name'] in {'Belgrade','Grad Užice','Grad Požarevac','Grad Niš','Grad Vranje'}
 r['parentCity']=parent_of.get(r['name'])
 if r['parentCity']:r['level']='city-municipality'
 r['id']='rzs-name-'+re.sub('[^a-z0-9]+','-',unicodedata.normalize('NFKD',r['sourceName']).encode('ascii','ignore').decode().lower()).strip('-')
 r['officialCode']=None
 r['geographicUnit']='Administrative city area' if r['level']=='administrative-city' else 'City municipality' if r['level']=='city-municipality' else 'Municipality'
 r['employmentMeasure']='Registered employment, annual average, place of work'
 r['sectorMeasure']='Registered employment in legal entities and entrepreneurship; excludes registered individual farmers'
 r['source']='Statistical Office of the Republic of Serbia (RZS)'
 r['retrieved']='2026-12-11'
 r['sectorsList']=[{'code':code,'name':sector_labels[code],'count':count,'share':None if count is None else round(count/r['sectorEmployment']*100,3),'sourceFlag':r['sectorFlags'].get(code)} for code,count in r['sectors'].items()]
 assert len(r['sectors'])==19
 assert r['men']+r['women']==r['population']
 assert isinstance(r['employment'],int)
leaves=[r for r in local if not r['isAggregate']]
assert len(leaves)==168
assert sum(r['population'] for r in leaves)==national['population']
# Rounded municipality annual-average employment can differ slightly from aggregate.
assert abs(sum(r['employment'] for r in leaves)-national['employment'])<100
out=ROOT/'dist/data';out.mkdir(exist_ok=True)
(out/'municipalities.json').write_text(json.dumps(local,ensure_ascii=False,separators=(',',':')))
meta={'source':'RZS','retrieved':'2026-12-11','year':2022,'records':len(local),'disjointLocalUnits':len(leaves),'populationUnit':'Annual-average estimate; not census-day count','employmentUnit':'Registered employment, annual average, by place of work','employmentStatus':'Preliminary results as published30 January2023','national':{k:national[k] for k in ['population','employment','sectorEmployment','registeredFarmers','sectors','populationSourceUrl','employmentSourceUrl']},'sectorLabels':sector_labels,'notes':['Sources have no Kosovo coverage.','Administrative-city totals overlap constituent city municipalities; isAggregate flags these5 records. Do not sum them with child rows.','Population of168 disjoint local units reconciles exactly to national6,664,449; rounded employment totals differ by8.','Source dashes in sector counts are preserved as null with flags; they are not fabricated observations.','The HTML tables expose names, not official territorial codes; officialCode remains null.','Retained2022 to align population and employment vintages. This is not a current2026 employment estimate.'],'employmentSourceUrl':national['employmentSourceUrl'],'populationSourceUrl':national['populationSourceUrl']}
(out/'municipalities-meta.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2))
print(f'Built{len(local)} municipality/city records;{len(leaves)} non-overlapping units; all19 sectors populated with source nulls preserved.')
