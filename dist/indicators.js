import {months} from './tourism.js';
import {regionOf} from './profile-regions.js';
import {esc} from './usaciv/format.js';

// Shared by the lens picker, maps, profiles, comparisons and national rankings.
// The first four breaks are lower bounds, including the value at each break.
export const indicators = {};
export const indicatorGroups = [];
const sequential = ['#f4ecd1','#cddbb2','#8bbda5','#468c87','#21506a'];
const diverging = ['#984c39','#cc8965','#f0d7b3','#91bec3','#256583'];
const singular={sites:'site',nights:'night',points:'point'};
const number = (v,digits=1) => Number.isFinite(v)
  ? v.toLocaleString('en-GB',{maximumFractionDigits:digits}) : '—';

function group(title,icon) {
  const entries=[];
  indicatorGroups.push([title,icon,entries]);
  return (id,label,year,unit,thresholds,note,sources,fields=[],digits=1,colors=sequential)=>{
    const bins=['<'+thresholds[0],...thresholds.slice(1).map((v,i)=>thresholds[i]+'–<'+v),thresholds.at(-1)+'+'];
    const format=v=>{
      if(!Number.isFinite(v))return '—';
      const value=number(v,digits);
      if(unit==='%')return value+'%';
      return value+' '+(value==='1' ? singular[unit]??unit : unit);
    };
    indicators[id]={label,year,unit,thresholds,note,sources,fields,format,colors,bins};
    entries.push([id,label,icon]);
  };
}

const rzs='https://publikacije.stat.gov.rs/';
const population=['RZS · 2025',rzs+'G2026/HtmlE/G20261178.html'];
const vital=['Vital events',rzs+'G2026/HtmlE/G20261177.html'];
const migration=['Internal migration',rzs+'G2026/HtmlE/G20261186.html'];
const census=['RZS census 2022','https://popis2022.stat.gov.rs/en-US/popisni-podaci-eksel-tabele'];
const ageFields={young:'Aged 0–14',adult:'Aged 15–64',old:'Aged 65+',pop:'Residents'};
const demo=group('Demographics and ageing','g-people');
demo('populationBalance','Population balance',2025,'per 1,000',[-15,-8,0,5],
  'Births minus deaths plus net internal migration per 1,000 residents. International moves are excluded.',
  [vital,migration,population],{births:'Live births',deaths:'Deaths',natural:'Natural change',moves:'Net internal migration',balance:'Balance',pop:'Residents'},1,diverging);
demo('migrationRate','Migration rate',2025,'per 1,000',[-5,-2,0,3],
  'Net moves within Serbia per 1,000 residents.',[migration,population],{moves:'Net internal migration',pop:'Residents'},1,diverging);
demo('children','Children',2025,'%',[10,12,14,16],'Residents under 15 as a share of the population.',[population],ageFields);
demo('workingAge','Working age',2025,'%',[57,60,63,65],'Residents aged 15–64 as a share of the population.',[population],ageFields);
demo('seniors','Older residents',2025,'%',[18,22,26,30],'Residents aged 65 and over as a share of the population.',[population],ageFields);
demo('ageing','Ageing',2025,'per 100 children',[100,150,200,300],'Residents aged 65 and over per 100 children under 15.',[population],ageFields);
demo('age','Average age',2025,'years',[40,43,45,48],'Mean age of the resident population.',[population],ageFields);
demo('fertility','Total fertility',2025,'births per woman',[1.2,1.5,1.8,2.1],'Expected births per woman at current age-specific fertility rates.',[vital],{births:'Live births'},2);
const life={lifeM:'Men',lifeF:'Women'};
demo('lifeM','Life expectancy · men',2025,'years',[71,73,75,77],'Life expectancy at birth for boys.',[population],life);
demo('lifeF','Life expectancy · women',2025,'years',[76,77,78,80],'Life expectancy at birth for girls.',[population],life);
demo('villageLoss','Village decline','2002–2022','%',[5,15,30,50],
  'Share of non-urban settlements populated in 2002 that lost more than half their residents by 2022.',
  [census],{halved:'Lost over half',villages:'Eligible villages'});

