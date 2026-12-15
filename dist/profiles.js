import {loadTourism} from './tourism.js';
import {svgIcon} from './usaciv/icons.js';
import {cityBadges,indicators,indicatorSummary} from './indicators.js';
import {toBelgrade,routeSource} from './commuter-routes.js';
export {drawCommuters} from './commuter-routes.js';
import {esc} from './usaciv/format.js';
import {areaName, alphabetical, count, measures, percent, ranking, related, trends} from './profile-data.js';
import {regionOf} from './profile-regions.js';

const link=(url,text)=>url ? `<a href="${esc(url)}" target="_blank" rel="noreferrer">${text}</a>` : text;
const signed=n=>Number.isFinite(n) ? (n>0?'+':'')+percent(n) : '—';
const option=(value,label)=>`<option value="${esc(value)}">${esc(label)}</option>`;

function jump(data,actions,id) {
  const seat=data.centres.find(p=>p.region?.id===id);
  if(!seat)return;
  document.querySelector('#modal').close();
  actions.selectPlace(seat);
}

function pulse(region,places,key,label) {
  const rows=ranking(places,key);
  const row=rows.find(r=>r.place.id===region.id);
  if(!row)return '';
  return `<button class="pr-stat" data-ranking="${key}">
    <span>${label}</span><strong>${row.label}</strong>
    <small>#${row.rank} / ${rows.length} ↗</small></button>`;
}

function cityIndicators(region,places) {
  const cards=cityBadges.map(([id,icon,title,subtitle])=>{
    const metric=indicators[id],rows=ranking(places,id);
    const row=rows.find(r=>r.place.id===region.id);
    return `<button class="pr-stat" data-map="${id}" title="${esc(metric.note)}">
      <span class="pr-emblem">${svgIcon(icon,{size:23})}<b>${title}</b></span>
      <span>${subtitle}</span>
      <strong>${row?.label??'—'}</strong>
      <small>${metric.year} · ${row?'#'+row.rank+' / '+rows.length:'No data'} ↗</small>
    </button>`;
  });
  return `<h3>City indicators</h3><small>National ranks start with the highest value. Select a card to open its map.</small>
    <div class="pr-stats pr-indicators">${cards.join('')}</div>`;
}

function indicateSection(root) {
  const scroller=root.closest('.city-scroll');
  const nav=scroller.querySelector('.cv-tabs');
  const tabs=Array.from(nav.querySelectorAll('[data-city-section]'));
  let current;
  function sync(){
    const line=nav.getBoundingClientRect().bottom+14;
    const active=tabs.findLast(b=>document.getElementById(b.dataset.citySection)?.getBoundingClientRect().top<=line) || tabs[0];
    if(current===active)return;
    current?.removeAttribute('aria-current');
    current=active;
    active.setAttribute('aria-current','true');
  }
  scroller.addEventListener('scroll',sync,{passive:true});
  sync();
}

function observations(model,places) {
  const {industries,region}=model;
  const largest=industries[0];
  const topIndustry=largest ? `<li><b>${esc(largest.label)}</b> · ${count(largest.jobs)}<span> jobs</span>
    <small>Largest sector · ${percent(largest.share*100)}<span> of classified jobs in 2022</span></small></li>` : '';
  // Pick the most unusual high or low rank, excluding size-driven counts.
  const standout=['manufacturing','agriculture','professionals','salaryGrowth','employmentGrowth']
    .map(key=>{
      const rows=ranking(places,key);
      const row=rows.find(r=>r.place===region);
      if(!row)return null;
      const ahead=rows.filter(r=>r.value>row.value).length;
      const behind=rows.filter(r=>r.value<row.value).length;
      return {key,row,n:rows.length,tail:Math.min(ahead,behind),high:ahead<=behind};
    }).filter(Boolean).sort((a,b)=>a.tail/a.n-b.tail/b.n)[0];
  const unusual=standout ? `<li><b>${esc(measures[standout.key][0])}</b> · ${standout.row.label}
    <small><span>${standout.high?'Highest first':'Lowest first'}</span> · #${standout.tail+1} / ${standout.n}</small></li>` : '';
  const change=measures.censusChange[1](region);
  const census=Number.isFinite(change) ? `<li><b>Population change</b> · ${signed(change)}
    <small><span>Census</span> · 2002 (${count(region.census[0])}) → 2022 (${count(region.census[2])})</small></li>` : '';
  return `<ul class="pr-facts">${topIndustry}${unusual}${census}</ul>`;
}

