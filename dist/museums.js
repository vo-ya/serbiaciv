import {collection,galleryTitles,licenseUrl,periods,types} from './art-collection.js';
import {drawGalleryMap} from './gallery-map.js';
import {esc} from './usaciv/format.js';
import {cyrillic,placeName,translate} from './language.js';

const artFields={region:'All regions',city:'All cities',museum:'All museums',artist:'All artists',era:'All periods',type:'All categories'};
const areaLabels={'Beogradski region':'Belgrade region','Region Vojvodine':'Vojvodina',
  'Region Južne i Istočne Srbije':'Southern and Eastern Serbia','Region Šumadije i Zapadne Srbije':'Šumadija and Western Serbia'};
const pageSize=24;
const sort=(a,b)=>a.localeCompare(b,'sr-Latn');
const unique=list=>[...new Set(list.filter(Boolean))].sort(sort);
const imgUrl=w=>(w.kind==='artwork'?'art/':'places/')+w.id+'.webp';
const commons=id=>'https://commons.wikimedia.org/?curid='+id;
const link=(url,name)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)} <span aria-hidden="true">↗</span></a>`;
const literal=text=>`<span translate="no">${esc(text)}</span>`;
const named=w=>{
  if(w.sr&&document.documentElement.lang.startsWith('sr'))return document.documentElement.lang==='sr-Cyrl'?cyrillic(w.sr):w.sr;
  return w.title||w.name;
};
function year(date){
  if(!date)return translate('Undated');
  const labels={Bronze:'Bronze Age',Medieval:'Middle Ages',Ancient:'Antiquity'};
  if(/^[XVI–]+$/.test(date))return date+' '+translate('century');
  return translate(labels[date]||date);
}
function figure(w,quiz=false){
  return `<figure><img src="${imgUrl(w)}" alt="${quiz?translate('Quiz artwork'):esc(named(w))}">
    <figcaption>${w.credit?literal(w.credit)+' · ':''}${link(commons(w.id),'Wikimedia Commons')} ·
      ${link(licenseUrl(w.license),w.license)} · <span>WebP conversion</span></figcaption></figure>`;
}
const displays={
  lepenski:'The museum places copies of monumental sculptures where they were found. Original finds are also held in Belgrade.',
  site:'Photographed on site. Displays may include reproductions or reconstructions.'
};
function venueLinks(v){
  return `<div class="art-links">${link(v.url,v.url.includes('wikipedia.org/')?'Venue on Wikipedia':'Museum website')}
    ${v.tour?link(v.tour,'Virtual tour'):''}</div>`;
}
function card(w,mini=false){
  return `<button class="art-card" data-art="${w.id}" title="${esc(named(w))}">
    <span class="art-frame"><img loading="lazy" src="${imgUrl(w)}" alt="${mini?esc(named(w)):''}"></span>
    ${mini?'':`<span class="art-title">${literal(named(w))}</span>
    <span class="art-line">${w.artist?literal(w.artist):translate(types[w.type]||w.type)} · ${literal(year(w.date))}</span>
    <span class="art-city">${placeName(w.city)}</span>`}
    ${w.credit?`<span class="art-credit">${literal(w.credit+' · '+w.license)}</span>`:''}</button>`;
}
function sample(items){
  return items[Math.floor(Math.random()*items.length)];
}

export async function loadGalleries(data,actions){
  data.galleries={};
  await Promise.all(Object.keys(galleryTitles).map(async lens=>{
    try{
      const response=await fetch('data/'+lens+'.json');
      if(!response.ok)throw Error(response.status);
      data.galleries[lens]=gallery(collection(await response.json(),data.centres,lens),actions);
    }catch(error){
      (data.missing??=[]).push(lens+'.json');
      console.warn(lens,error);
    }
  }));
}

function gallery(model,{openModal,requestDraw,update,reset,switchLens,locate}){
  const modal=document.getElementById('modal');
  const {works,venues,index,artists,select,groups,sites,lens}=model;
  const architecture=lens==='brutalism';
  const storageKey='serbia-civ.'+(sites?lens:'art')+'.v1';
  const fields=sites?{region:'All regions',city:'All cities',artist:architecture?'All architects':'All designers',
    era:'All decades',type:architecture?'All uses':'All themes',...(architecture?{style:'All styles'}:{})}:artFields;
  const quizButton=sites?'':'<button data-action="quiz">Art quiz</button>';
  const savedLabel=sites?'Saved places':'Saved works';
  const caption=architecture?'Includes related modernist buildings. Filter by style to narrow the selection.':
    sites?'Dates and designer credits refer to the featured monument or complex.':
    'Collection records · Check with the museum before visiting.';
  const listings=[...venues.values()];
  const authors=unique(works.flatMap(model.authors));
  const images=new Map();
  let saved=new Set(),persistent=true;
  try{saved=new Set(JSON.parse(localStorage.getItem(storageKey)||'[]').filter(id=>index.has(id)));}
  catch{persistent=false;}
  let filters={},current=null,mode='',page=0,question;
  let rows=works,cities=groups(works,true),museums=groups(works,false);
  function filter(next){
    filters=next;
    page=0;
    rows=select(filters,saved);
    cities=groups(rows,true);museums=groups(rows,false);
  }
  function image(id){
    if(!images.has(id)){
      const img=new Image();
      img.onload=requestDraw;img.src=imgUrl(index.get(id));
      images.set(id,img);
    }
    return images.get(id);
  }
  function draw(ctx,options){
    const detail=options.scale>=3;
    drawGalleryMap(ctx,detail||lens==='memorials'?museums:cities,{...options,image,detail,label:named});
  }
  function preview(area){
    const towns=new Set(listings.filter(v=>v.city===area||v.area===area).map(v=>v.city));
    return [...towns].map(city=>previewTown(city,area)).join('');
  }
  function previewTown(city,area){
    const local=works.filter(w=>w.city===city);
    if(!local.length)return '';
    return `<section class="art-preview" data-collection="${lens}" data-town="${esc(city)}"><h3>${galleryTitles[lens]}${city===area?'':' · '+placeName(city)}</h3>
      <div>${local.slice(0,3).map(w=>card(w,true)).join('')}</div>
      <button class="pr-link" data-gallery="${esc(city)}"><span>Browse collection</span> (${local.length}) ↗</button></section>`;
  }
  function options(key){
    if(sites&&['type','style','era'].includes(key))return unique(works.map(w=>w[key])).map(k=>[k,k]);
    if(key==='era')return Object.entries(periods);
    if(key==='type')return Object.entries(types);
    if(key==='artist')return authors.map(a=>[a,a]);
    if(key==='region')return Object.entries(areaLabels);
    const local=listings.filter(v=>!filters.region||v.region===filters.region);
    if(key==='city')return unique(local.map(v=>v.city)).map(c=>[c,placeName(c)]);
    return local.filter(v=>!filters.city||filters.city===v.city)
      .map(v=>[v.id,named(v)]).sort((a,b)=>sort(a[1],b[1]));
  }
  function selector(key){
    const heading=fields[key];
    return `<select aria-label="${heading}" data-filter="${key}"><option value="">${heading}</option>
      ${options(key).map(([value,name])=>`<option value="${esc(value)}" ${filters[key]===value?'selected':''}>${esc(name)}</option>`).join('')}</select>`;
  }
  function counts(){
    const count=(n,singular,plural)=>`${n} <span>${n===1?singular:plural}</span>`;
    const items=sites?(architecture?count(rows.length,'building','buildings'):count(rows.length,'memorial site','memorial sites')):
      count(rows.length,'artwork','artworks')+' · '+count(museums.length,'museum','museums');
    return `<span class="art-stats">${items} · ${count(cities.length,'location','locations')}</span>`;
  }
  function heading(){
    return [filters.museum&&named(venues.get(filters.museum)),filters.city&&placeName(filters.city),
      filters.region&&translate(areaLabels[filters.region]),filters.artist,filters.type&&translate(types[filters.type]||filters.type),
      filters.style&&translate(filters.style),filters.era&&translate(periods[filters.era]||filters.era),filters.saved&&translate(savedLabel)].filter(Boolean);
  }
  function mount(root){
    root.innerHTML=`<div class="art-key">${counts()}
      ${heading().length?`<strong>${literal(heading().join(' · '))}</strong>`:''}
      <button class="art-primary" data-action="browse">Browse collection</button>
      <div>${quizButton}
      <button data-action="${heading().length?'reset':'saved'}">${heading().length?'Clear filters':savedLabel}</button></div></div>`;
    root.querySelector('.art-key').onclick=click;
  }
  function sync(){
    update(lens);
  }
  function render(content){
    openModal(`<div class="art-gallery" data-gallery-lens="${lens}">${content}</div>`);
    const body=modal.querySelector('.art-gallery');
    body.onclick=click;
    body.onchange=e=>{
      const key=e.target.dataset.filter;
      if(!key)return;
      const next={...filters,[key]:e.target.value};
      if(key==='region')delete next.city;
      if(key==='city'||key==='region')delete next.museum;
      filter(next);browse();
      modal.querySelector(`select[data-filter="${key}"]`).focus({preventScroll:true});
    };
    sync();
  }
  function browse(){
    current=null;mode='gallery';
    const last=Math.max(0,Math.ceil(rows.length/pageSize)-1);
    page=Math.min(last,page);
    const venue=!sites&&museums.length===1?museums[0].place:null;
    const title=venue?named(venue):heading()[0]||translate(galleryTitles[lens]);
    const pager=last?`<div class="art-pager"><button data-action="prev" aria-label="Previous page" ${page?'':'disabled'}>←</button>
      ${page+1} / ${last+1}<button data-action="next" aria-label="Next page" ${page===last?'disabled':''}>→</button></div>`:'';
    render(`<div class="art-header"><div><div class="eyebrow">Serbia Civ · <span>${sites?'Places':'Museum collections'}</span></div>
      <h2>${literal(title)}</h2>${counts()}${venue?venueLinks(venue):''}</div>
      <div class="art-actions">${quizButton}
      <button data-action="saved" aria-pressed="${!!filters.saved}"><span>${savedLabel}</span> · ${saved.size}</button>
      <button data-action="map" class="art-primary" ${rows.length?'':'disabled'}>Show on map</button></div></div>
      <div class="art-filters ${lens}">${Object.keys(fields).map(selector).join('')}</div>
      <div class="art-bar"><span>${displays[venue?.display]||caption}</span>
      ${heading().length?'<button data-action="reset">Clear filters</button>':''}${pager}</div>
      ${rows.length?`<div class="art-grid">${rows.slice(page*pageSize,(page+1)*pageSize).map(w=>card(w)).join('')}</div>`:
        `<p class="art-empty">${sites?'No places match these filters.':filters.saved&&!saved.size?'Save a work from its detail page to see it here.':'No works match these filters.'}</p>`}
      <div class="art-bar"><small>Wikimedia Commons · <span>Open a record for image credits and licensing.</span></small>${pager}</div>`);
  }
  function back(){
    return '<button data-action="browse">← <span>Collection</span></button>';
  }
  function saveLabel(){
    return saved.has(current.id)?'★ <span>Saved</span>':'☆ <span>'+(sites?'Save place':'Save work')+'</span>';
  }
  function view(w){
    current=w;mode='work';
    const pos=rows.indexOf(w),v=venues.get(w.museum);
    page=Math.max(0,Math.floor(pos/pageSize));
    if(sites){viewSite(w,pos);return;}
    const places=w.artist?unique(works.filter(r=>r.artist===w.artist).map(r=>r.city)):[];
    const bio=artists[w.artist];
    const [birthplace,entity]=model.birthplaces[w.artist]||[];
    render(`<div class="art-nav">${back()}${rows.length>1?`<div class="art-pager">
      <button data-action="prev" aria-label="Previous work">←</button>
      ${pos+1} / ${rows.length}<button data-action="next" aria-label="Next work">→</button></div>`:''}</div>
      <article class="art-feature">${figure(w)}
      <section><div class="eyebrow"><span>${types[w.type]}</span> · ${literal(year(w.date))}</div>
        <h2>${literal(named(w))}</h2>
        <div class="art-by">${w.artist?literal(w.artist):'<span>Artist unrecorded</span>'}</div>
        <div class="art-links">${bio?link(bio,'Artist on Wikipedia'):''}
        ${w.catalogue?link(w.catalogue,'Google Arts & Culture'):''}</div>
        ${birthplace?`<small><span>Born in</span> · ${link(entity?'https://www.wikidata.org/wiki/'+entity+'#P19':bio,birthplace)}</small>`:''}
        ${w.note?`<p>${esc(w.note)}</p>`:''}
        ${w.medium?`<p><span>Medium</span> · <span>${esc(w.medium)}</span></p>`:''}
        <div class="art-holder"><div class="eyebrow">${placeName(v.city)} · <span>${areaLabels[v.region]}</span></div>
        <h3>${literal(named(v))}</h3>${venueLinks(v)}
        <p>${displays[v.display]||(w.permanent?'Documented permanent exhibition. Confirm availability before visiting.':'In the collection. Current display is unconfirmed.')}</p>
        ${v.locationSource==='seat'?'<p>Approximate location at the town centre.</p>':''}</div>
        ${w.artist?`<small><span>Works by this artist</span> · ${literal(places.map(placeName).join(', '))}</small>`:''}
        <div class="art-actions"><button data-action="save" aria-pressed="${saved.has(w.id)}">${saveLabel()}</button>
        ${w.related?`<button data-action="related"><span>Compare with</span> · ${placeName(index.get(w.related).city)}</button>`:''}
        ${w.artist?'<button data-action="artist">Map this artist</button>':''}
        <button class="art-primary" data-action="venue">Explore museum</button></div>
        <small class="art-storage" ${persistent?'hidden':''}>Saved for this session only.</small>
      </section></article>`);
  }

  function viewSite(w,pos){
    const note=named({title:w.note,sr:w.noteSr});
    const approximate=w.locationSource==='seat';
    const mapUrl='https://www.openstreetmap.org/?mlat='+w.lat+'&mlon='+w.lon+'#map=17/'+w.lat+'/'+w.lon;
    const nav=rows.length>1?`<div class="art-pager">
      <button data-action="prev" aria-label="Previous place">←</button>${pos+1} / ${rows.length}
      <button data-action="next" aria-label="Next place">→</button></div>`:'';
    render(`<div class="art-nav">${back()}${nav}</div>
      <article class="art-feature">${figure(w)}
      <section><div class="eyebrow">${placeName(w.city)} · <span>${areaLabels[w.region]}</span></div>
        <h2>${literal(named(w))}</h2>
        <div class="art-by"><span>${w.type}</span> · ${literal(year(w.date))}</div>
        ${w.style?`<p><span>${w.style}</span></p>`:''}
        <div class="art-holder">
        ${w.artist?`<small><span>${architecture?'Architecture':'Design'}</span> · ${literal(w.artist)}</small>`:''}
        <p>${literal(note)}</p>
        <div class="art-links">${link(w.url,architecture?'Building reference':'Memorial history')}${approximate?'':link(mapUrl,'OpenStreetMap')}</div>
        ${approximate?'<p>Approximate location at the town centre.</p>':''}</div>
        <div class="art-actions"><button data-action="save" aria-pressed="${saved.has(w.id)}">${saveLabel()}</button>
        ${model.authors(w).map(name=>`<button data-action="artist" data-author="${esc(name)}"><span>Map this designer</span>${name===w.artist?'':' · '+literal(name)}</button>`).join('')}
        <button class="art-primary" data-action="locate">Locate on map</button></div>
        <small class="art-storage" ${persistent?'hidden':''}>Saved for this session only.</small>
      </section></article>`);
  }
  function quiz(){
    current=null;mode='quiz';
    const pool=works.filter(w=>w.artist&&w.type==='P');
    const work=sample(pool.filter(w=>w!==question?.work));
    const choices=new Set([work.artist]);
    while(choices.size<4)choices.add(sample(pool).artist);
    question={work,answered:false};
    render(`<div class="art-nav">${back()}</div><div class="art-feature">
      ${figure(work,true)}
      <section><div class="eyebrow">Art quiz</div><h2>Who painted this?</h2>
      <div class="art-choices">${[...choices].sort(sort).map(a=>`<button data-guess="${esc(a)}">${literal(a)}</button>`).join('')}</div>
      <div class="art-answer" aria-live="polite"></div></section></div>`);
  }
  function answer(guess){
    if(question.answered)return;
    const w=question.work;
    question.answered=true;
    for(const b of modal.querySelectorAll('[data-guess]')){
      b.disabled=true;b.classList.toggle('correct',b.dataset.guess===w.artist);
    }
    modal.querySelector('.art-answer').innerHTML=`<p><strong>${guess===w.artist?'Correct!':'The artist is'}</strong>
      ${literal(w.artist)} · ${literal(named(w))} · ${literal(year(w.date))} · ${placeName(w.city)}</p>
      <div class="art-actions"><button data-action="reveal">View artwork</button>
      <button class="art-primary" data-action="quiz">Next question</button></div>`;
  }
  let mapFilters={};
  function map(next){
    filter(next);mapFilters=filters;
    mode='';current=null;
    if(modal.open)modal.close();
    sync();reset();
  }
  function move(delta){
    if(mode==='work'&&rows.length)view(rows[(rows.indexOf(current)+delta+rows.length)%rows.length]);
    else if(mode==='gallery'){page=Math.max(0,page+delta);browse();}
  }
  function click(e){
    const b=e.target.closest('button');
    if(!b)return;
    const {action,art,guess}=b.dataset;
    if(art){view(index.get(+art));return;}
    if(guess){answer(guess);return;}
    switch(action){
      case 'browse':
        if(current&&filters.saved&&!saved.has(current.id)){
          const oldPage=page;filter(filters);page=oldPage;
        }
        browse();break;
      case 'map':map(filters);break;
      case 'locate':{
        const place=current;
        map({});locate(place);break;
      }
      case 'artist':map({artist:b.dataset.author||current.artist});break;
      case 'related':{
        const other=index.get(current.related);
        filter({museum:other.museum});view(other);break;
      }
      case 'venue':filter({museum:current.museum});browse();break;
      case 'reset':if(mode){filter({});browse();}else map({});break;
      case 'saved':filter(filters.saved?{}:{saved:true});browse();break;
      case 'quiz':quiz();break;
      case 'reveal':filter({});view(question.work);break;
      case 'prev':move(-1);break;
      case 'next':move(1);break;
      case 'save':
        if(saved.has(current.id))saved.delete(current.id);else saved.add(current.id);
        try{localStorage.setItem(storageKey,JSON.stringify([...saved]));}
        catch{persistent=false;}
        modal.querySelector('.art-storage').hidden=persistent;
        b.innerHTML=saveLabel();b.setAttribute('aria-pressed',saved.has(current.id));break;
    }
  }

  modal.addEventListener('close',()=>{
    // A previous dialog's queued close can arrive after search reopens this gallery.
    if(!mode||(modal.open&&modal.querySelector('.art-gallery')?.dataset.galleryLens===lens))return;
    mode='';current=null;
    filter(mapFilters);
    if(!rows.length)filter(mapFilters={});
    sync();
  });
  modal.addEventListener('keydown',e=>{
    if(mode!=='work'||!['ArrowRight','ArrowLeft'].includes(e.key))return;
    e.preventDefault();move(e.key==='ArrowRight'?1:-1);
  });
  function open(place,fromMap=false){
    switchLens(lens);
    if(sites&&place.kind!=='art-city'){
      if(!fromMap)filter({});
      view(index.get(place.id));return;
    }
    if(place.kind==='artwork'){
      filter({});view(place);return;
    }
    const next=fromMap?{...mapFilters}:{};
    if(place.kind==='museum')next.museum=place.id;
    else next.city=place.city;
    filter(next);
    if(sites&&rows.length===1)view(rows[0]);else browse();
  }
  function write(params){
    for(const key of Object.keys(fields))if(filters[key])params.set('art-'+key,filters[key]);
    if(filters.saved)params.set('art-saved','1');
    if(mode==='gallery')params.set('gallery','1');
    if(current)params.set(sites?'site':'art',current.id);
  }
  function restore(params){
    const next={};
    for(const key of Object.keys(fields)){
      const value=params.get('art-'+key);
      if(value&&options(key).some(([id])=>id===value))next[key]=value;
    }
    if(params.has('art-saved')&&saved.size)next.saved=true;
    filter(next);
    const work=index.get(Number(params.get(sites?'site':'art')));
    if(work){
      if(!rows.includes(work))filter({});
      view(work);
    }else if(params.has('gallery'))browse();
    else{
      if(!rows.length)filter({});
      mapFilters=filters;
      sync();
    }
  }
  return {venues:listings,works,draw,preview,open,mount,write,restore,browse,
    fromCity:(city,id)=>{switchLens(lens);filter({city});if(id)view(index.get(+id));else browse();}};
}