const homes=group('Housing and infrastructure','l-developed');
const stock={homes:'Dwellings',occupied:'Occupied',empty:'Temporarily vacant',abandonedCount:'Abandoned',seasonalCount:'Occasional use'};
homes('vacancy','Vacant homes',2022,'%',[10,15,20,25],'Temporarily unoccupied dwellings as a share of all dwellings.',[census],stock);
homes('abandoned','Abandoned homes',2022,'%',[1,3,6,10],'Abandoned dwellings as a share of all dwellings.',[census],stock);
homes('seasonalHomes','Occasional homes',2022,'%',[3,6,10,20],'Dwellings used for holidays, recreation or seasonal work.',[census],stock);
homes('floorSpace','Living space',2022,'m²',[25,30,35,40],
  'Total occupied dwelling floor area per census resident, including residents outside conventional dwellings.',[census],{floor:'Occupied floor area · m²',censusPop:'Census residents'});
homes('historicHousing','Built by 1945',2022,'%',[3,6,10,20],
  'Residential buildings built through 1945 as a share of all buildings for housing. The census groups 1919–1945 together.',[census],{historic:'Built by 1945',buildings:'Residential buildings'});
homes('sewerage','Public sewerage',2022,'%',[20,40,60,80],
  'Occupied dwellings connected to public sewers. Septic tanks are excluded.',[census],{sewer:'Connected',occupied:'Occupied'});
const internet={'Beogradski region':95.5,'Region Vojvodine':88.8,'Region Šumadije i Zapadne Srbije':88.3,'Region Južne i Istočne Srbije':86.7};
homes('internet','Regional internet access',2025,'%',[87,88.5,90,95],
  'Households with internet access. Each area shows its region’s survey result.',[['RZS · ICT',rzs+'G2025/pdf/G202516020.pdf#page=16']]);
indicators.internet.regional=true;
const heatSource=[['RZS · 2011','https://pod2.stat.gov.rs/objavljenepublikacije/popis2011/knjiga30.pdf#page=31']];
const fuels={coal:'Coal',wood:'Wood',oil:'Fuel oil',gas:'Gas',electric:'Electricity',otherFuel:'Other fuels'};
const heatNote='Occupied homes outside district heating could report several fuels. Two areas lack complete census coverage.';
homes('heatingFuel','Leading heating fuel',2011,'fuel',[1,2,3,4,5],
  heatNote,heatSource,fuels,0,['#645c56','#66955a','#b0846f','#5a85bd','#dfbc5e','#a380ac']);
Object.assign(indicators.heatingFuel,{categorical:true,bins:Object.values(fuels),
  format:n=>Object.values(fuels)[n]??'—'});
homes('woodHeat','Wood heating',2011,'%',[40,60,75,90],heatNote,heatSource,{wood:'Wood',heated:'Homes outside district heating'});

const earnings=['RZS · Pay','https://data.stat.gov.rs/Home/Result/2403040403?languageCode=en-US'];
const localJobs=['RZS · 2022',rzs+'G2023/HtmlE/G20231025.html'];
const yearbook=page=>['RZS · 2023',rzs+'G2024/PdfE/G202413051.pdf#page='+page];
const economy=group('Work and living standards','g-prosperity');
economy('realPay','Real pay growth','2022–2025','%',[18,20,22,24],
  'Growth in monthly net pay by residence after national consumer price inflation. Local price levels can differ.',
  [earnings,['Eurostat · HICP','https://ec.europa.eu/eurostat/databrowser/view/prc_hicp_ainr/default/table?lang=en']],
  {pay22:'Net pay · RSD · 2022',pay25:'Net pay · RSD · 2025',inflation:'Cumulative inflation · %'});
economy('payGap','Pay convergence','2022–2025','pp',[-1,0,1,2],
  'Change in local pay as a percentage of Serbia’s average net pay, in percentage points.',[earnings],
  {relative22:'Share of national pay · % · 2022',relative25:'Share of national pay · % · 2025'},2,diverging);
economy('affordability','Buying 50 m²',2024,'months',[60,80,100,120],
  'Price of 50 m² at first-half urban new-build prices in months of local annual-average net pay. Only matched areas with at least three sales.',
  [earnings,['RZS · 2024',rzs+'G2024/HtmlE/G20241256.html']],{price:'RSD/m²',pay24:'Net pay · RSD · 2024'});
