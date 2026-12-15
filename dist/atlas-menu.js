import {galleryTitles} from './art-collection.js';
import {indicators,indicatorGroups} from './indicators.js';
import {hints} from './lens-preview.js';
import {svgIcon} from './usaciv/icons.js';
import {municipalLenses} from './municipal-lenses.js?v=3f6f2e278e';

const groups=[
  ['Terrain','terrain',[
    ['terrain','Terrain','terrain',['#5d8054','#acb477','#b5a082','#f1e9cd']],
    ['landcover','Land cover','l-forest',['#476b48','#96a070','#d7b772','#a66853']],
    ['elevation','Elevation','w-natural',['#bbc894','#9f9e74','#8e8364','#ece4cd']]
  ]],
  ['People','g-people',[
    ['cities','Cities & towns','l-developed',['#c8cfa0','#9bab86','#678485']],
    ['population','Population','pop',['#dfd5ab','#b8a46c','#896b38']],
    ['density','Population density','l-density'],
    ['city-detail','Inside cities','d-government-plaza',['#e3d5ab','#bdc69c','#85af98','#4a8d88']]
  ]],
  ['Through time','g-prosperity',[
    ['census','Census population','pop'],['population-change','Population change','l-density'],
    ['migration','Internal migration','l-commute'],['pay-history','Net monthly pay','l-income'],
    ['employment-history','Employed residents','i-management']
  ]],
  ['Economy','g-prosperity',[
    ['employment','Registered jobs','i-management'],['salary-growth','Net salary growth','l-income'],
    ['employment-growth','Employment growth','y-production'],['workplace','Where people work','l-commute']
  ]],
  ['Workforce','i-manufacturing',[
    ['manufacturing','Manufacturing','i-manufacturing'],['agriculture','Farm workers','i-agriculture'],
    ['professionals','Professionals','i-professional'],['specialization','Specialization','d-industrial-zone']
  ]],
  ['Resources','resources',[
    ['farms','Farm resources','y-food',['#c8aa57','#937645','#9b4860','#8772a0']],
    ['industry','Power & mines','r-coal_mine',['#b99a56','#728585','#73604b']]
  ]],
  ['Culture & travel','y-culture',[
    ['museums','Museums & Art','y-culture',['#b88f53','#92503e','#58747d']],
    ['brutalism','Brutalist Architecture','w-landmark',['#bbb9ae','#858880','#545f62']],
    ['memorials','Memorial Parks','w-park',['#bbc0ae','#8c965a','#73513a']],
    ['heritage','Heritage','w-landmark',['#dec999','#b99458','#8f705c']],
    ['parks','Natural wonders','w-park',['#d7cf95','#7a9a68','#49695c']],
    ['tourism','Seasonal tourism','i-accommodation']
  ]],
  ...indicatorGroups
];
const items=new Map(groups.flatMap(([, ,entries])=>entries.map(([id,name,icon,ramp])=>[id,{id,name,icon,ramp}])));
const quickNames={density:'Density',farms:'Farms','salary-growth':'Net pay','employment-growth':'Employment',workplace:'Workplaces',tourism:'Tourism'};
const storageKey='serbia-civ.recent-lenses.v1';
const q=selector=>document.querySelector(selector);
const icon=(id,size=18)=>svgIcon(id,{size});

function recentLenses(){
  let ids=[];
  try{const stored=JSON.parse(localStorage.getItem(storageKey));if(Array.isArray(stored))ids=stored;}catch{}
  return [...new Set([...ids,'density','farms','salary-growth'])].filter(id=>id!=='terrain'&&items.has(id)).slice(0,3);
}

