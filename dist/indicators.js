import {esc} from './usaciv/format.js';

// Shared by the lens picker, maps, profiles, comparisons and national rankings.
// The first four breaks are lower bounds, including the value at each break.
export const indicators = {};
export const indicatorGroups = [];
const sequential = ['#f4ecd1','#cddbb2','#8bbda5','#468c87','#21506a'];
const diverging = ['#984c39','#cc8965','#f0d7b3','#91bec3','#256583'];
const number = (v,digits=1) => Number.isFinite(v)
  ? v.toLocaleString('en-GB',{maximumFractionDigits:digits}) : '—';

function group(title,icon) {
  const entries=[];
  indicatorGroups.push([title,icon,entries]);
  return (id,label,year,unit,thresholds,note,sources,fields=[],digits=1,colors=sequential)=>{
    const bins=['<'+thresholds[0],...thresholds.slice(1).map((v,i)=>thresholds[i]+'–<'+v),thresholds.at(-1)+'+'];
    const format=v=>Number.isFinite(v)?number(v,digits)+(unit==='%'?'%':' '+unit):'—';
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
demo('lifeF','Life expectancy · women',2025,'years',[76,78,80,82],'Life expectancy at birth for girls.',[population],life);
demo('villageLoss','Village decline','2002–2022','%',[5,15,30,50],
  'Share of non-urban settlements populated in 2002 that lost more than half their residents by 2022.',
  [census],{halved:'Lost over half',villages:'Eligible villages'});

export async function loadIndicators(atlas) {
  try {
    const response=await fetch('data/indicators.json');
    if(!response.ok)throw Error('Indicators unavailable');
    const data=await response.json();
    if(!atlas.provinces.every(p=>data[p.id]))throw Error('Incomplete indicator data');
    for(const p of atlas.provinces){
      p.indicators=data[p.id];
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
    '<tr><th scope="row">'+esc(label)+'</th><td>'+number(r[key],2)+'</td></tr>').join('');
  const links=m.sources.map(([title,url])=>'<a target="_blank" rel="noreferrer" href="'+esc(url)+'">'+esc(title)+'</a>').join(' · ');
  return '<p>'+esc(m.note)+'</p>'+(rows?'<table class="growth-numbers"><tbody>'+rows+'</tbody></table>':'')+
    '<p class="source-links">'+links+'</p>';
}

export function indicatorSummary(p) {
  return indicatorGroups.map(([title,,entries])=>'<details class="pr-notes"><summary>'+esc(title)+'</summary>'+
    entries.map(([id])=>{
      const m=indicators[id],value=p.metrics[id];
      return '<button class="indicator-link" data-map="'+id+'"><span>'+esc(m.label)+' · '+m.year+
        '</span><b>'+esc(m.format(value))+' ↗</b></button>';
    }).join('')+'</details>').join('');
}