economy('firms','Business density','2026','per 1,000',[4,7,10,15],
  'Active APR entities by registered seat in September 2026 per 1,000 residents in 2025. Excludes sole traders.',
  [['APR · GENGE','https://genge.rs/privredna-mapa-srbije'],population],{businesses:'Active entities',pop:'Residents · 2025'});
economy('budget','Budget revenue',2023,'RSD',[45000,55000,65000,80000],
  'Annual local government receipts and revenue per resident.',[yearbook(171)],{},0);
const mix={topJobs:'Top three industries',classified:'Classified jobs'};
economy('diversity','Industry diversity',2022,'sectors',[4,6,8,10],
  'Equivalent number of equally sized industries, calculated as one divided by the sum of squared job shares across 19 industries.',[localJobs],mix,2);
economy('topThree','Top three industries',2022,'%',[45,50,55,65],
  'Share of classified local jobs in the three largest sectors.',[localJobs],mix);
economy('commuterShare','Commuter share',2022,'%',[30,40,50,60],
  'Share of working residents regularly travelling to another settlement for work, including within their municipality.',
  [census,['RZS · 2022','https://www.stat.gov.rs/en-US/vesti/20240719-dnevne-migracije']],{commuters22:'Commuting workers',workers22:'Working residents'});

const society=group('Education and society','i-professional');
society('graduates','University graduates',2022,'%',[5,8,12,18],
  'Residents aged 15+ with higher education. The separate short-cycle category is excluded.',[census],{degree:'Higher education',over15:'Aged 15+'});
society('literacy','Computer literacy',2022,'%',[25,35,45,55],
  'Computer-literate residents aged 15+ as a share of that age group. Partial skills are excluded.',[census],{digital:'Computer literate',over15:'Aged 15+'});
society('homeSize','Household size',2022,'people',[2.2,2.5,2.8,3.1],
  'Average number of people per household.',[census],{households:'Households'},2);
society('olderAlone','Older people living alone',2022,'%',[8,12,16,20],
  'Share of all households consisting of one person aged 65 or older.',[census],{alone:'One resident aged 65+',households:'Households'});
const events={married:'Marriages',divorced:'Divorces',pop23:'Residents · 2023'};
society('marriages','Marriages',2023,'per 1,000',[3,4,5,6],'Marriages registered during the year per 1,000 residents.',[yearbook(116)],events);
society('divorces','Divorces',2023,'per 1,000',[0.5,1,1.5,2],'Divorces during the year per 1,000 residents.',[yearbook(116)],events);
society('schoolChange','School-age change','2022–2023','%',[-2,-1,0,1],
  'Change in estimated residents aged 7–14, regardless of enrolment.',
  [['RZS · 2022',rzs+'G2023/PdfE/G202313050.pdf#page=132'],yearbook(132)],{pupils22:'Aged 7–14 · 2022',pupils23:'Aged 7–14 · 2023'},1,diverging);
society('physicians','Doctors',2023,'per 10,000',[10,15,25,40],
  'Doctors in the public health network per 10,000 residents. Published municipal counts in South Bačka fall short of the district total.',
  [yearbook(311)],{doctors:'Doctors',pop23:'Residents · 2023'});
const beds={'Beogradski region':63.385,'Region Vojvodine':64.463,'Region Šumadije i Zapadne Srbije':51.734,'Region Južne i Istočne Srbije':63.966};
society('hospitalBeds','Regional hospital beds',2024,'per 10,000',[52,58,63,64],
  'Available hospital beds per 10,000 regional residents. Eurostat flags a different definition for Serbia.',
  [['Eurostat','https://ec.europa.eu/eurostat/databrowser/view/hlth_rs_bdsrg2/default/table?lang=en']],{},2);
indicators.hospitalBeds.regional=true;

const environment=group('Resources and environment','l-forest');
environment('treeCover','Tree cover',2021,'%',[10,30,50,75],
  'Share of classified municipal land and water with tree cover on the WorldCover overview grid, including trees outside forests.',
  [['ESA WorldCover','https://esa-worldcover.org/en/data-access']]);
environment('farmland','Farmland per person',2023,'ha',[0.2,0.5,1,1.5],
  'Utilised agricultural land per resident.',[yearbook(218)],{farmHa:'Agricultural land · ha',pop23:'Residents · 2023'},2);