function chart(p,economy,field) {
  const series=trends(p,economy,field);
  if(!series)return '<p>No data</p>';
  const pay=field==='net';
  const labels=[areaName(p),regionOf[p.id],'Serbia'];
  const values=series.flatMap(s=>s.index);
  const low=Math.floor(Math.min(...values)-1),high=Math.ceil(Math.max(...values)+1);
  const x=i=>34+i*81, y=n=>8+75*(high-n)/(high-low);
  const line=(row,i)=>`<g class="pr-line-${i}">
    <polyline fill="none" stroke="currentColor" stroke-width="2" points="${row.index.map((v,j)=>x(j)+','+y(v)).join(' ')}"/>
    ${row.index.map((v,j)=>`<circle cx="${x(j)}" cy="${y(v)}" r="2.5" fill="currentColor"><title>${esc(labels[i])} · ${economy.years[j]} · ${count(row.values[j])}</title></circle>`).join('')}
    </g>`;
  const sources=pay?economy.salarySources:economy.employmentSources;
  return `<small>Index · 2022 = 100</small>
    <svg class="pr-trend" viewBox="0 0 300 106" aria-hidden="true">
      ${[high,low,100].filter((n,i)=>i<2 || (y(n)>19 && y(n)<73)).map(n=>
        `<path d="M 31 ${y(n)} H 287" stroke="var(--rule)"/><text x="26" y="${y(n)+4}" text-anchor="end">${n}</text>`).join('')}
      ${series.map(line).reverse().join('')}
      ${economy.years.map((year,i)=>`<text x="${x(i)}" y="102" text-anchor="middle">${year}</text>`).join('')}
    </svg>
    ${series.map((row,i)=>`<div class="pr-line-${i} pr-change"><span>${esc(labels[i])}</span><b>${signed(row.change)}</b></div>`).join('')}
    <details><summary>Annual figures</summary>
      <p>${pay?'Monthly net pay in current dinars.':'Registered employed residents. Regional totals sum the mapped city and municipal areas.'}</p>
      <table><thead><tr><th>RZS</th><th>Local</th><th>Region</th><th>Serbia</th></tr></thead><tbody>
        ${economy.years.map((year,i)=>`<tr><th>${link(sources[year],year)}</th>${series.map(row=>`<td>${count(row.values[i])}</td>`).join('')}</tr>`).join('')}
      </tbody></table>
    </details>`;
}

export function bindProfile(model,data,actions) {
  const root=document.querySelector('#cv-overview');
  const p=model.region;
  const {borders,similar}=related(p,data.provinces);
  const links=places=>places.map(place=>`<button class="pr-link" data-jump="${esc(place.id)}">${esc(areaName(place))}</button>`).join('');
  root.innerHTML=`<div class="pr-stats">
    ${pulse(p,data.provinces,'population','Residents · 2022')}
    ${pulse(p,data.provinces,'employment','Local jobs · 2022')}
    ${pulse(p,data.provinces,'net','Net pay · RSD · 2025')}
    ${pulse(p,data.provinces,'employed','Employed residents · 2025')}
    </div>
    <div class="pr-actions"><button class="hud-button" id="profile-compare">Compare</button>
      <button class="hud-button" data-ranking="net">Rankings</button></div>
    ${observations(model,data.provinces)}
    ${cityIndicators(p,data.provinces)}
    ${['museums','brutalism','memorials'].map(id=>data.galleries?.[id]?.preview(model.place.name)||'').join('')}
    ${indicatorSummary(p)}
    <h3>Regional trend</h3>
    <div class="pr-actions"><button class="hud-button" data-trend="net">Net pay</button>
      <button class="hud-button" data-trend="employed">Employed residents</button></div>
    <div id="profile-chart"></div>
    <details class="pr-notes"><summary>How to read these figures</summary>
      <p>The population estimate covers the full administrative area over 2022. Census counts refer to census day. A settlement can be one of several places in an administrative area.</p>
      <p>Local jobs count workplaces. Employed residents and monthly pay follow home addresses. The 2022 job figures are preliminary.</p>
      <p>${link('https://www.stat.gov.rs/en-us/vesti/20240222-uporedni-pregled-br-stanovnika-i-domacinstava/?a=0&s=1102','RZS census 2022')} · ${link(p.populationSourceUrl,'RZS population estimate')} · ${link(p.sourceUrl,'RZS employment tables')}</p>
    </details>
    <div class="pr-commuting"></div>
    <h3>Neighbours</h3><div class="pr-places">${links(borders)}</div>
    <h3>Similar economies</h3><div class="pr-places">${links(similar)}</div>
    <small>Closest shares of classified jobs across 19 industries in 2022.</small>`;
  const setTrend=field=>{
    for(const b of root.querySelectorAll('[data-trend]'))b.setAttribute('aria-pressed',b.dataset.trend===field);
    root.querySelector('#profile-chart').innerHTML=chart(p,data.municipalEconomy,field);
  };
  setTrend('net');
  root.onclick=event=>{
    const b=event.target.closest('button');
    if(!b)return;
    const gallery=b.closest('[data-collection]')?.dataset.collection;
    if(gallery){data.galleries[gallery].fromCity(model.place.name,b.dataset.art);return;}
    if(b.dataset.map)actions.switchLens(b.dataset.map);
    if(b.dataset.trend)setTrend(b.dataset.trend);
    if(b.dataset.ranking)openRankings(data,actions,b.dataset.ranking,p);
    if(b.id==='profile-compare')comparePlaces(data,actions,p,similar[0]);
    if(b.dataset.jump)jump(data,actions,b.dataset.jump);
  };
  bindFlows(root.querySelector('.pr-commuting'),p,data);
  indicateSection(root);
}

