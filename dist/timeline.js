// Fixed breaks keep the same colour meaningful as the selected year changes.
const censusYears=[2002,2011,2022], annualYears=[2022,2023,2024,2025];
const intervals=[[2002,2011],[2011,2022],[2002,2022]];
const annual=['pay-history','employment-history','migration'];
const population=['census','population-change'];
const needsSnapshot=[...population,'migration'];
const sequential=['#f1edd9','#bcd6bb','#79b1a2','#437f8b','#234467'];
const diverging=['#87481d','#d19250','#efe6cf','#73aecc','#18547e'];
const coverage='2011 counts for Preševo and Bujanovac are incomplete and omitted.';
export const timelineLenses={
  census:{
    label:'Census population', unit:'residents', colors:[...sequential],
    thresholds:[10000,25000,50000,100000], bins:['<10k','10–<25k','25–<50k','50–<100k','100k+'],
    note:'Census residents of municipalities and whole cities. '+coverage
  },
  'population-change':{
    label:'Population change', unit:'%', colors:[...diverging],
    thresholds:[-20,-10,0,10],bins:['<−20%','−20–<−10%','−10–<0%','0–<10%','10%+'],
    note:'Change between census counts includes births, deaths and migration. '+coverage
  },
  'pay-history':{
    label:'Net monthly pay', unit:'RSD', colors:[...sequential],
    thresholds:[60000,75000,90000,105000],bins:['<60k','60–<75k','75–<90k','90–<105k','105k+'],
    note:'Annual average of monthly net pay by residence, in current dinars.'
  },
  'employment-history':{
    label:'Employed residents',unit:'people',colors:[...sequential],
    thresholds:[2500,5000,10000,25000],bins:['<2.5k','2.5–<5k','5–<10k','10–<25k','25k+'],
    note:'Annual average of registered employed residents, including people working elsewhere.'
  },
  migration:{
    label:'Internal migration',unit:'people',colors:[...diverging],
    thresholds:[-200,-50,51,201],bins:['<−200','−200 to −51','−50 to +50','+51 to +200','>+200'],
    note:'Arrivals minus departures among people changing permanent residence within Serbia. Moves within the same area cancel out.'
  }
};

let records, atlas, loadFailed=false;
let censusYear=2022, year=2025, interval=2;
const own=id=>Object.hasOwn(timelineLenses,id);
const integer=n=>Number.isFinite(n)?n.toLocaleString('en-GB'):'—';
const diff=(a,b)=>a>0 && Number.isFinite(b)?100*(b-a)/a:null;

function applyYears(){
  const [from,to]=intervals[interval].map(y=>censusYears.indexOf(y));
  const i=annualYears.indexOf(year);
  for(const p of atlas.provinces){
    const row=records?.areas[p.id];
    const a=p.annual;
    p.metrics.census=p.census?.[censusYears.indexOf(censusYear)]??null;
    p.metrics['population-change']=diff(p.census?.[from],p.census?.[to]);
    p.metrics['pay-history']=a?.net[i]??null;
    p.metrics['employment-history']=a?.employed[i]??null;
    p.metrics.migration=row?row.arrivals[i]-row.departures[i]:null;
  }
}

async function loadRecords(){
  try{
    const r=await fetch('data/population-history.json');
    if(!r.ok)throw Error('Census series unavailable');
    const rows=await r.json();
    if(!atlas.provinces.every(p=>rows.areas[p.id]?.census.length===3))throw Error('Incomplete census series');
    records=rows;
    for(const p of atlas.provinces){
      p.census=[...records.areas[p.id].census];
      if(records.incomplete2011.includes(p.id))p.census[1]=null;
    }
    loadFailed=false;
  }catch(error){
    loadFailed=true;
    console.warn(error);
  }
  applyYears();
}

export async function setupTimeline(data,municipalLenses){
  atlas=data;
  Object.assign(municipalLenses,timelineLenses);
  const params=new URLSearchParams(globalThis.location?.hash.slice(1));
  const start=Number(params.get('base'));
  // Both calendars include 2022, so resolve each year against its own lens.
  const views=[[params.get('lens'),Number(params.get('year'))],
    [params.get('compare'),Number(params.get('otherYear'))]];
  year=views.find(([id,y])=>annual.includes(id)&&annualYears.includes(y))?.[1]??2025;
  censusYear=views.find(([id,y])=>id==='census'&&censusYears.includes(y))?.[1]??2022;
  const end=views.find(([id])=>id==='population-change')?.[1];
  const match=intervals.findIndex(([a,b])=>a===start && b===end);
  interval=match<0?2:match;
  applyYears();
  await loadRecords();
}

export function timelinePeriod(id){
  if(id==='population-change')return intervals[interval].join('–');
  if(id==='census')return String(censusYear);
  return annual.includes(id)?String(year):'';
}