environment('renewables','Renewable capacity',2026,'MW',[1,10,50,100],
  'Known nameplate capacity of mapped hydro, solar and wind plants. Includes pumped storage. Coverage and operating status vary.',
  [['Serbia Civ · OSM','data/industry.json'],['EPS','https://www.eps.rs/eng/Poslovanje-EE/Pages/Hidroelektrane.aspx']],
  {rated:'Plants with capacity',plants:'Mapped renewable plants'},2);
environment('generation','Electricity per person',2017,'MWh',[20,35,60,100],
  'Estimated annual generation at ten listed power stations per local resident. Only six areas have records. Other areas remain unranked.',
  [['WRI','https://www.wri.org/research/global-database-power-plants'],yearbook(128)],{outputGwh:'Estimated output · GWh',residents17:'Residents · 2017'},2);
const relief=[['Mapzen','https://registry.opendata.aws/terrain-tiles/']];
environment('meanElevation','Mean elevation','Mapzen','m',[100,250,500,800],
  'Area-weighted mean elevation over the mapped municipality using Terrarium zoom 9.',relief,{},0);
environment('ruggedness','Terrain ruggedness','Mapzen','m',[1,10,20,30],
  'Mean absolute height difference between each elevation sample and its eight neighbours at about 220 m spacing.',relief);
environment('particles','Fine particles',2025,'µg/m³',[10,12,14,16],
  'Annual mean PM2.5 modelled at the municipal seat from hourly CAMS Europe data.',
  [['CAMS · Open-Meteo','https://open-meteo.com/en/docs/air-quality-api']],{},2);
const weather=[['ERA5 · Open-Meteo','https://open-meteo.com/en/docs/historical-weather-api']];
environment('sun','Sunshine',2025,'hours',[3340,3370,3400,3440],
  'Annual sunshine duration modelled at the municipal seat by ERA5.',weather,{},0);
environment('rain','Rainfall',2025,'mm',[500,575,650,725],
  'Annual rain modelled at the municipal seat by ERA5. Snow is separate.',weather);
environment('snow','Snowfall',2025,'cm',[3,5,10,25],
  'Annual sum of fresh snowfall modelled at the municipal seat by ERA5. Snow depth varies.',weather);

const cityTopic='City indicators';
const civ=group(cityTopic,'g-knowledge');
const grainSource=['RZS · 2011',rzs+'G2012/pdfE/G20122008.pdf#page=172'];
const protectedSites=['Cultural heritage','https://en.wikipedia.org/w/index.php?title=Immovable_Cultural_Heritage_of_Exceptional_Importance_(Serbia)&oldid=1388865428'];
const tourismSource=[['RZS · 2025','https://data.stat.gov.rs/Home/Result/220205?languageCode=en-US'],['ePreduzetnik','https://epreduzetnik.rs/statistika-turizam/'],population];
const transportSource=[['© OpenStreetMap contributors · ODbL','https://www.openstreetmap.org/copyright'],['Geofabrik','https://download.geofabrik.de/europe/serbia.html'],['Serbia Civ','data/municipal-seats.json']];
const accessFields={motorway:'Motorway · km',railway:'Railway · km',hub:'Major city · km'};
const nights={nights:'Tourist nights',pop:'Residents · 2025'};
civ('grain','Grain production',2011,'kg',[100,500,1000,3000],
  'Wheat and maize harvest per census resident. Two incomplete 2011 census areas are excluded.',
  [grainSource,census],{wheatTonnes:'Wheat · t',maizeTonnes:'Maize · t',cropBase:'Census residents · 2011'},0);
civ('industrialShare','Industrial employment',2022,'%',[15,25,35,45],
  'Manufacturing and mining as a share of local jobs classified by industry.',
  [localJobs],{industryJobs:'Mining and manufacturing',classified:'Classified jobs'});
civ('knowledge','Knowledge',2022,'points',[6,9,12,16],
  'Equal-weight average of the graduate share among people aged 15+ and the professional share among working residents. Atlas measure on a 0–100 scale.',
  [census,['RZS census occupations','https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US']],{graduates:'University graduates · %',professionalsShare:'Professionals · %'});