// Lazily join tourism only when a comparison or ranking calls for it.
// This leaves the map's active month, visitor group and loading state alone.
async function withTourism(data,container,draw) {
  if(data.tourism || data.provinces.some(p=>p.tourism))return draw();
  const status=document.createElement('span');
  status.textContent='Loading tourism records…';
  container.replaceChildren(status);
  try {
    await loadTourism(data);
  } catch {
    if(status.isConnected){
      container.innerHTML='<button class="hud-button">Retry tourism</button>';
      container.firstChild.onclick=()=>withTourism(data,container,draw);
    }
    return;
  }
  if(status.isConnected)draw();
}

const coverage='<p class="pr-caption">Whole cities and municipalities only. Each rank counts places with a reported value. Tourism requires all twelve months. Pay is in current dinars.</p>';

function comparePlaces(data,actions,a,b) {
  const places=[...data.provinces].sort(alphabetical);
  const options=places.map(p=>option(p.id,areaName(p))).join('');
  actions.openModal(`<section class="pr-dialog"><h2>Compare places</h2>
    <div class="pr-selects"><label>First place<select id="pr-a">${options}</select></label>
      <label>Second place<select id="pr-b">${options}</select></label></div>
    <div id="pr-table"></div>${coverage}</section>`);
  const left=document.querySelector('#pr-a'), right=document.querySelector('#pr-b');
  left.value=a.id;
  right.value=b.id;
  const table=document.querySelector('#pr-table');
  function update() {
    const pair=[left,right].map(select=>places.find(p=>p.id===select.value));
    const values=([label,get,fmt=count])=>`<tr><th scope="row">${esc(label)}</th>
      ${pair.map(p=>`<td>${fmt(get(p))}</td>`).join('')}</tr>`;
    table.innerHTML=`<table><thead><tr><th>Measure</th>${pair.map(p=>
      `<th scope="col"><button class="pr-link" data-jump="${esc(p.id)}"><span>${esc(areaName(p))}</span> ↗</button></th>`).join('')}</tr></thead>
      <tbody>${Object.entries(measures).filter(([k])=>k!=='tourism').map(([,m])=>values(m)).join('')}</tbody></table>
      <div class="pr-tourism"></div>`;
    const slot=table.querySelector('.pr-tourism');
    withTourism(data,slot,()=>{
      table.querySelector('tbody').insertAdjacentHTML('beforeend',values(measures.tourism));
      slot.remove();
    });
  }
  table.onclick=e=>{
    const b=e.target.closest('[data-jump]');
    if(b)jump(data,actions,b.dataset.jump);
  };
  left.onchange=right.onchange=update;
  update();
}

