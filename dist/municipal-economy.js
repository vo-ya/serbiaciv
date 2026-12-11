import {esc} from './usaciv/format.js';

const metrics = [
  {key:'net', label:'Average net salary', unit:'RSD per month'},
  {key:'gross', label:'Average gross salary', unit:'RSD per month'},
  {key:'employed', label:'Registered employment', unit:'Employed residents'},
];
const types = {
  'administrative-city':'City area',
  'city-municipality':'City municipality',
  'municipality':'Municipality',
};
const count = new Intl.NumberFormat('en-GB');
const collator = new Intl.Collator('sr-Latn');
const display = n => Number.isFinite(n) ? count.format(n) : 'No data';
const optionLabel = a => a.aggregate ? a.name+' · whole city'
  : a.parent ? a.name+' · '+a.parent.replace(/^Grad /,'')+' city municipality' : a.name;

let pending;
export async function loadMunicipalEconomy() {
  pending ??= fetch('data/municipal-economy.json').then(response => {
    if (!response.ok) throw Error('Municipal data unavailable');
    return response.json();
  }).catch(error => { pending = null; throw error; });
  return pending;
}

export function createMunicipalComparison(panel, dataset, initial, onPick) {
  const areas = [...dataset.areas].sort((a,b) => collator.compare(optionLabel(a),optionLabel(b)));
  const byId = new Map(areas.map(a => [a.id,a]));
  const local = areas.filter(a => !a.aggregate);
  const first = byId.get(initial.get('a')) || byId.get('rzs-name-prijepolje');
  let second = byId.get(initial.get('b')) || byId.get('rzs-name-nova-varos');
  if (second === first) second = areas.find(a => a !== first);
  const pair = [first,second];
  panel.innerHTML = `<div class="mun-pickers">
    <label><span>First municipality</span><select id="mun-first"></select></label>
    <label><span>Compare with</span><select id="mun-second"></select></label></div>
    <div class="mun-results" aria-live="polite"></div>
    <details class="mun-rank"><summary>Rank all ${local.length} local units</summary>
      <label>Rank by <select id="mun-order">${metrics.map(m => '<option value="'+m.key+'">'+m.label+'</option>').join('')}</select></label>
      <div class="mun-rank-table" tabindex="0" role="region" aria-label="Municipality ranking"></div>
    </details>
    <p class="mun-method">Monthly salaries are annual averages per employee. Net pay excludes taxes and employee contributions. Registered employment is the annual average number of employed residents. RZS assigns both measures by place of residence. Coverage excludes Kosovo i Metohija.</p>
    <p class="econ-source mun-sources"></p>`;
  const selectors = [...panel.querySelectorAll('.mun-pickers select')];
  const results = panel.querySelector('.mun-results');
  const ranking = panel.querySelector('.mun-rank');
  const order = panel.querySelector('#mun-order');
  const rankTable = panel.querySelector('.mun-rank-table');
  let yearIndex;

  function drawRank() {
    if (!ranking.open) return;
    const {key,unit} = metrics.find(m => m.key === order.value);
    const value = area => area[key][yearIndex];
    const sorted = [...local].sort((a,b) => (value(b) ?? -1) - (value(a) ?? -1) || collator.compare(a.name,b.name));
    rankTable.innerHTML = `<table><caption class="sr-only">${esc(order.selectedOptions[0].textContent)}, ${dataset.years[yearIndex]}</caption>
      <thead><tr><th scope="col">Municipality</th><th scope="col">${unit}</th></tr></thead><tbody>` +
      sorted.map(a => '<tr><th scope="row">'+esc(a.name)+'</th><td>'+display(value(a))+'</td></tr>').join('') +
      '</tbody></table><p>Whole-city totals that overlap their city municipalities are excluded from this ranking.</p>';
    rankTable.scrollTop = 0;
  }

  function drawPair() {
    selectors.forEach((select,i) => {
      select.innerHTML = areas.map(a => '<option value="'+esc(a.id)+'"'+(a === pair[1-i]?' disabled':'')+'>'+esc(optionLabel(a))+'</option>').join('');
      select.value = pair[i].id;
    });
    const heads = pair.map(a => '<th scope="col">'+esc(a.name)+'<small>'+types[a.level]+'</small></th>').join('');
    const rows = metrics.map(m => {
      const values = pair.map(a => a[m.key][yearIndex]);
      const max = Math.max(...values.filter(Number.isFinite),1);
      const national = dataset.national[m.key][yearIndex];
      return '<tr><th scope="row">'+m.label+'<small>'+m.unit+'</small></th>'+values.map((v,i) =>
        '<td><strong>'+display(v)+'</strong>'+(Number.isFinite(v)?'<span aria-hidden="true" class="mun-bar bar-'+i+'" style="width:'+100*v/max+'%"></span>':'')+'</td>'
      ).join('')+'<td class="mun-benchmark">'+display(national)+'</td></tr>';
    });
    results.innerHTML = '<table class="mun-compare"><caption class="sr-only">Municipal salaries and employment in '+dataset.years[yearIndex]+'</caption><thead><tr><th scope="col">Measure</th>'+heads+'<th scope="col">Serbia<small>RZS total</small></th></tr></thead><tbody>'+rows.join('')+'</tbody></table>';
  }
  selectors.forEach((select,i) => select.onchange = () => {
    pair[i] = byId.get(select.value);
    drawPair();
    onPick(pair.map(a => a.id));
  });
  ranking.ontoggle = drawRank;
  order.onchange = drawRank;
  return year => {
    yearIndex = dataset.years.indexOf(year);
    drawPair();
    drawRank();
    panel.querySelector('.mun-sources').innerHTML = '<a href="'+esc(dataset.salarySources[year])+'" target="_blank" rel="noreferrer">RZS salaries · Table 4, '+year+'</a> · <a href="'+esc(dataset.employmentSources[year])+'" target="_blank" rel="noreferrer">RZS registered employment · '+year+'</a>';
  };
}
