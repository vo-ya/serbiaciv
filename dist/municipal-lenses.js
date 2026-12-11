import {cityModel} from './city-view.js';

const format = (n, digits=0) => n.toLocaleString('en-GB', {maximumFractionDigits: digits});
const noData = '#b9bdb5';
const fraction = (count, total) => Number.isFinite(count) && total > 0 ? 100*count/total : null;

export const municipalLenses = {
  employment: {label:'Registered employment', unit:'jobs', thresholds:[5000,15000,50000],
    colors:['#dae5c4','#a7c68f','#6d9f77','#376a59'], bins:['<5k','5k–<15k','15k–<50k','50k+'],
    note:'Annual-average registered jobs by workplace, 2022.'},
  density: {label:'Population density', unit:'residents/km²', thresholds:[25,50,100,250],
    colors:['#f4e8d1','#e4c69c','#d39a76','#b56556','#713b50'], bins:['<25','25–<50','50–<100','100–<250','250+'],
    note:'2022 resident population per square kilometre of mapped municipal area.'},
  manufacturing: {label:'Manufacturing', unit:'%', thresholds:[10,20,30,40],
    colors:['#e4e9e4','#bbcecc','#87aba8','#507e83','#2d5261'], bins:['<10%','10–<20%','20–<30%','30–<40%','40%+'],
    note:'Manufacturing as a share of local jobs classified by industry, 2022.'},
  agriculture: {label:'Agricultural workers', unit:'%', thresholds:[1,3,7,12],
    colors:['#f3eccb','#e2d698','#c1bf74','#8c9e57','#4a704a'], bins:['<1%','1–<3%','3–<7%','7–<12%','12%+'],
    note:'Skilled agricultural, forestry and fishery workers as a share of working residents in the 2022 census.'},
  professionals: {label:'Professionals', unit:'%', thresholds:[10,15,20,30],
    colors:['#eee6f1','#d4c6df','#b09bbf','#83729e','#50436d'], bins:['<10%','10–<15%','15–<20%','20–<30%','30%+'],
    note:'Professionals and artists as a share of working residents in the 2022 census.'},
  specialization: {label:'Industry specialization', unit:'×', thresholds:[1,2,5,10],
    colors:['#e0e0d3','#e4d5aa','#d5b374','#ba8c4f','#815435'], bins:['Diversified','1–<2×','2–<5×','5–<10×','10×+'],
    note:'The most specialized district’s local job share divided by its share across Serbia. Sectors need at least 5% of local classified jobs.'}
};

// Spherical area from GeoJSON longitude/latitude rings. Interior rings are holes.
export function areaKm2(geometry) {
  const radians = Math.PI / 180;
  function ringArea(ring) {
    let sum = 0;
    for (let i=1; i<ring.length; i++) {
      const [lon1,lat1] = ring[i-1], [lon2,lat2] = ring[i];
      sum += (lon2-lon1)*radians*(Math.sin(lat1*radians)+Math.sin(lat2*radians));
    }
    return Math.abs(sum)*6371.0088**2/2;
  }
  const polygons = geometry.type==='MultiPolygon' ? geometry.coordinates : [geometry.coordinates];
  return polygons.reduce((total,[outer,...holes]) => total+ringArea(outer)-holes.reduce((a,h)=>a+ringArea(h),0),0);
}

export function prepareMetrics(p, national, geometry) {
  const area = areaKm2(geometry);
  const top = cityModel(p,p,national).districts[0];
  const occ = p.occupations;
  return {
    area, district: top,
    employment: p.employment ?? null,
    density: Number.isFinite(p.population) && area>0 ? p.population/area : null,
    manufacturing: fraction(p.sectors?.C,p.sectorEmployment),
    agriculture: fraction(occ?.counts.agriculture,occ?.total),
    professionals: fraction(occ?.counts.professionals,occ?.total),
    specialization: p.sectorEmployment>0 ? top?.lq ?? 0 : null
  };
}

export function metricColor(lens,value) {
  if (!Number.isFinite(value)) return noData;
  const {colors,thresholds} = municipalLenses[lens];
  return colors[thresholds.filter(t=>value>=t).length];
}

export function metricLabel(lens,p) {
  const n = p.metrics?.[lens];
  if (!Number.isFinite(n)) return 'Data unavailable';
  if (lens==='specialization') return n ? p.metrics.district.plaque+' · '+format(n,2)+'×' : 'Diversified economy';
  const unit=municipalLenses[lens].unit;
  return format(n,unit==='jobs'?0:1)+(unit==='%'?'':' ')+unit;
}

export function metricDetail(lens,p) {
  if (!Number.isFinite(p.metrics?.[lens])) return municipalLenses[lens].note;
  if (lens==='density') return format(p.population)+' residents ÷ '+format(p.metrics.area,1)+' km². Area is estimated from the mapped 2017 boundary.';
  if (lens==='manufacturing') return format(p.sectors.C)+' manufacturing jobs among '+format(p.sectorEmployment)+' local jobs classified by industry.';
  if (lens==='agriculture'||lens==='professionals') return format(p.occupations.counts[lens])+' people in this occupation group among '+format(p.occupations.total)+' working residents.';
  return municipalLenses[lens].note;
}

export function legendItems(lens) {
  const {bins,colors} = municipalLenses[lens];
  return [...bins,'No data'].map((label,i)=>`<span><i style="background:${colors[i]||noData}"></i>${label}</span>`).join('');
}
