import {regionOf} from './profile-regions.js';

export const types={P:'Painting',S:'Sculpture and relief',I:'Icon',T:'Textiles',J:'Decorative arts',
  D:'Drawings and prints',C:'Ceramics',F:'Fresco',M:'Mosaic',A:'Photograph',B:'Architecture and models'};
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

export const galleryTitles={museums:'Museums & Art',brutalism:'Brutalist Architecture',memorials:'Memorial Parks'};

export function collection(source,seats,lens='museums'){
  const sites=lens!=='museums';
  const records=sites?source:source.works;
  const locations=sites?source:source.venues;
  const venues=new Map(locations.map(v=>{
    const area=v.area||(v.city==='Sopot'?'Belgrade':v.city);
    const region=regionOf[seats.find(p=>p.name===area)?.region?.id];
    return [v.id,{...v,order:0,lens,kind:sites?lens:'museum',name:v.name||v.title,region}];
  }));
  const index=new Map();
  // Interleave institutions, preserving the curated order within each one.
  const positions=new Map();
  const works=records.map(w=>{
    const venue=venues.get(sites?w.id:w.museum);
    const order=positions.get(venue)||0;
    positions.set(venue,order+1);
    const record=sites?{...venue,era:w.date?w.date.replace('~','').slice(0,3)+'0s':'Undated'}:
      {...w,order,lens,kind:'artwork',name:w.title+' · '+(w.artist||venue.city),
      city:venue.city,region:venue.region,era:periodOf(w.date)};
    index.set(w.id,record);
    return record;
  }).sort((a,b)=>a.order-b.order);
  function authors(w){
    if(!w.artist)return [];
    return sites?w.artist.split(', '):[w.artist];
  }
  function select(filters,saved){
    return works.filter(w=>Object.entries(filters).every(([key,value])=>
      !value||(key==='saved'?saved.has(w.id):key==='artist'?authors(w).includes(value):w[key]===value)));
  }
  function groups(rows,byCity){
    const result=new Map();
    for(const work of rows){
      const venue=sites?work:venues.get(work.museum);
      const key=byCity?venue.city:venue.id;
      if(!result.has(key))result.set(key,{
        place:byCity?{...venue,name:venue.city,kind:'art-city'}:venue,
        image:work.id,museums:new Set()
      });
      result.get(key).museums.add(venue.id);
    }
    return [...result.values()];
  }
  return {lens,sites,venues,works,index,authors,select,groups,artists:source.artists,birthplaces:source.birthplaces};
}
