import {esc} from './usaciv/format.js';

// Park areas and proclamation years are the Serbian designations in RZS's
// 2024 national parks table. Table 1 of the Matica srpska paper supplies
// representative park points. Neither the drawing nor its width is a boundary.
const parkTable = 'https://publikacije.stat.gov.rs/G2025/pdf/G20252058.pdf#page=291';
const pointTable = 'https://www.maticasrpska.org.rs/stariSajt/casopisi/ZMSPN_139.pdf#page=117';
const tourism = 'https://www.serbia.travel/en/nature/walking-in-natural-parks/national-parks/';

export const naturalWonders = [
  {
    id:'fruska-gora', name:'Fruška gora', cyrillic:'Фрушка гора', lon:19.65295, lat:45.16670,
    year:1960, areaHa:26672, motif:'An isolated wooded ridge rising above the plain',
    description:'A long wooded ridge rises above the Pannonian plain. Oak, beech and silver lime grow along its slopes.',
    url:'https://www.npfruskagora.co.rs/data/dokumenti/npfg2018-2027.pdf#page=11'
  },
  {
    id:'djerdap', name:'Đerdap', cyrillic:'Ђердап', lon:21.97583, lat:44.52889,
    year:1974, areaHa:63786, motif:'The Danube winding between the cliffs of the Iron Gates',
    description:'The Danube threads a succession of gorges and basins along the Iron Gates. In the Kazan section, steep rock faces crowd the river.',
    url:'https://npdjerdap.rs/en/geoheritage/'
  },
  {
    id:'tara', name:'Tara', cyrillic:'Тара', lon:19.46583, lat:43.84778,
    year:1981, areaHa:24991, motif:'Serbian spruce above the Drina valley',
    description:'Above a bend in the Drina, forested slopes shelter the Serbian spruce. Its narrow spire gives Tara’s emblem its shape.',
    url:tourism
  },
  {
    id:'kopaonik', name:'Kopaonik', cyrillic:'Копаоник', lon:20.83333, lat:43.31667,
    year:1981, areaHa:11969, motif:'High open slopes above the spruce belt',
    description:'Spruce forest gives way to low juniper and open high-mountain vegetation on the approach to Pančićev vrh.',
    url:'https://npkopaonik.rs/en/nature-reserves/suvo-rudiste/'
  },
  {
    id:'sar-planina', name:'Šar-planina', cyrillic:'Шар-планина', lon:20.92472, lat:42.20250,
    year:1986, areaHa:22805, motif:'A glacial lake below a high mountain ridge',
    description:'Glaciers carved hollows among the high ridges. Their lakes are locally known as mountain eyes.',
    statusNote:'This park lies in Kosovo i Metohija, whose international status is disputed. The area shown follows the Serbian national-park designation in the RZS table.',
    url:'https://www.serbia.travel/en/sar-mountain-national-park/'
  }
].map(p => ({...p, kind:'park', tag:'National park'}));

// Each miniature has a 100 × 84 drawing area. The same paths paint the canvas
// marker and the larger card impression. Inked edges remain legible over busy relief.
const ink = '#3d4637';
const fill = (d, color, stroke, width=1) => ({d, color, stroke, width});
const line = (d, color, width=1) => fill(d, null, color, width);
const plinth = [
  fill('M3 53 44 31 95 47 97 53 55 78 4 62Z','#af9463',ink,2),
  fill('M4 55 54 68 55 77 4 61Z','#997c51'),
  fill('M55 68 96 49 96 54 56 77Z','#78674b'),
  line('M6 59 21 63M24 65 37 68M62 69 77 62M82 59 89 56','#d9c497',1.1)
];

function spruce(x, y, h) {
  const shape = (points) => points.map(([dx,dy], i) =>
    (i ? 'L' : 'M')+(x+dx*h).toFixed(2)+' '+(y+dy*h).toFixed(2)).join('')+'Z';
  const silhouette = shape([[0,-1],[-.12,-.59],[-.065,-.63],[-.21,-.31],[-.12,-.36],[-.28,-.10],[-.04,0],[.27,-.12],[.13,-.37],[.20,-.32],[.06,-.63],[.13,-.59]]);
  return [
    line('M'+x+' '+(y-h*.2)+'v'+(h*.28),'#66593b',Math.max(.8,h*.065)),
    fill(silhouette,'#335a48','#3c4937',.85),
    fill(shape([[0,-.94],[-.092,-.60],[-.046,-.65],[-.16,-.32],[-.085,-.39],[-.215,-.13],[-.03,-.13],[.038,-.46]]),'#81a078')
  ];
}

