import {districtCard} from './usaciv/ext/cityView/districts.js';
import {workforce} from './usaciv/ext/cityView/workforce.js';
import {citizenSVG} from './usaciv/render/art/people.js';
import {largestRemainder} from './usaciv/ext/cityView/apportion.js';
import {esc,int} from './usaciv/format.js';

// RZS counts employment by industry. The figures identify industry families.
const sectors = {
 A:['Agricultural district','Agriculture','agriculture','farmer','#718747'],
 B:['Mining district','Mining','mining','maker','#946547'],
 C:['Industrial zone','Industry','manufacturing','maker','#aa6849'],
 D:['Power district','Power','utilities','engineer','#966e2e'],
 E:['Waterworks','Waterworks','utilities','engineer','#3b8495'],
 F:['Builders’ district','Builders','construction','builder','#a77e32'],
 G:['Commercial hub','Trade','retail','clerk','#9c7943'],
 H:['Logistics district','Logistics','transportation','service','#51778a'],
 I:['Hospitality district','Hospitality','accommodation','service','#a66550'],
 J:['Communications district','Communications','information','engineer','#467e9d'],
 K:['Financial district','Finance','finance','executive','#5e7950'],
 L:['Property district','Property','real_estate','executive','#8b7255'],
 M:['Research district','Research','professional','engineer','#5d789b'],
 N:['Business services','Business services','admin','clerk','#84709a'],
 O:['Government plaza','Government','public_admin','clerk','#8c675e'],
 P:['Campus','Campus','education','scholar','#7b639c'],
 Q:['Medical district','Medical','health','healer','#43887b'],
 R:['Theater square','Theater','arts','scholar','#945b87'],
 S:['Service district','Services','other','service','#ab7847']
};
const families = {
 maker:'Mining and manufacturing', engineer:'Utilities, information and professional services',
 clerk:'Trade, administration and support', service:'Transport, hospitality and other services',
 builder:'Construction', healer:'Health and social work', scholar:'Education and arts',
 farmer:'Agriculture, forestry and fishing', executive:'Finance and real estate'
};

export function cityModel(place, region, national) {
 const industries = (region.sectorsList || []).filter(s=>Number.isFinite(s.count)).map(s=>{
   const [title,plaque,icon,figure,color]=sectors[s.code];
   const share=region.sectorEmployment?s.count/region.sectorEmployment:0;
   const natShare=national.sectors[s.code]/national.sectorEmployment;
   return {code:s.code,label:s.name,short:s.name,title,plaque,icon:'i-'+icon,figure,color,
           jobs:s.count,share,natShare,lq:share/natShare};
 }).sort((a,b)=>b.jobs-a.jobs);
 const districts=industries.filter(s=>s.share>=.05 && s.lq>1).sort((a,b)=>b.lq-a.lq);
 return {place,region,industries,districts};
}

export function citizenRow(industries) {
 const counts = Object.fromEntries(Object.keys(families).map(key=>[key,0]));
 for (const sector of industries) counts[sector.figure]+=sector.jobs;
 const keys=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
 const allocation=largestRemainder(counts,keys,20);
 if(!allocation)return '<p>No classified employment figures available.</p>';
 const total=Object.values(counts).reduce((sum,n)=>sum+n,0);
 const description=key => families[key]+' · '+int(counts[key])+' jobs · '+(counts[key]/total*100).toFixed(1)+'%';
 const row=keys.flatMap(key=>Array.from({length:allocation[key]},(_,variant)=>{
   const title=description(key);
   return '<button type="button" class="citizen-slot" data-family="'+key+'" data-description="'+esc(title)+
     '" aria-label="'+esc(title)+'" tabindex="'+(variant===0?'0':'-1')+'">'+citizenSVG(key,{size:32,variant})+'</button>';
 })).join('');
 const legend=keys.map(key=>'<li>'+citizenSVG(key,{size:24})+'<span>'+families[key]+'</span><b>'+
   (counts[key]/total*100).toFixed(1)+'%</b></li>').join('');
 return '<section class="citizen-panel" id="cv-citizens"><h3>Citizens <small>Workforce by industry</small></h3>'+
   '<div class="citizen-ranks" role="group" aria-label="Workforce in 20 figures">'+row+'</div>'+
   '<p class="citizen-readout" aria-live="polite">'+esc(description(keys[0]))+'</p>'+
   '<p>Each figure represents about 5% of local jobs with a recorded industry. Select a figure to inspect its group.</p>'+
   '<details><summary>Figure key and industry shares</summary><ul>'+legend+'</ul></details></section>';
}

export function cityView(model){
 const {place,region,industries,districts}=model;
 const cards=districts.map(s=>'<div id="district-'+s.code+'" tabindex="-1">'+districtCard(
   {name:s.title,emp:s.jobs,share:s.share,natShare:s.natShare,lq:s.lq,color:s.color,icon:s.icon,cat:{description:s.label}},region,{},null
 )+'</div>').join('');
 return '<article class="serbian-city"><div class="city-heading"><div class="cv-kind">City View · Serbia</div><h2>'+esc(place.name)+'</h2></div><div class="city-scroll"><p>Administrative area · '+esc(region.name)+' · RZS 2022</p><div class="cv-headline"><div class="cv-big">Residents<b>'+int(region.population)+'</b></div><div class="cv-big">Registered jobs<b>'+int(region.employment)+'</b></div></div>'+
   '<nav class="cv-tabs"><button data-city-section="cv-citizens">Citizens</button><button data-city-section="cv-districts">Districts</button><button data-city-section="cv-workforce">Workforce</button></nav>'+
   citizenRow(industries)+'<section id="cv-districts"><h3>Districts</h3><div class="cv-dcs">'+(cards||'Diversified economy')+'</div><p class="cv-note">Plaques around the city are schematic. A district needs at least 5% of local classified jobs and an above-average share for Serbia. The multiplier compares its local and national shares.</p></section>'+
   workforce({inds:industries,city:{employed:region.sectorEmployment},nation:{vintage:'Registered jobs by workplace, 2022'}})+'<p><a href="'+esc(region.sourceUrl)+'" target="_blank" rel="noreferrer">RZS employment tables</a></p></div></article>';
}
