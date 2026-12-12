import {esc} from './usaciv/format.js';
import {createMunicipalComparison,loadMunicipalEconomy} from './municipal-economy.js';

const labels={
  gdp:['Gross domestic product','Serbia’s total economic output at current market prices. Values are in billions of euros.'],
  'per-capita':['GDP per person','GDP at current prices divided by the resident population, in euros per person.'],
  growth:['Real GDP growth','Annual change in GDP after adjusting for price changes.']
};
const number=new Intl.NumberFormat('en-GB',{maximumFractionDigits:1,minimumFractionDigits:1});
function format(key,value) {
  if(!Number.isFinite(value))return 'Unavailable';
  if(key==='gdp')return '€'+(value/1000).toFixed(2)+'bn';
  if(key==='per-capita')return '€'+value.toLocaleString('en-GB');
  return number.format(value)+'%';
}
const groups=[['Output and investment',['gdp','per-capita','growth','investment']],['Prices and labour',['inflation','employment','unemployment']]];
const contexts={gdp:'Current prices','per-capita':'Per resident',growth:'Annual change',investment:'Share of GDP',inflation:'Annual average',employment:'Ages 20–64',unemployment:'Labour force, ages 15–74'};

function trend(key,records,year,label) {
  const values=records.map(r=>r.value).filter(Number.isFinite);
  if(!values.length)return '<p>No published observations for these years.</p>';
  const low=Math.min(...values),high=Math.max(...values);
  const range=high-low||Math.max(Math.abs(high)*.08,1);
  const points=records.map((r,i)=>({
    x:54+i*392/Math.max(1,records.length-1),
    y:76-(r.value-low)*44/range,
    ...r
  }));
  let stroke='',broken=true;
  for(const p of points){
    if(!Number.isFinite(p.value)){broken=true;continue;}
    stroke+=(broken?'M':'L')+p.x+' '+p.y+' ';broken=false;
  }
  const circles=points.map(p=>{
    const active=p.year===year;
    const point=Number.isFinite(p.value)?`<circle cx="${p.x}" cy="${p.y}" r="${active?5:3.5}" fill="${active?'#a57732':'#4f7460'}" stroke="#faf8ef" stroke-width="1.5"/><text x="${p.x}" y="${p.y-12}" class="trend-value">${format(key,p.value)}${p.flag?'*':''}</text>`:'';
    return point+`<text x="${p.x}" y="109" class="trend-year">${p.year}</text>`;
  }).join('');
  const desc=points.map(p=>p.year+' '+format(key,p.value)+(p.status?' ('+p.status+')':'')).join(', ');
  return `<svg class="econ-trend" viewBox="0 0 500 120" role="img" aria-label="${esc(label+': '+desc)}"><path d="M36 92H464" stroke="#c8c7b6" fill="none"/><path d="${stroke}" stroke="#4f7460" stroke-width="2.5" fill="none"/>${circles}</svg>`;
}

