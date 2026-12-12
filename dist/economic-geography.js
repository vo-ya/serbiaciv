import {loadMunicipalEconomy} from './municipal-economy.js';
import {municipalLenses} from './municipal-lenses.js?v=3f6f2e278e';
import {esc} from './usaciv/format.js';

export const growthKeys = ['salary-growth','employment-growth'];
const number = new Intl.NumberFormat('en-GB');
const signed = new Intl.NumberFormat('en-GB',{maximumFractionDigits:1,minimumFractionDigits:1,signDisplay:'exceptZero'});
export const changeLabel = value => Number.isFinite(value) ? signed.format(value)+'%' : 'No data';
export const change = (start,end) => Number.isFinite(start) && start>0 && Number.isFinite(end) ? (end-start)*100/start : null;

export async function loadEconomicGeography(atlas) {
  const [economy,commuting] = await Promise.all([
    loadMunicipalEconomy().catch(()=>{
      (atlas.missing??=[]).push('municipal-economy.json');
      return {years:[2022,2023,2024,2025],areas:[],national:{employed:[]},salarySources:{},employmentSources:{}};
    }),
    fetch('data/commuting.json').then(r => {if(!r.ok)throw Error('Commuting data unavailable');return r.json();}).catch(()=>{
      (atlas.missing??=[]).push('commuting.json');
      return {areas:{}};
    })
  ]);
  const series = new Map(economy.areas.map(a => [a.id,a]));
  for(const p of atlas.provinces){
    p.annual = series.get(p.id);
    p.commuting = commuting.areas[p.id];
    const residents = p.annual?.employed[0];
    p.metrics.workplace = residents>0 && Number.isFinite(p.employment) ? 100*p.employment/residents : null;
  }
  atlas.municipalEconomy = economy;
  atlas.commutingSource = commuting.source;
  setGrowthPeriod(atlas,economy.years[0],economy.years.at(-1));
}

export function setGrowthPeriod(atlas,start,end){
  const years=atlas.municipalEconomy.years;
  const valid=years.includes(start) && years.includes(end) && start<end;
  atlas.growthPeriod=valid ? [start,end] : [years[0],years.at(-1)];
  const [i,j]=atlas.growthPeriod.map(y=>years.indexOf(y));
  for(const p of atlas.provinces){
    for(const [key,series] of [['salary-growth','net'],['employment-growth','employed']]){
      p.metrics[key]=change(p.annual?.[series][i],p.annual?.[series][j]);
    }
  }
  // Each period has a different nominal wage baseline. Split the observed
  // municipal changes into fifths so a one-year map still shows variation.
  const ranked=atlas.provinces.map(p=>p.metrics['salary-growth']).filter(Number.isFinite).sort((a,b)=>a-b);
  if(ranked.length>=5){
    const cuts=[1,2,3,4].map(i=>Math.round(ranked[Math.floor(ranked.length*i/5)]*10)/10);
    const metric=municipalLenses['salary-growth'];
    metric.thresholds=cuts;
    metric.bins=['Below '+cuts[0]+'%',...cuts.slice(1).map((n,i)=>cuts[i]+'–<'+n+'%'),cuts[3]+'%+'];
  }
}

export function growthDetail(atlas,p){
  if(!p.annual)return '<p>No municipal observations for this area.</p>';
  const [start,end]=atlas.growthPeriod;
  const econ=atlas.municipalEconomy;
  const [i,j]=atlas.growthPeriod.map(y=>econ.years.indexOf(y));
  const rows=[['Monthly net pay (RSD)','net','salary-growth'],['Employed residents','employed','employment-growth']];
  return '<table class="growth-numbers"><thead><tr><th>Measure</th><th>'+start+'</th><th>'+end+'</th><th>Change</th></tr></thead><tbody>'+
    rows.map(([label,k,g])=>'<tr><th scope="row">'+label+'</th><td>'+number.format(p.annual[k][i])+'</td><td>'+number.format(p.annual[k][j])+'</td><td>'+changeLabel(p.metrics[g])+'</td></tr>').join('')+
    '</tbody></table><p>Net pay is the annual average in current dinars. Employment counts registered employed residents. Change is the percentage difference between the two years.</p>'+
    '<p class="source-links">RZS earnings <a href="'+esc(econ.salarySources[start])+'" target="_blank" rel="noreferrer">'+start+'</a> · <a href="'+esc(econ.salarySources[end])+'" target="_blank" rel="noreferrer">'+end+'</a><br>RZS employment <a href="'+esc(econ.employmentSources[start])+'" target="_blank" rel="noreferrer">'+start+'</a> · <a href="'+esc(econ.employmentSources[end])+'" target="_blank" rel="noreferrer">'+end+'</a></p>';
}

export function workplaceDetails(atlas,p){
  if(!p.annual || !p.commuting)return '<p>No data</p>';
  const fmt=n=>Number.isFinite(n)?number.format(n):'No data';
  const work=p.commuting.workers, school=p.commuting.students;
  const rows=['Total','Within the municipality','Elsewhere in the same district','In another district','Abroad'];
  return '<p><b>'+fmt(p.employment)+'</b> registered jobs by workplace and <b>'+fmt(p.annual.employed[0])+'</b> employed residents. A value above 100 means there are more local jobs than employed residents.</p>'+
    '<h3>Travel to work and school</h3><table><thead><tr><th>Destination</th><th>Workers</th><th>Pupils &amp; students</th></tr></thead><tbody>'+
    rows.map((label,i)=>'<tr><th scope="row">'+label+'</th><td>'+fmt(work[i])+'</td><td>'+fmt(school[i])+'</td></tr>').join('')+
    '</tbody></table><p>The 2022 census counted people who regularly travelled from home to a different settlement for work or study.</p>'+
    '<p class="source-links"><a href="'+esc(p.employmentSourceUrl)+'" target="_blank" rel="noreferrer">RZS jobs by workplace (preliminary)</a> · <a href="'+esc(atlas.municipalEconomy.employmentSources[2022])+'" target="_blank" rel="noreferrer">Employed residents</a> · <a href="'+esc(atlas.commutingSource)+'" target="_blank" rel="noreferrer">Census commuting tables</a></p>';
}
