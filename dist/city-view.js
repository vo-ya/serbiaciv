import {districtCard} from './usaciv/ext/cityView/districts.js';
import {workforce} from './usaciv/ext/cityView/workforce.js';
import {citizenSVG} from './usaciv/render/art/people.js';
import {largestRemainder} from './usaciv/ext/cityView/apportion.js';
import {esc,int} from './usaciv/format.js';

// Districts describe workplace industries in the registered-employment survey.
const sectors = {
 A:['Agricultural district','Agriculture','agriculture','#718747'],
 B:['Mining district','Mining','mining','#946547'],
 C:['Industrial zone','Industry','manufacturing','#aa6849'],
 D:['Power district','Power','utilities','#966e2e'],
 E:['Waterworks','Waterworks','utilities','#3b8495'],
 F:['Builders’ district','Builders','construction','#a77e32'],
 G:['Commercial hub','Trade','retail','#9c7943'],
 H:['Logistics district','Logistics','transportation','#51778a'],
 I:['Hospitality district','Hospitality','accommodation','#a66550'],
 J:['Communications district','Communications','information','#467e9d'],
 K:['Financial district','Finance','finance','#5e7950'],
 L:['Property district','Property','real_estate','#8b7255'],
 M:['Research district','Research','professional','#5d789b'],
 N:['Business services','Business services','admin','#84709a'],
 O:['Government plaza','Government','public_admin','#8c675e'],
 P:['Campus','Campus','education','#7b639c'],
 Q:['Medical district','Medical','health','#43887b'],
 R:['Theater square','Theater','arts','#945b87'],
 S:['Service district','Services','other','#ab7847']
};
// The census reports occupations of employed residents. Each source group retains its own count.
const professions = {
  managers: ['Managers and senior officials', 'executive'],
  professionals: ['Professionals and artists', 'scholar'],
  technicians: ['Technicians and associate professionals', 'engineer'],
  clerical: ['Clerical support workers', 'clerk'],
  services_sales: ['Service and sales workers', 'service'],
  agriculture: ['Skilled agricultural, forestry and fishery workers', 'farmer'],
  craft_trades: ['Craft and related trades workers', 'builder'],
  operators: ['Machine operators, assemblers and drivers', 'maker'],
  elementary: ['Elementary occupations', 'midlife'],
  armed_forces: ['Armed forces occupations', 'service', '#bfc597'],
  unknown: ['Occupation unknown', 'midlife']
};
const occupationSource='https://data.stat.gov.rs/Home/Result/3104020803?languageCode=en-US';

export function cityModel(place, region, national) {
 const industries = (region.sectorsList || []).filter(s=>Number.isFinite(s.count)).map(s=>{
   const [title,plaque,icon,color]=sectors[s.code];
   const share=region.sectorEmployment?s.count/region.sectorEmployment:0;
   const natShare=national.sectors[s.code]/national.sectorEmployment;
   return {code:s.code,label:s.name,short:s.name,title,plaque,icon:'i-'+icon,color,
           jobs:s.count,share,natShare,lq:share/natShare};
 }).sort((a,b)=>b.jobs-a.jobs);
 const districts=industries.filter(s=>s.share>=.05 && s.lq>1).sort((a,b)=>b.lq-a.lq);
 return {place,region,industries,districts};
}

export function citizenRow(occupations) {
  if (!occupations?.total) {
    return '<section id="cv-citizens"><h3>Citizens</h3><p>Municipal occupation counts are unavailable.</p></section>';
  }
  const {counts,total} = occupations;
  const keys = Object.keys(professions).sort((a,b) => counts[b]-counts[a]);
  const allocation = largestRemainder(counts, keys, 20);
  const share = key => (100*counts[key]/total).toFixed(1)+'%';
  const describe = key => professions[key][0]+' · '+int(counts[key])+' people · '+share(key);
  function figure(key,size,variant=0) {
    const [,kind,disk] = professions[key];
    return citizenSVG(kind,{size,variant,disk,dim:key==='unknown'});
  }
  const slots = keys.flatMap(key => Array.from({length:allocation[key]},(_,i) => {
    const title = esc(describe(key));
    return `<button type="button" class="citizen-slot" data-family="${key}" data-description="${title}"
      aria-label="${title}" tabindex="${i===0?0:-1}">${figure(key,32,i)}</button>`;
  })).join('');
  const legend = keys.map(key => `<li>${figure(key,24)}<span>${professions[key][0]}
    <small>${int(counts[key])} people</small></span><b>${share(key)}</b></li>`).join('');
  return `<section class="citizen-panel" id="cv-citizens">
    <h3>Citizens <small>Occupations · 2022 census</small></h3>
    <div class="citizen-ranks" role="group" aria-label="Working residents by occupation in 20 figures">${slots}</div>
    <p class="citizen-readout" aria-live="polite">${esc(describe(keys[0]))}</p>
    <p>These figures represent ${int(total)} working residents. Each stands for about 5%. Select a figure to see its occupation group.</p>
    <details><summary>All occupation groups</summary><ul>${legend}</ul>
    <p>Counts follow where people lived on census day. <a href="${occupationSource}" target="_blank" rel="noreferrer">RZS occupation table</a></p></details>
  </section>`;
}
export function cityView(model){
 const {place,region,industries,districts}=model;
 const cards=districts.map(s=>'<div id="district-'+s.code+'" tabindex="-1">'+districtCard(
   {name:s.title,emp:s.jobs,share:s.share,natShare:s.natShare,lq:s.lq,color:s.color,icon:s.icon,cat:{description:s.label,caveat:'The local share of classified jobs in this sector is '+s.lq.toFixed(2)+' times the national share.'}},region,{},null
 )+'</div>').join('');
 return '<article class="serbian-city"><div class="city-heading"><div><div class="cv-kind">City View · Serbia</div><h2>'+esc(place.name)+'</h2></div>'+
   '<button type="button" class="city-details-toggle" aria-expanded="true" aria-controls="city-details-body">Hide details</button></div>'+
   '<div class="city-scroll" id="city-details-body"><p><strong>'+esc(region.geographicUnit)+' · '+esc(region.name)+'</strong><br>Figures cover all settlements in this area. <button class="cover-link" type="button">See local land cover</button></p>'+
   '<nav class="cv-tabs"><button data-city-section="cv-overview">Overview</button><button data-city-section="cv-citizens">Citizens</button><button data-city-section="cv-districts">Districts</button><button data-city-section="cv-workforce">Workforce</button></nav>'+
   '<section id="cv-overview"><div class="cv-headline"><div class="cv-big">Residents · 2022<b>'+int(region.population)+'</b></div><div class="cv-big">Registered jobs · 2022<b>'+int(region.employment)+'</b></div></div></section>'+
   citizenRow(region.occupations)+'<section id="cv-districts"><h3>Districts</h3><div class="cv-dcs">'+(cards||'Diversified economy')+'</div><p class="cv-note">Plaques around the city are schematic. A district needs at least 5% of local classified jobs and an above-average share for Serbia. The multiplier compares its local and national shares.</p></section>'+
   workforce({inds:industries,city:{employed:region.sectorEmployment},nation:{vintage:'Registered jobs by workplace, 2022'}})+'<p><a href="'+esc(region.sourceUrl)+'" target="_blank" rel="noreferrer">RZS employment tables</a></p></div></article>';
}