civ('monuments','Protected sites','Register','sites',[1,2,4,8],
  'Distinct listed register numbers for monuments, archaeological sites, landmarks and historic areas of exceptional importance. Zero means no match in this list.',[protectedSites],{},0);
civ('intensity','Tourism intensity',2025,'nights',[0.25,0.5,1,5],
  'Annual registered guest nights per resident. Only places reporting all twelve months are compared.',tourismSource,nights,2);
civ('access','Connectivity',2026,'km',[5,10,20,30],
  'Mean straight-line distance from the seat to a motorway, rail line and major city. Lower means closer. Distances do not measure journey times.',transportSource,accessFields);
const travel=group('Travel and access','l-commute');
travel('peakGuests','Peak overnight guests',2025,'per 100',[0.1,0.3,1,5],
  'Highest monthly average number of registered guests per night per 100 residents. Requires all twelve months.',
  tourismSource,{peakMonth:'Peak month',...nights},2);
travel('seasonality','Tourism seasonality',2025,'%',[33,38,45,55],
  'Share of yearly guest nights in the three busiest months, which may be nonconsecutive. Requires all twelve months.',tourismSource,nights);
travel('motorway','Motorway',2026,'km',[1,5,15,30],
  'Straight-line distance from the seat to the nearest mapped motorway. Access ramps are excluded.',transportSource,accessFields);
travel('railway','Railway',2026,'km',[0.5,1,5,15],
  'Straight-line distance from the seat to a mapped rail line. Passenger service is not implied.',transportSource,accessFields);
travel('hub','Major city',2022,'km',[10,25,50,75],
  'Distance to the nearest seat of an administrative area with at least 100,000 residents in 2022.',
  [['RZS · 2022',rzs+'G2023/HtmlE/G20231179.html']],accessFields);
export const cityBadges=[
  ['grain','y-food','Food','Grain per resident'],
  ['industrialShare','y-production','Industry','Share of jobs'],
  ['knowledge','y-science','Knowledge','Education and skills'],
  ['monuments','y-culture','Culture','Protected sites'],
  ['intensity','i-accommodation','Tourism','Nights per resident'],
  ['access','l-commute','Connectivity','Mean distance']
];

export async function loadIndicators(atlas) {
  try {
    const response=await fetch('data/indicators.json');
    if(!response.ok)throw Error('Indicators unavailable');
    const data=await response.json();
    if(!atlas.provinces.every(p=>data[p.id]))throw Error('Incomplete indicator data');
    for(const p of atlas.provinces){
      p.indicators=data[p.id];
      p.indicators.internet=internet[regionOf[p.id]];
      p.indicators.hospitalBeds=beds[regionOf[p.id]];
      for(const id of Object.keys(indicators))p.metrics[id]=p.indicators[id]??null;
    }
  } catch(error) {
    (atlas.missing??=[]).push('indicators.json');
    console.warn(error);
  }
}

export function indicatorDetails(id,p) {
  const m=indicators[id];
  if(!m)return '';
  const r=p.indicators||{};
  const rows=Object.entries(m.fields).map(([key,label])=>
    '<tr><th scope="row">'+esc(label)+'</th><td>'+(key==='peakMonth' ? months[r[key]-1]??'—' : number(r[key],2))+'</td></tr>').join('');
  const links=m.sources.map(([title,url])=>'<a target="_blank" rel="noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>').join(' · ');
  return (m.regional?'<b>'+esc(regionOf[p.id])+'</b>':'')+'<p>'+esc(m.note)+'</p>'+(rows?'<table class="growth-numbers"><tbody>'+rows+'</tbody></table>':'')+
    '<p class="source-links">'+links+'</p>';
}

export function indicatorSummary(p) {
  return indicatorGroups.filter(([title])=>title!==cityTopic).map(([title,,entries])=>'<details class="pr-notes"><summary>'+esc(title)+'</summary>'+
    entries.map(([id])=>{
      const m=indicators[id],value=p.metrics[id];
      return '<button class="indicator-link" data-map="'+id+'"><span>'+esc(m.label)+' · '+m.year+
        '</span><b>'+esc(m.format(value))+' ↗</b></button>';
    }).join('')+'</details>').join('');
}
