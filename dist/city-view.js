import {districtCard} from './usaciv/ext/cityView/districts.js';
import {workforce} from './usaciv/ext/cityView/workforce.js';
import {esc,int} from './usaciv/format.js';

const titles={A:'Agricultural district',B:'Mining district',C:'Industrial zone',D:'Power district',E:'Waterworks',F:'Builders’ district',G:'Commercial hub',H:'Logistics district',I:'Hospitality district',J:'Communications district',K:'Financial district',L:'Property district',M:'Research district',N:'Business services',O:'Government plaza',P:'Campus',Q:'Medical district',R:'Theater square',S:'Service district'};

export function cityView(place,region,national){
 const industries=region.sectorsList.filter(s=>Number.isFinite(s.count)).map(s=>{
   const share=s.count/region.sectorEmployment, natShare=national.sectors[s.code]/national.sectorEmployment;
   return {code:s.code,label:s.name,short:s.name,jobs:s.count,share,natShare,lq:share/natShare,color:'#ae945d',icon:'y-production'};
 }).sort((a,b)=>b.jobs-a.jobs);
 const districts=industries.filter(d=>d.share>=.05 && d.lq>1).sort((a,b)=>b.lq-a.lq);
 const cards=districts.map(d=>districtCard({name:titles[d.code],emp:d.jobs,share:d.share,lq:d.lq,color:d.color,icon:d.icon,cat:{description:d.label}},region,{},null)).join('');
 return '<article class="serbian-city"><div class="cv-kind">City View · Serbia</div><h2>'+esc(place.name)+'</h2><p>Administrative area · '+esc(region.name)+' · RZS 2022</p><div class="cv-headline"><div class="cv-big">Residents<b>'+int(region.population)+'</b></div><div class="cv-big">Registered jobs<b>'+int(region.employment)+'</b></div></div><nav class="cv-tabs"><button data-city-section="cv-districts">Districts</button><button data-city-section="cv-workforce">Workforce</button></nav><section id="cv-districts"><h3>Districts</h3><div class="cv-dcs">'+(cards||'Diversified economy')+'</div><p class="cv-note">Each district represents an industry with at least 5% of classified local jobs and a higher share than across Serbia.</p></section>'+workforce({inds:industries,city:{employed:region.sectorEmployment},nation:{vintage:'Registered jobs by workplace, 2022'}})+'<p><a href="'+esc(region.sourceUrl)+'" target="_blank" rel="noreferrer">RZS employment tables</a></p></article>';
}