export function openEconomy(openModal,economy,additional) {
  const all={...economy.series,...additional.series};
  const years=additional.years;
  const initial=new URLSearchParams(location.hash.slice(1));
  const requestedYear=Number(initial.get('advisorYear')??(initial.has('lens')?null:initial.get('year')));
  let active=Object.hasOwn(all,initial.get('series'))?initial.get('series'):'gdp', year=years.includes(requestedYear)?requestedYear:years.at(-1);
  let municipalView=initial.get('view')==='municipalities', updateMunicipal, loadingMunicipal=false;
  let picked=[initial.get('a'),initial.get('b')];
  const title=k=>all[k].label || labels[k][0];
  openModal('<div class="eyebrow">THE ECONOMY ADVISOR · SERBIA</div><div class="econ-heading"><h2>Serbia’s economy</h2><label>Year <select id="economy-year">'+years.map(y=>'<option>'+y+'</option>').join('')+'</select></label></div><div class="econ-views" role="group" aria-label="Economic geography"><button type="button" id="econ-national-view">National overview</button><button type="button" id="econ-municipal-view">Compare municipalities</button></div><div id="econ-national"><div id="economy-cards"></div><section id="economy-trend"></section></div><section id="econ-municipal" aria-label="Municipal comparison" hidden></section>');
  const cards=document.querySelector('#economy-cards'),chart=document.querySelector('#economy-trend'),selector=document.querySelector('#economy-year');
  const panel=document.querySelector('#econ-municipal'),national=document.querySelector('#econ-national');
  const localButton=document.querySelector('#econ-municipal-view'),nationalButton=document.querySelector('#econ-national-view');
  selector.value=String(year);
  function render(){
    cards.innerHTML=groups.map(([name,keys])=>'<h3>'+name+'</h3><div class="econ-grid">'+keys.map(key=>{
      const row=all[key].records.find(r=>r.year===year);
      return `<button type="button" data-series="${key}" aria-pressed="${key===active}"><span>${esc(title(key))}</span><strong>${format(key,row?.value)}${row?.flag?'<sup>*</sup>':''}</strong><small>${esc(contexts[key])}</small></button>`;
    }).join('')+'</div>').join('')+(Object.values(all).some(item=>item.records.some(r=>r.year===year && r.flag==='p'))?'<small class="econ-flags">* Provisional Eurostat observation</small>':'');
    const item=all[active], record=item.records.find(r=>r.year===year);
    const flags=[...new Set(item.records.filter(r=>r.flag).map(r=>r.status||r.flag))];
    chart.innerHTML='<h3>'+esc(title(active))+' · '+years[0]+'–'+years.at(-1)+'</h3><p>'+esc(item.description||labels[active][1])+'</p>'+
      trend(active,item.records,year,title(active))+(flags.length?'<small>* '+esc(flags.join(', '))+'.</small>':'')+
      '<p class="econ-source"><a href="'+esc(item.url)+'" target="_blank" rel="noreferrer">Eurostat · '+esc(item.code)+'</a> · Updated '+esc(item.updated.slice(0,10))+'</p>'+
      (record?.flag?'<span class="sr-only">'+esc(record.status)+'</span>':'');
  }
  cards.onclick=e=>{
    const button=e.target.closest('[data-series]');
    if(!button)return;
    active=button.dataset.series;saveView();render();cards.querySelector('[data-series="'+active+'"]').focus({preventScroll:true});
  };
  function saveView(){
    const state=new URLSearchParams(location.hash.slice(1));
    for(const key of ['view','advisorYear','series','a','b'])state.delete(key);
    if(municipalView){
      state.set('view','municipalities');
      if(picked.every(Boolean)){state.set('a',picked[0]);state.set('b',picked[1]);}
    }
    if(active!=='gdp')state.set('series',active);
    state.set('advisorYear',String(year));
    history.replaceState(null,'','#'+state);
  }
  async function showView(){
    national.hidden=municipalView;
    panel.hidden=!municipalView;
    localButton.setAttribute('aria-pressed',String(municipalView));
    nationalButton.setAttribute('aria-pressed',String(!municipalView));
    if(!municipalView){render();return;}
    if(updateMunicipal){updateMunicipal(year);return;}
    if(loadingMunicipal)return;
    loadingMunicipal=true;
    panel.innerHTML='<p role="status">Loading RZS municipal data…</p>';
    try{
      const local=await loadMunicipalEconomy();
      if(!panel.isConnected)return;
      updateMunicipal=createMunicipalComparison(panel,local,initial,ids=>{picked=ids;saveView();});
      updateMunicipal(year);
    }catch{
      panel.innerHTML='<p role="status">Could not load the RZS comparison.</p><button type="button">Try again</button>';
      panel.querySelector('button').onclick=showView;
    }finally{loadingMunicipal=false;}
  }
  nationalButton.onclick=()=>{municipalView=false;saveView();showView();};
  localButton.onclick=()=>{municipalView=true;saveView();showView();};
  selector.onchange=()=>{year=Number(selector.value);saveView();showView();};
  showView();
}