const scenes = {
  'fruska-gora': [
    ...plinth,
    fill('M3 54 15 46Q23 39 34 38Q44 36 53 29Q62 24 72 28Q78 29 84 38L96 48 55 69Z','#9ba967',ink,2),
    fill('M13 49Q34 42 48 37Q67 25 75 31Q62 36 56 41Q35 51 17 53Z','#c4bd7c'),
    fill('M22 53Q39 45 49 45Q56 44 66 36Q75 31 81 36L92 48Q77 47 68 54Q59 54 55 58Q39 55 27 60Z','#688452'),
    fill('M43 61Q55 56 65 55Q73 49 91 47L95 49 55 68Z','#839651'),
    line('M9 54Q20 53 26 50M22 58Q32 55 40 51M36 60Q49 52 53 52M64 57Q76 50 82 51','#e5cd88',1.6),
    line('M28 46Q37 40 47 39M50 37Q61 30 66 30M57 49Q67 41 72 42','#466c48',1.6),
    fill('M26 49q-3-6 2-9q3-6 7-2q5 0 4 6q-1 4-5 5Z','#63824d','#506648',.8),
    fill('M65 42q-3-6 2-8q2-6 6-3q5 0 5 6q-2 5-6 5Z','#58794a','#496547',.8)
  ],
  djerdap: [
    ...plinth,
    fill('M3 55 41 32 96 48 55 69Z','#87b3ab',ink,1.5),
    fill('M9 53 14 36 24 25 31 20 43 27 48 34 46 43 39 47 34 55 27 61Z','#c4ac78',ink,1.8),
    fill('M11 50 16 36 31 21 42 28 40 32 27 31 23 39 19 40 17 47Z','#83936a'),
    fill('M24 39 31 32 36 32 31 46 29 48 27 57 20 56Z','#e6c88d'),
    fill('M28 59 34 44 38 40 41 32 47 34 45 43 38 48 34 56Z','#7c775c'),
    fill('M34 62Q41 58 44 51Q47 44 54 42Q63 39 62 33L69 32Q71 40 56 47Q50 51 53 55L73 61 55 69Z','#619b9d'),
    fill('M51 43 55 31 63 22 76 21 88 30 96 47 77 58 60 53Z','#ad9470',ink,1.7),
    fill('M54 37 57 30 63 22 76 21 87 30 77 31 73 34 64 32Z','#82966c'),
    fill('M58 45 64 33 70 34 66 45 64 52Z','#d4ba83'),
    fill('M71 53 76 33 82 31 89 37 78 55Z','#877d5e'),
    line('M36 58Q43 53 46 47M48 49Q50 46 54 45M44 62Q51 59 52 57','#c5e0cd',1.5),
    line('M21 51 24 43M72 48 74 41M84 43 86 40','#615e4d',1)
  ],
  tara: [
    ...plinth,
    fill('M4 55 19 38 35 32 42 22 48 20 59 27 67 25 76 30 84 36 96 48 55 69Z','#789067',ink,1.8),
    fill('M7 54 23 38 37 34 45 23 51 23 44 35 31 43 23 52Z','#a6b383'),
    fill('M17 57 34 45 46 40 57 31 68 27 74 32 59 43 46 47 35 59 28 62Z','#506e55'),
    fill('M35 63 43 53 53 46 67 40 77 32 83 39 76 45 61 52 55 62 51 67Z','#91ae90'),
    line('M38 64Q42 55 53 50Q66 46 70 40','#74aaaa',2.2),
    ...spruce(18,53,24), ...spruce(28,47,31), ...spruce(42,42,34),
    ...spruce(35,54,30), ...spruce(78,46,20), ...spruce(68,55,26), ...spruce(55,62,29)
  ],
  kopaonik: [
    ...plinth,
    fill('M4 55 20 40 32 28 39 28 53 15 59 13 68 24 73 26 86 41 96 48 55 69Z','#adb08b',ink,1.8),
    fill('M10 52 26 38 34 29 39 29 54 16 60 14 53 27 42 32 35 42 27 43 17 54Z','#dcce9e'),
    fill('M32 49 41 39 50 32 58 19 60 15 67 25 63 30 63 35 55 45 45 47 41 53Z','#788778'),
    fill('M48 59 57 46 69 40 72 29 81 38 79 44 68 48 63 57Z','#96987b'),
    fill('M5 55 26 46 31 47 25 52 20 54 32 53 47 48 51 46 49 51 40 57 39 60 53 58 64 51 77 47 73 53 61 60 54 68Z','#94a16a'),
    line('M28 44 35 38 38 33M46 35 51 31 56 23M61 44 67 40 69 35M63 53 72 48','#e5d4ab',1.2),
    ...spruce(18,55,9), ...spruce(24,58,10), ...spruce(46,61,10), ...spruce(51,63,8)
  ],
  'sar-planina': [
    ...plinth,
    fill('M4 55 20 41 28 25 35 34 45 15 49 20 54 10 66 29 75 19 80 29 90 40 96 48 55 69Z','#88958a',ink,1.8),
    fill('M13 48 28 26 26 38 21 43 22 46 34 40 45 17 47 24 41 33 38 40 47 35 54 12 58 22 49 36 43 43 29 51Z','#d4d0b0'),
    fill('M49 38 58 22 65 31 74 21 71 34 63 41 64 36 57 39Z','#647875'),
    fill('M68 41 75 22 79 30 88 39 81 36 77 31 76 36Z','#d5cdab'),
    fill('M7 54 23 47 30 49 42 44 48 41 60 41 67 44 77 38 94 47 55 69Z','#99ab78'),
    fill('M22 53 35 49 47 44 61 44 68 47 64 52 57 54 47 60 37 59Z','#4d7471'),
    fill('M26 54 38 50 48 46 60 46 65 48 59 51 53 52 45 57 37 58Z','#69aeb3'),
    line('M31 54 44 50 50 47M50 53 58 50','#c0dbcb',1.3),
    line('M29 61 38 63 44 62M69 50 76 47 86 47','#d5ca98',1.2)
  ]
};