export function createAtlasMenu({shareView,preview,chooseLens,showEconomy,showExplorer,showDirectory,showSources}){
  const catalogue=q('#lens-catalogue'),key=q('#map-key'),advisors=q('#advisors-panel'),share=q('#share-panel');
  const panels=new Map([[catalogue,q('#lenses-button')],[key,q('#key-button')],[advisors,q('#advisors-button')],[share,q('#share-button')]]);
  const quick=q('#quick-lenses'),tiles=q('#lens-groups');
  const topic=q('#lens-topic');
  for(const [name] of groups)topic.add(new Option(name,name));
  function filterTopics(){
    tiles.classList.toggle('filtered',Boolean(topic.value));
    Array.from(tiles.children).forEach((section,i)=>section.hidden=!!topic.value && groups[i][0]!==topic.value);
    tiles.scrollTop=0;
  }
  topic.onchange=filterTopics;
  let active='terrain',recent=recentLenses(),keyWanted=false,manualKey=false,ready=false;
  const iconHosts=document.querySelectorAll('[data-icon]');
  for(const host of iconHosts)host.innerHTML=icon(host.dataset.icon);

  function showPanel(panel,open){
    panel.hidden=!open;
    panels.get(panel).setAttribute('aria-expanded',String(open));
  }
  function closeMenus(){
    for(const p of [catalogue,advisors,share])showPanel(p,false);
    showPanel(key,keyWanted);
  }
  function dismiss(panel,focus=true){
    if(panel===key){keyWanted=false;manualKey=false;}
    closeMenus();
    if(focus)panels.get(panel).focus({preventScroll:true});
  }
  function toggle(panel){
    if(!panel.hidden){dismiss(panel);return;}
    for(const p of panels.keys())showPanel(p,p===panel);
    q('#results').hidden=true;
    if(panel===key){keyWanted=true;manualKey=true;return;}
    if(panel===catalogue&&ready)preview(tiles);
    if(panel===catalogue){
      const current=tiles.querySelector('section:not([hidden]) [aria-pressed=true]')||tiles.querySelector('section:not([hidden]) button');
      current?.focus({preventScroll:true});
      current?.scrollIntoView({block:'nearest'});
    }
    if(panel===advisors)q('#header-economy').focus({preventScroll:true});
    if(panel===share){
      q('#share-status').textContent='';q('#share-link').value=ready?shareView():location.href;
      q('#copy-link').focus({preventScroll:true});
    }
  }
  for(const [panel,button] of panels){
    button.onclick=()=>toggle(panel);
    panel.querySelector('[data-dismiss]').onclick=()=>dismiss(panel);
    if(panel!==key)panel.addEventListener('focusout',e=>{
      if(!panel.hidden && e.relatedTarget && !panel.contains(e.relatedTarget) && e.relatedTarget!==button)dismiss(panel,false);
    });
  }
  function drawQuick(){
    quick.innerHTML=['terrain',...recent].map(id=>{
      const l=items.get(id);
      return '<button type="button" class="hud-button quick-lens" data-lens="'+id+'" title="'+l.name+'" aria-label="'+l.name+'" aria-pressed="'+(id===active)+'">'+icon(l.icon,17)+'<span>'+(quickNames[id]||l.name)+'</span></button>';
    }).join('');
  }
  function drawCatalogue(){
    tiles.onscroll=()=>catalogue.classList.toggle("at-end",tiles.scrollTop+tiles.clientHeight>=tiles.scrollHeight-1);
    tiles.innerHTML=groups.map(([title,glyph,rows])=>'<section><h3>'+icon(glyph,15)+title+'</h3><div class="lens-tiles">'+rows.map(([id])=>{
      const l=items.get(id),colors=l.ramp||municipalLenses[id].colors;
      return '<button data-lens="'+id+'" class="lens-tile" aria-pressed="'+(active===id)+'" style="--ramp:linear-gradient(90deg,'+colors.join(',')+')"><canvas aria-hidden="true" width="76" height="98"></canvas><span>'+l.name+'<small>'+(hints[id]??(indicators[id].year+' · '+indicators[id].unit))+'</small></span></button>';
    }).join('')+'</div></section>').join('');
    filterTopics();
  }
  function pick(event){
    const button=event.target.closest('button[data-lens]');
    if(!button||!ready)return;
    const fromCatalogue=catalogue.contains(button);
    chooseLens(button.dataset.lens);
    // Choosing the current lens still dismisses the picker.
    keyWanted=defaultKey(active);closeMenus();
    if(fromCatalogue)q('#lenses-button').focus({preventScroll:true});
    else quick.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }
  quick.onclick=tiles.onclick=pick;
  function defaultKey(id){return id!=='terrain'&&!(galleryTitles[id]&&media.matches);}
  function setLens(id){
    if(!items.has(id)||active===id)return;
    keyWanted=defaultKey(id);manualKey=false;
    active=id;
    if(id!=='terrain' && recent[0]!==id){
      recent=[id,...recent.filter(x=>x!==id)].slice(0,3);
      try{localStorage.setItem(storageKey,JSON.stringify(recent));}catch{}
    }
    drawQuick();drawCatalogue();closeMenus();
  }
  catalogue.onkeydown=e=>{
    const b=e.target.closest('[data-lens]');
    if(!b || !['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(e.key))return;
    e.preventDefault();
    const buttons=[...tiles.querySelectorAll('section:not([hidden]) [data-lens]')],i=buttons.indexOf(b);
    const next=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1)+buttons.length)%buttons.length;
    buttons[next].focus();
  };
  document.addEventListener('pointerdown',e=>{
    for(const p of [catalogue,advisors,share]){
      if(!p.hidden&&!p.contains(e.target)&&!panels.get(p).contains(e.target))dismiss(p,false);
    }
    if(!e.target.closest('.atlas-search'))q('#results').hidden=true;
  });
  document.addEventListener('keydown',e=>{
    if(q('#modal').open || e.altKey || e.isComposing)return;
    if(e.key==='Escape'){
      const open=[catalogue,advisors,share].find(p=>!p.hidden);
      if(open){e.preventDefault();e.stopPropagation();dismiss(open);}
      else if(!q('#results').hidden){e.stopPropagation();q('#results').hidden=true;q('#search').focus();}
      else if(!key.hidden && (manualKey||key.contains(document.activeElement))){e.stopPropagation();dismiss(key);}
      return;
    }
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();closeMenus();q('#search').focus();return;}
    if(!ready||e.metaKey||e.ctrlKey||e.target.closest('input,select,textarea,[contenteditable=true]'))return;
    if(e.key.toLowerCase()==='l'){e.preventDefault();toggle(catalogue);}
  });
  document.querySelector('.atlas-search').addEventListener('focusin',()=>closeMenus());
  q('#copy-link').onclick=async()=>{
    const field=q('#share-link');
    try{await navigator.clipboard.writeText(field.value);q('#share-status').textContent='Copied.';}
    catch{field.focus();field.select();q('#share-status').textContent='Select Copy in your browser.';}
  };
  function action(button,fn){
    button.onclick=()=>{closeMenus();if(advisors.contains(button))q('#advisors-button').focus({preventScroll:true});q('#results').hidden=true;fn();};
  }
  action(q('#header-explorer'),showExplorer);action(q('#header-economy'),showEconomy);action(q('#place-directory'),showDirectory);action(q('#about'),showSources);
  const media=matchMedia('(max-width:700px)');
  let overviewVisible=!media.matches;
  function overviewVisibility(){
    q('#search').placeholder=media.matches?'Search…':'Search Serbia…';
    q('#overview-content').hidden=!overviewVisible;
    q('#overview-toggle').setAttribute('aria-expanded',String(overviewVisible));
  }
  q('#overview-toggle').onclick=()=>{overviewVisible=!overviewVisible;overviewVisibility();};
  media.addEventListener('change',()=>{overviewVisible=!media.matches;overviewVisibility();if(galleryTitles[active]&&!manualKey){keyWanted=defaultKey(active);showPanel(key,keyWanted);}});
  overviewVisibility();drawQuick();drawCatalogue();
  function enable(data){
    ready=true;
    const years=data.municipalEconomy.years,gdp=data.economy.series.gdp.records.at(-1);
    const employment=data.municipalEconomy.national.employed.at(-1),lastYear=years.at(-1);
    const totals=[
      ['pop','6.65M','6,647,003 residents in the 2022 census. Open population lens.',()=>chooseLens('population')],
      ['y-production',(employment/1e6).toFixed(2)+'M',employment?.toLocaleString('en-GB')+' registered employed residents in '+lastYear+'. Open the municipal Explorer.',showExplorer],
      ['y-gold','€'+(gdp.value/1000).toFixed(1)+'B',gdp.year+' GDP of €'+(gdp.value/1000).toFixed(1)+' billion at current prices'+(gdp.flag?' (provisional)':'')+'. Open the Economy advisor.',showEconomy],
      ['w-park',String(data.parks.length),data.parks.length+' mapped national parks. Open Natural wonders.',()=>chooseLens('parks')]
    ];
    const labels=['Residents · 2022','Employed · '+lastYear,'GDP · '+gdp.year,'National parks'];
    if(!employment){totals.splice(1,1);labels.splice(1,1);}
    for(const [glyph,value,title,fn] of totals){
      const b=document.createElement('button');b.type='button';b.title=title;b.setAttribute('aria-label',title);
      b.innerHTML=icon(glyph,18)+'<span>'+value+'<small>'+labels.shift()+'</small></span>';action(b,fn);q('#national-totals').append(b);
    }
  }
  function makeRoomForDetail(){if(media.matches){keyWanted=false;manualKey=false;showPanel(key,false);}}
  return {closeMenus,refresh:drawCatalogue,setLens,enable,makeRoomForDetail,showKey:()=>{keyWanted=true;closeMenus();},openCatalogue:()=>toggle(catalogue)};
}