export function openRankings(data,actions,initial='net',focus=null) {
  const options=Object.entries(measures).map(([k,[label]])=>option(k,label)).join('');
  actions.openModal(`<section class="pr-dialog"><h2>National rankings</h2>
    <div class="pr-selects"><label>Measure<select id="pr-measure">${options}</select></label>
      <label>Sort<select id="pr-sort"><option value="desc">Highest first</option>
      <option value="asc">Lowest first</option><option value="name">Place name</option></select></label></div>
    <div id="pr-label" aria-live="polite"></div><div id="pr-list" tabindex="0" aria-labelledby="pr-label"></div>${coverage}</section>`);
  const measure=document.querySelector('#pr-measure'), sort=document.querySelector('#pr-sort');
  const container=document.querySelector('#pr-list');
  measure.value=initial;
  function draw() {
    const rows=ranking(data.provinces,measure.value);
    if(sort.value==='asc')rows.reverse();
    if(sort.value==='name')rows.sort((a,b)=>alphabetical(a.place,b.place));
    if(!rows.length){container.textContent='No data';return;}
    const max=Math.max(1,...rows.map(r=>Math.abs(r.value)));
    container.innerHTML=`<table><thead><tr><th>#</th><th>Place</th><th>Value</th></tr></thead>
      <tbody>${rows.map(r=>`<tr ${r.place===focus?'class="pr-current"':''}>
        <td>${r.rank}</td><td><button data-jump="${esc(r.place.id)}">${esc(areaName(r.place))}</button></td>
        <td class="pr-value"><span style="width:${Math.abs(r.value)*100/max}%"></span>${r.label}</td></tr>`).join('')}
      </tbody></table>`;
    const current=container.querySelector('.pr-current');
    container.scrollTop=current ? current.offsetTop-container.clientHeight/2 : 0;
  }
  container.onclick=e=>{
    const b=e.target.closest('tr')?.querySelector('[data-jump]');
    if(b)jump(data,actions,b.dataset.jump);
  };
  measure.onchange=sort.onchange=()=>{
    document.querySelector('#pr-label').textContent=measures[measure.value][0];
    if(measure.value==='tourism')withTourism(data,container,draw);
    else draw();
  };
  measure.onchange();
}

function reportedOrigins(p) {
  const name=areaName(p);
  if(name!=='Belgrade' && !toBelgrade.has(name))return '';
  const rows=[...toBelgrade].filter(([origin])=>name==='Belgrade'||origin===name);
  return `<div class="pr-reported"><h3>Workers to Belgrade</h3>
    ${rows.map(([origin,value])=>`<div><span>${esc(origin)}</span><b>${count(value)}</b></div>`).join('')}
    <small>Selected origins only. Lines connect administrative seats, not travel routes.</small>
    <small>${link(routeSource,'2022 census · RZS via N1 and eKapija')}</small></div>`;
}

// Destination categories describe movements to a different settlement.
// The RZS release has no destination municipality IDs for route mapping.
export function bindFlows(host,p,data) {
  if(!p.commuting)return;
  const names=['Same municipality','Elsewhere in the same district','Another district','Abroad'];
  const panel=document.createElement('section');
  panel.className='pr-flows';
  panel.innerHTML=`<h3>Daily commuters</h3>
    <div class="pr-actions"><button class="hud-button" data-group="workers">Workers</button>
    <button class="hud-button" data-group="students">Pupils &amp; students</button></div>
    <div class="pr-streams" aria-live="polite"></div>
    <small>Regular travel to another settlement. The public tables group destinations.
    ${link(data.commutingSource,'RZS census 2022')}</small>${reportedOrigins(p)}`;
  if(host.classList.contains('pr-commuting'))host.append(panel);
  else {
    // A tap on an origin should reveal its worker count above the fold.
    const report=panel.querySelector('.pr-reported');
    if(report)panel.prepend(report);
    host.querySelector('.municipal-value').after(panel);
  }
  function render(group) {
    const [total,...counts]=p.commuting[group];
    const routes=panel.querySelector('.pr-reported');
    if(routes)routes.hidden=group!=='workers';
    for(const b of panel.querySelectorAll('[data-group]'))b.setAttribute('aria-pressed',b.dataset.group===group);
    const output=panel.querySelector('.pr-streams');
    if(!total){output.textContent=total===0?'0':'No data';return;}
    let bottom=63;
    const paths=counts.map((n,i)=>{
      const thickness=34*n/total;
      const y=bottom+thickness/2;
      bottom+=thickness;
      return `<path d="M 0 ${y} C 33 ${y} 33 ${20+40*i} 66 ${20+40*i}"
        stroke="var(--flow-${i})" stroke-width="${thickness}" fill="none"/>`;
    });
    output.innerHTML=`<b>${count(total)}<small>${esc(areaName(p))}</small></b>
      <svg aria-hidden="true" viewBox="0 0 66 160" preserveAspectRatio="none">${paths.join('')}</svg>
      <div>${names.map((name,i)=>`<div style="border-color:var(--flow-${i})">
        <span>${name}</span><br>${count(counts[i])} · ${percent(100*counts[i]/total)}</div>`).join('')}</div>`;
  }
  panel.onclick=e=>{
    const b=e.target.closest('[data-group]');
    if(b)render(b.dataset.group);
  };
  render('workers');
}