export function timelineState(id,other){
  const result={};
  if(id==='population-change'||other==='population-change')result.base=intervals[interval][0];
  if(own(id))result.year=Number(timelinePeriod(id).split('–').at(-1));
  if(own(other))result.otherYear=Number(timelinePeriod(other).split('–').at(-1));
  return result;
}

function citations(id){
  const sources=records?.sources;
  const link=(url,label)=>url?'<a href="'+url+'" target="_blank" rel="noreferrer">'+label+'</a>':'';
  if(population.includes(id)){
    return [link(sources?.comparative,'RZS 2002 / 2011'),link(sources?.census,'RZS 2022'),link(sources?.coverage,'Coverage')].join(' · ');
  }
  if(id==='migration')return link(sources?.migration[year],'RZS internal migration');
  const key=id==='pay-history'?'salarySources':'employmentSources';
  return link(atlas.municipalEconomy?.[key]?.[year],'RZS annual table');
}

export function timelineDetails(id,p){
  if(!own(id))return '';
  if(needsSnapshot.includes(id)&&!records)return '<p>Census and migration data unavailable.</p>';
  let body='';
  if(population.includes(id)){
    body='<div class="timeline-counts">'+censusYears.map((y,i)=>
      '<span>'+y+'<b>'+integer(p.census[i])+'</b></span>').join('')+'</div>'+
      (p.census[1]===null?'<p>'+coverage+'</p>':'')+
      '<p>Whole administrative areas. The 2002 figures follow 2011 boundaries. Census definitions and boundaries can change over time.</p>';
  }else if(id==='migration'){
    const item=records.areas[p.id],i=annualYears.indexOf(year);
    body='<div class="timeline-counts"><span>Arrivals<b>'+integer(item.arrivals[i])+'</b></span><span>Departures<b>'+integer(item.departures[i])+'</b></span></div>';
  }else{
    const key=id==='pay-history'?'net':'employed';
    body='<div class="timeline-counts">'+annualYears.map((y,i)=>
      '<span>'+y+'<b>'+integer(p.annual?.[key][i])+'</b></span>').join('')+'</div>';
  }
  return body+'<small>'+citations(id)+'</small>';
}

let stopPlayback;
export function timelineControls(id,container,redraw){
  stopPlayback?.();
  if(!own(id))return false;
  container.hidden=false;
  if(needsSnapshot.includes(id)&&!records){
    container.innerHTML=loadFailed?'<small>Census and migration data unavailable.</small><button type="button">Retry</button>':'<small>Loading census data…</small>';
    const retry=container.querySelector('button');
    if(retry)retry.onclick=async()=>{
      retry.disabled=true;
      await loadRecords();
      if(!retry.isConnected)return;
      timelineControls(id,container,redraw);
      redraw();
    };
    return true;
  }
  const change=id==='population-change';
  const steps=change?intervals.map(([a,b])=>a+'–'+b):(id==='census'?censusYears:annualYears).map(String);
  const label=change?'Period':id==='census'?'Census year':'Year';
  const track=document.createElement('div');
  track.className='timeline';
  track.innerHTML='<div><b>'+label+'</b><output></output><button type="button">Play</button></div>'+
    '<input type="range" aria-label="'+label+'" min="0" max="'+(steps.length-1)+'" step="1">'+
    '<div class="time-steps">'+steps.map(s=>'<button type="button">'+s+'</button>').join('')+'</div><small></small>';
  container.replaceChildren(track);
  const range=track.querySelector('input'),play=track.querySelector('button');
  const buttons=track.querySelectorAll('.time-steps button');
  let timer;
  function render(){
    const period=timelinePeriod(id);
    range.value=steps.indexOf(period);
    range.setAttribute('aria-valuetext',period);
    track.querySelector('output').value=period;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===range.valueAsNumber)));
    track.querySelector('small').innerHTML=citations(id);
  }
  function select(step){
    if(change)interval=step;
    else if(id==='census')censusYear=censusYears[step];
    else year=annualYears[step];
    applyYears();
    render();
    redraw();
  }
  const stop=()=>{
    clearInterval(timer);
    timer=null;
    play.textContent='Play';
  };
  stopPlayback=stop;
  range.oninput=()=>{stop();select(range.valueAsNumber);};
  buttons.forEach((b,i)=>b.onclick=()=>{stop();select(i);});
  play.onclick=()=>{
    if(timer){stop();return;}
    if(range.valueAsNumber===steps.length-1)select(0);
    play.textContent='Pause';
    timer=setInterval(()=>{
      if(!track.isConnected||track.closest('[hidden]')||document.hidden){stop();return;}
      select(range.valueAsNumber+1);
      if(range.valueAsNumber===steps.length-1)stop();
    },1500);
  };
  render();
  return true;
}