const paths = new Map();
export function drawParkMarker(ctx, place, x, y, size) {
  if (!scenes[place.id] || !(size > 0)) return;
  if (!paths.has(place.id)) {
    paths.set(place.id, scenes[place.id].map(part=>({...part, path:new Path2D(part.d)})));
  }
  ctx.save();
  ctx.translate(x-size/2,y-size*.42);
  ctx.scale(size/100,size/100);
  ctx.lineJoin='round';ctx.lineCap='round';
  for (const {color,stroke,width,path} of paths.get(place.id)) {
    if (color) {ctx.fillStyle=color;ctx.fill(path);}
    if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(path);}
  }
  ctx.restore();
}

export function parkDetails(park) {
  const shapes=scenes[park.id].map(({d,color,stroke,width})=>
    `<path d="${d}" fill="${color||'none'}"${stroke ? ` stroke="${stroke}" stroke-width="${width}"` : ''}/>`
  ).join('');
  const illustration=`<svg role="img" aria-label="${esc(park.motif)}" viewBox="0 0 100 84" width="106" height="89" style="float:right;margin:0 0 3px 4px" stroke-linejoin="round" stroke-linecap="round">${shapes}</svg>`;
  return `<div class="tag">Natural wonder · National park</div><h2>${esc(park.name)}</h2>
    ${illustration}<p>Designated in <strong>${park.year}</strong><br><strong>${park.areaHa.toLocaleString('en-GB')} ha</strong> of protected land and water.</p>
    <p style="clear:both">${esc(park.description)}</p>${park.statusNote ? '<p>'+esc(park.statusNote)+'</p>' : ''}
    <a href="${esc(park.url)}" target="_blank" rel="noreferrer">Park landscape</a> · <a href="${parkTable}" target="_blank" rel="noreferrer">RZS park figures, 2024</a>
    <small>Marker at a <a href="${pointTable}" target="_blank" rel="noreferrer">published representative park location</a>.</small>`;
}
