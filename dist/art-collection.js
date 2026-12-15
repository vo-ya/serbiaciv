import {regionOf} from './profile-regions.js';

export const types={P:'Painting',S:'Sculpture and relief',I:'Icon',T:'Textiles',J:'Decorative arts',
  D:'Drawings and prints',C:'Ceramics',F:'Fresco',M:'Mosaic',A:'Photograph'};
export const periods={early:'Prehistory',ancient:'Antiquity',medieval:'Middle Ages',modern:'1500–1799',
  nineteenth:'1800–1899',recent:'1900 onwards',unknown:'Undated'};
const centuries='I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' ');

export function periodOf(date){
  if(!date)return 'unknown';
  if(['Prehistory','Neolithic','Bronze','Eneolithic'].includes(date))return 'early';
  if(date==='Ancient')return 'ancient';
  if(date==='Medieval')return 'medieval';
  const first=date.replace(/^~/,'').split('–')[0];
  const century=centuries.indexOf(first);
  const year=century<0?Number(first):century*100+1;
  if(!Number.isFinite(year))return 'unknown';
  return year<500?'ancient':year<1500?'medieval':year<1800?'modern':year<1900?'nineteenth':'recent';
}

export function licenseUrl(license){
  const base='https://creativecommons.org/';
  if(license==='Public domain')return base+'publicdomain/mark/1.0/';
  if(license==='CC0')return base+'publicdomain/zero/1.0/';
  return base+'licenses/'+license.slice(3).toLowerCase().replaceAll(' ','/')+'/';
}

export function collection(source,seats){
  const venues=new Map(source.venues.map(v=>{
    const region=regionOf[seats.find(p=>p.name===v.city)?.region?.id];
    return [v.id,{...v,kind:'museum',region}];
  }));
  const index=new Map();
  // Interleave institutions, preserving the curated order within each one.
  const positions=new Map();
  const works=source.works.map(w=>{
    const venue=venues.get(w.museum);
    const order=positions.get(venue)||0;
    positions.set(venue,order+1);
    const record={...w,order,kind:'artwork',name:w.title+' · '+(w.artist||venue.city),
      city:venue.city,region:venue.region,era:periodOf(w.date)};
    index.set(w.id,record);
    return record;
  }).sort((a,b)=>a.order-b.order);
  function select(filters,saved){
    return works.filter(w=>Object.entries(filters).every(([key,value])=>
      !value||(key==='saved'?saved.has(w.id):w[key]===value)));
  }
  function groups(rows,byCity){
    const result=new Map();
    for(const work of rows){
      const venue=venues.get(work.museum);
      const key=byCity?venue.city:venue.id;
      if(!result.has(key))result.set(key,{
        place:byCity?{...venue,name:venue.city,kind:'art-city'}:venue,
        image:work.id,museums:new Set()
      });
      result.get(key).museums.add(venue.id);
    }
    return [...result.values()];
  }
  return {venues,works,index,select,groups,artists:source.artists,birthplaces:source.birthplaces};
}
