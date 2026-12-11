import {createScatter} from './usaciv/ext/advisors/core/scatter.js';
import {esc} from './usaciv/format.js';
import {changeLabel,growthKeys} from './economic-geography.js?v=baa9c5d8c3';

const measures={
  'salary-growth':{label:'Net salary growth',fmt:changeLabel},
  'employment-growth':{label:'Employment growth',fmt:changeLabel},
  net:{label:'Net salary · end year (RSD)',fmt:n=>Math.round(n).toLocaleString('en-GB')},
  employed:{label:'Employed residents · end year',fmt:n=>Math.round(n).toLocaleString('en-GB')}
};
const dotColor = '#ecc478';
const number=new Intl.NumberFormat('en-GB');
const norm=s=>s.toLowerCase().replaceAll('đ','dj').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const matches=(p,term)=>norm(p.name).includes(term)||(p.name==='Belgrade'&&'beograd београд'.includes(term));
const labels={'salary-growth':'Salary growth','employment-growth':'Employment growth'};
const choices=items=>items.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');

export function mountGrowthExplorer(panel,atlas,actions){
  const years=atlas.municipalEconomy.years;
  const regions=atlas.provinces.filter(p=>p.annual);
  const byId=new Map(regions.map(p=>[p.id,p]));
  let chosen=null,hot=null,active=null,sort='salary-growth',desc=true;
  const state=new URLSearchParams(location.hash.slice(1));
  panel.innerHTML='<div class="gx-heading"><div><span class="eyebrow">RZS · MUNICIPAL EXPLORER</span><h2>Pay and employment</h2></div><button type="button" class="gx-close" aria-label="Close Explorer">×</button></div>'+
    '<div class="gx-options"><label>From<select id="gx-from"></select></label><label>To<select id="gx-to"></select></label><label>Colour map by<select id="gx-map">'+choices(Object.entries(labels))+'</select></label></div>'+
    '<div class="gx-plot"></div><details class="gx-axes"><summary>Chart axes and sources</summary><div class="gx-axis-pickers">'+['X','Y'].map(a=>'<label>'+a+' axis<select id="gx-'+a+'">'+choices(Object.entries(measures).map(([k,m])=>[k,m.label]))+'</select></label>').join('')+'</div><p>Each dot is one mapped municipality or whole city. Pay is average net monthly salary in current dinars. Growth is the percentage change between the selected years.</p><p class="gx-sources"></p></details>'+
    '<div class="gx-filter"><button type="button" id="gx-quadrant">Pay up, employment down</button><button type="button" id="gx-clear" disabled>Clear selection</button></div>'+
    '<div class="gx-active" aria-live="polite"></div><div class="gx-results"><label class="sr-only" for="gx-search">Find a municipality</label><input type="search" id="gx-search" placeholder="Find a municipality…" autocomplete="off"><strong class="gx-count" aria-live="polite"></strong></div>'+
    '<div class="gx-table" tabindex="0" role="region" aria-label="Municipal growth ranking"><table><thead><tr>'+[['name','Municipality'],['salary-growth','Net pay'],['employment-growth','Employment']].map(([key,label])=>'<th scope="col"><button type="button" data-sort="'+key+'">'+label+'</button></th>').join('')+'</tr></thead><tbody></tbody></table></div>'+
    '<button type="button" id="gx-directory">Browse place directory</button>';
  const get=s=>panel.querySelector(s);
  const from=get('#gx-from'),to=get('#gx-to'),map=get('#gx-map'),xAxis=get('#gx-X'),yAxis=get('#gx-Y');
  const search=get('#gx-search'),body=get('tbody'),summary=get('.gx-active');
  map.value=growthKeys.includes(actions.lens())?actions.lens():growthKeys[0];
  xAxis.value=Object.hasOwn(measures,state.get('x'))?state.get('x'):growthKeys[0];
  yAxis.value=Object.hasOwn(measures,state.get('y'))?state.get('y'):growthKeys[1];
  const plot=createScatter(get('.gx-plot'),{height:208,points:[]});
  function setYears(){
    const [a,b]=atlas.growthPeriod;
    from.innerHTML=choices(years.slice(0,-1).map(y=>[y,y]));
    to.innerHTML=choices(years.filter(y=>y>a).map(y=>[y,y]));
    from.value=String(a);to.value=String(b);
    const econ=atlas.municipalEconomy;
    get('.gx-sources').innerHTML=atlas.growthPeriod.map(y=>y+' <a target="_blank" rel="noreferrer" href="'+esc(econ.salarySources[y])+'">earnings</a> · <a target="_blank" rel="noreferrer" href="'+esc(econ.employmentSources[y])+'">employment</a>').join('<br>');
  }
  function value(p,key){
    if(growthKeys.includes(key))return p.metrics[key];
    return p.annual[key][years.indexOf(atlas.growthPeriod[1])];
  }
  function filtered(){return regions.filter(p=>(!chosen || chosen.has(p.id)) && matches(p,norm(search.value.trim())));}
  function updateMap(){
    const ids=(chosen || search.value.trim())?new Set(filtered().map(p=>p.id)):null;
    actions.highlight(ids,hot||active);
    return ids;
  }
  function drawRows(){
    const rows=filtered().sort((a,b)=>sort==='name'?(desc?-1:1)*a.name.localeCompare(b.name,'sr-Latn'):(desc?-1:1)*(a.metrics[sort]-b.metrics[sort])||a.name.localeCompare(b.name,'sr-Latn'));
    body.innerHTML=rows.map(p=>'<tr'+(p.id===active?' class="gx-selected"':'')+'><th scope="row"><button type="button" data-region="'+esc(p.id)+'">'+esc(p.name)+'</button></th><td>'+changeLabel(p.metrics[growthKeys[0]])+'</td><td>'+changeLabel(p.metrics[growthKeys[1]])+'</td></tr>').join('');
    get('.gx-count').textContent=rows.length+' / '+regions.length;
    get('.gx-plot').classList.toggle('gx-empty',!rows.length);
    get('#gx-clear').disabled=!chosen && !active && !search.value;
    for(const btn of panel.querySelectorAll('[data-sort]'))btn.parentElement.setAttribute('aria-sort',btn.dataset.sort===sort?(desc?'descending':'ascending'):'none');
    summary.replaceChildren();
    if(active && byId.has(active)){
      const p=byId.get(active),[i,j]=atlas.growthPeriod.map(y=>years.indexOf(y));
      summary.innerHTML='<strong>'+esc(p.name)+'</strong><small>Average monthly net pay · '+number.format(p.annual.net[i])+' → '+number.format(p.annual.net[j])+' RSD ('+changeLabel(p.metrics['salary-growth'])+')</small>'+
        '<small>Registered employed residents · '+number.format(p.annual.employed[i])+' → '+number.format(p.annual.employed[j])+' ('+changeLabel(p.metrics['employment-growth'])+')</small><button type="button" id="gx-city">Open City View</button>';
      get('#gx-city').onclick=()=>actions.city(p);
      const city=actions.localCity(p);
      if(city){
        const button=document.createElement('button');button.type='button';
        button.textContent=city==='Novi Sad'?'Explore census settlements':'Explore city municipalities';
        button.onclick=()=>actions.inside(city);summary.append(button);
      }
    }
  }
  function pick(id){
    active=id;hot=null;
    if(chosen&&!chosen.has(id))chosen=null;
    if(!matches(byId.get(id),norm(search.value.trim())))search.value='';
    plot.setHot(id);plot.setSelected(updateMap());drawRows();
    const row=body.querySelector('.gx-selected'),box=get('.gx-table');
    if(row){
      const delta=row.getBoundingClientRect().top-box.getBoundingClientRect().top;
      if(delta<32 || delta>box.clientHeight-row.offsetHeight)box.scrollTop+=delta-34;
    }
  }
  function replot(){
    const points=regions.map(p=>({key:p.id,label:p.name,x:value(p,xAxis.value),y:value(p,yAxis.value)}));
    plot.update({points,height:208,radius:4.1,x:measures[xAxis.value],y:measures[yAxis.value],color:()=>dotColor,
      ariaLabel:measures[yAxis.value].label+' against '+measures[xAxis.value].label+'. Arrow keys inspect municipalities. Enter selects one.',
      refY:growthKeys.includes(yAxis.value)?[{v:0,label:'0%'}]:[],
      onHover:p=>{hot=p?.key;updateMap();},onClick:p=>pick(p.key),
      onBrush:ids=>{chosen=ids;active=null;hot=null;search.value='';updateMap();drawRows();}
    });
    plot.setSelected(updateMap());drawRows();
  }
  function persist(){actions.save(xAxis.value,yAxis.value);}
  function resetFilter(){chosen=null;active=null;hot=null;search.value='';plot.setHot(null);plot.setSelected(null);updateMap();drawRows();}
  for(const select of [from,to])select.onchange=()=>{
    const start=Number(from.value),end=Number(to.value);
    actions.period(start,end>start?end:years.find(y=>y>start));setYears();resetFilter();replot();persist();
  };
  map.onchange=()=>{actions.map(map.value);persist();};
  xAxis.onchange=yAxis.onchange=()=>{resetFilter();replot();persist();};
  search.oninput=()=>{hot=active=null;plot.setHot(null);plot.setSelected(updateMap());drawRows();};
  get('#gx-clear').onclick=resetFilter;
  get('#gx-quadrant').onclick=()=>{
    chosen=new Set(regions.filter(p=>p.metrics['salary-growth']>0 && p.metrics['employment-growth']<0).map(p=>p.id));
    active=hot=null;search.value='';plot.setHot(null);plot.setSelected(updateMap());drawRows();
  };
  get('thead').onclick=e=>{const btn=e.target.closest('[data-sort]');if(!btn)return;const key=btn.dataset.sort;desc=sort===key?!desc:key!=='name';sort=key;drawRows();btn.focus();};
  function hover(id){
    if((id||null)===hot)return;
    hot=id||null;plot.setHot(hot||active);updateMap();
  }
  body.onpointerover=e=>hover(e.target.closest('tr')?.querySelector('[data-region]')?.dataset.region);
  body.onpointerleave=()=>hover(null);
  body.onclick=e=>{const btn=e.target.closest('[data-region]');if(btn){pick(btn.dataset.region);body.querySelector('[data-region="'+btn.dataset.region+'"]')?.focus({preventScroll:true});}};
  get('.gx-close').onclick=actions.close;
  get('#gx-directory').onclick=actions.directory;
  setYears();replot();persist();
  return {pick,hover,destroy(){plot.destroy();}};
}
