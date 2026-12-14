import {messages} from './serbian.js';
// Keep canonical names, search indexes and URLs independent of the display script.
const alphabet = 'абвгдђежзијклљмнњопрстћуфхцчџш';
const letters = 'a b v g d đ e ž z i j k l lj m n nj o p r s t ć u f h c č dž š'.split(' ');
const toLatin = new Map([...alphabet].map((key,i)=>[key,letters[i]]));
const toCyrillic = new Map(letters.map((key,i)=>[key,alphabet[i]]));
const titleCase = word => word[0].toUpperCase()+word.slice(1);

export function latin(text) {
  return text.replace(/[а-яђјљњћџ]/gi, (letter,i) => {
    const lower=letter.toLowerCase();
    const replacement=toLatin.get(lower);
    if (!replacement) return letter;
    if (lower===letter) return replacement;
    return /[А-ЯЂЈЉЊЋЏ]/.test(text[i+1]||text[i-1]) ? replacement.toUpperCase() : titleCase(replacement);
  });
}

export function cyrillic(text) {
  return text.replace(/dž|lj|nj|[a-zđćčšž]/gi, group=>{
    const lower=group.toLowerCase();
    const result=toCyrillic.get(lower);
    return !result ? group : lower===group ? result : result.toUpperCase();
  });
}

const key='serbia-civ.language.v1';
const locales=['en','sr-Latn','sr-Cyrl'];
let locale='en';
try {
  const saved=localStorage.getItem(key);
  if (locales.includes(saved)) locale=saved;
} catch { /* Private browsing may disable storage. */ }

function script(text) {
  if(locale!=='sr-Cyrl')return text;
  // Product names, international identifiers and SI units retain their script.
  return text.split(/(\b(?:ESA WorldCover project 2021 \/ Contains modified Copernicus Sentinel data \(2021\) processed by ESA WorldCover consortium|OpenStreetMap contributors|Civilization|MIT|CC0|G20231179|RS|nama_10_gdp|nama_10_pc|Terrarium|Serbia Civ|USA Civ|PNG|PDF|GISCO|ESA|WorldCover|WORLDCOVER|JRC|Eurostat|EuroGeographics|GeoNames|OpenStreetMap|ODbL|geoBoundaries|Natural Earth|Mapzen Terrain Tiles|eKapija|N1|UNESCO|GHS-POP|CC BY|SRTM|Wikidata|R2023A|km|m|ha|MW)\b)/g)
    .map((segment,index)=>index%2?segment:cyrillic(segment)).join('');
}
export function placeName(text) {
  if (locale==='en') return text;
  return script(part(text.replace(/\bBelgrade\b/g,'Beograd')));
}

const phrases=new Map();
for(const pair of messages.trim().split('\n')){
  const [english,serbian]=pair.split('|');
  phrases.set(english.toLowerCase(),serbian);
}

const locations=new Set(['belgrade','novi sad','niš']);
export function registerPlaces(places) {
  for(const p of places) if(p?.name) locations.add(p.name.toLowerCase());
  if(locale!=='en' && typeof document!=='undefined') localize(document.body);
}

// These messages contain runtime values. Keep them separate from static labels
// so a year, a town name or a measured value never needs a dictionary entry.
const forms=[
  [/^1 (site|night|point)$/, unit=>'1 '+part(unit)],
  [/^([+−-]?[\d.,]+) (per 1,000|per 10,000|per 100 children|per 100|years|births per woman|pp|months|sectors|hours|points|sites)$/, (n,unit)=>n+' '+part(unit)],
  [/^Correct! (.+)$/,name=>'Tačno! '+part(name)],
  [/^Manufacturing accounts for ([\d.]+)% of classified jobs here\. Rank (\d+) of (\d+) in 2022\.$/,(pct,rank,total)=>'Prerađivačka industrija čini '+pct+'% razvrstanih radnih mesta. Rang za 2022. je '+rank+'. od '+total+'.'],
  [/^The local share of classified jobs in this sector is ([\d.]+) times the national share\.$/,n=>'Lokalni udeo razvrstanih radnih mesta u ovom sektoru iznosi '+n+' puta koliko i udeo u Srbiji.'],
  [/^(.+) ↗$/,name=>part(name)+' ↗'],
  [/^(.+) → Belgrade$/,name=>part(name)+' → Beograd'],
  [/^([+−-]?[\d.,]+) people$/i,n=>n+' osoba'],
  [/^(.+), (\d{4}–\d{4})$/,(name,period)=>part(name)+', '+period],
  [/^Explore (\d+) city municipalities$/i,n=>'Istraži gradske opštine ('+n+')'],
  [/^Explore (\d+) census settlements$/i,n=>'Istraži popisna naselja ('+n+')'],
  [/^All (\d+)$/i,n=>'Sve ('+n+')'],
  [/^Rank all (\d+) local units$/i,n=>'Rang-lista svih lokalnih jedinica ('+n+')'],
  [/^(.+) city municipality$/i,name=>'Gradska opština, '+part(name)],
  [/^(.+) City View$/i,name=>'Prikaz grada '+part(name)],
  [/^Compare with (.+) as a whole$/i,name=>'Uporedi sa celim gradom ('+part(name)+')'],
  [/^All nine resources in (.+)$/i,name=>'Svih devet resursa, '+part(name)],
  [/^([\d.,]+)% of Serbia’s recorded total\. Of the nine resources compared, this is the one for which (.+) accounts for the largest national share\.$/,(pct,name)=>pct+'% ukupne količine u Srbiji. Od devet resursa, '+part(name)+' za ovaj resurs ima najveći udeo u ukupnoj količini u zemlji.'],
  [/^RZS Table (.+)$/i,id=>'RZS, tabela '+id],
  [/^RZS (\w+) release \(PDF\)$/i,m=>'Saopštenje RZS za '+part(m).toLowerCase()+' (PDF)'],
  [/^(\d+) of (\d+) mapped areas have a published figure for (\w+)\.$/,(n,total,m)=>'Objavljeni podaci za '+part(m).toLowerCase()+', '+n+' od '+total+' područja.'],
  [/^([\d.,]+) residents?$/i,n=>n+' stanovnika'],
  [/^About ([\d.,]+) residents?$/i,n=>'Približno '+n+' stanovnika'],
  [/^([\d.,]+) jobs$/i,n=>n+' radnih mesta'],
  [/^([\d.,]+) nights$/i,n=>n+' noćenja'],
  [/^([\d.,]+) head$/,n=>n+' grla'],
  [/^([\d.,]+) hives$/,n=>n+' košnica'],
  [/^([\d.,]+) residents\/km²$/i,n=>n+' stanovnika/km²'],
  [/^([\d.,]+) jobs per 100 employed residents$/i,n=>n+' radnih mesta na 100 zaposlenih stanovnika'],
  [/^([\d.,]+) RSD net \/ month$/,n=>n+' RSD neto mesečno'],
  [/^([\d.,]+)% of local jobs$/,n=>n+'% lokalnih radnih mesta'],
  [/^([\d.,]+)× the national share of classified employment\.$/,n=>n+'× republički udeo u razvrstanim radnim mestima.'],
  [/^Location quotient: this share is ([\d.,]+)× the Serbia share$/,n=>'Koeficijent lokalizacije, '+n+'× udeo u Srbiji'],
  [/^Location quotient: the local share of jobs in these industries is ([\d.,]+)× the national share\.$/,n=>'Udeo ovih delatnosti u lokalnim radnim mestima iznosi '+n+'× udeo u Srbiji.'],
  [/^(.+) district$/,s=>'Četvrt · '+part(s)],
  [/^RZS classifies ([\d.,]+) local jobs by industry\.$/,n=>'RZS razvrstava '+n+' lokalnih radnih mesta po delatnostima.'],
  [/^These figures represent ([\d.,]+) working residents\. Each stands for about 5%\. Select a figure to see its occupation group\.$/,n=>'Figure predstavljaju '+n+' zaposlenih stanovnika. Svaka predstavlja oko 5%. Izaberi figuru za prikaz grupe zanimanja.'],
  [/^Shares use employment classified by industry\. Separately registered farmers: ([\d,]+)\.$/,n=>'Udeli su zasnovani na radnim mestima razvrstanim po delatnostima. Broj posebno registrovanih poljoprivrednika je '+n+'.'],
  [/^([\d.,]+) residents ÷ ([\d.,]+) km²\. Area is estimated from the mapped 2017 boundary\.$/,(n,area)=>n+' stanovnika ÷ '+area+' km². Površina je procenjena na osnovu granice iz 2017.'],
  [/^([\d.,]+) manufacturing jobs among ([\d.,]+) local jobs classified by industry\.$/,(n,total)=>'Prerađivačka industrija obuhvata '+n+' od '+total+' lokalnih radnih mesta razvrstanih po delatnostima.'],
  [/^([\d.,]+) people in this occupation group among ([\d.,]+) working residents\.$/,(n,total)=>n+' od '+total+' zaposlenih stanovnika pripada ovoj grupi zanimanja.'],
  [/^([\d,]+) residents in the 2022 census\. Open population lens\.$/,n=>n+' stanovnika po popisu 2022. Otvori sloj stanovništva.'],
  [/^([\d,]+) registered employed residents in (\d+)\. Open the municipal Explorer\.$/,(n,year)=>n+' registrovanih zaposlenih stanovnika '+year+'. Otvori opštinski istraživač.'],
  [/^(\d+) GDP of €([\d.]+) billion at current prices(.*)\. Open the Economy advisor\.$/,(year,n,flag)=>'BDP za '+year+'. iznosi '+n+' milijardi evra u tekućim cenama'+(flag?' (prethodni podatak)':'')+'. Otvori savetnika za privredu.'],
  [/^(\d+) mapped national parks\. Open Natural wonders\.$/,n=>n+' nacionalnih parkova. Otvori čuda prirode.'],
  [/^Below (.+)$/i,value=>'Ispod '+value],
  [/^Updated (\d{4}-\d\d-\d\d)$/,date=>'Ažurirano '+date],
  [/^Table (\d+), (\d{4})$/,(n,y)=>'Tabela '+n+', '+y],
  [/^HEX (\d+)$/i,id=>'Polje '+id],
  [/^([\d.,]+) m at the hex centre\.$/,n=>n+' m u središtu polja.'],
  [/^(.+) (\d{4}(?:–\d{4})?)$/,(name,year)=>part(name)+' '+year]
];

function part(source) {
  const text=source.trim();
  if(text==='share')return 'udeo';
  if(text==='jobs')return 'radnih mesta';
  const id=text.toLowerCase();
  const fixed=phrases.get(id);
  if(fixed) return text===text.toUpperCase() ? fixed.toUpperCase() : fixed;
  if(locations.has(id))return text.replace(/Belgrade/g,'Beograd').replace(/BELGRADE/g,'BEOGRAD');
  if(text.includes('·')) return text.split('·').map(s=>part(s)).join(' · ').trim();
  for(const [pattern,format] of forms) {
    const match=pattern.exec(text);
    if(match)return format(...match.slice(1));
  }
  return text;
}

export function translate(text) {
  if(locale==='en' || !text || !/[A-Za-zĐĆČŠŽđćčšž]/.test(text))return text;
  const clean=text.trim(),id=clean.toLowerCase();
  if(clean.includes('·') && !phrases.has(id)){
    return text.split('·').map(translate).join('·');
  }
  const translated=part(clean);
  if(translated===clean && !phrases.has(id) && !locations.has(id))return text;
  return text.replace(clean,()=>script(translated));
}

// Several panels render from HTML templates, others update individual text
// nodes. Preserve the source wording so switching script never re-translates
// the previous translation or replaces a control, a listener, or its focus.
const originals=new WeakMap();
const attributes=['aria-label','title','placeholder','aria-valuetext'];
function update(node,key,read,write) {
  let record=originals.get(node);
  const current=read(), previous=record?.[key];
  const source=current===previous?.output ? previous.source : current;
  if(!source)return;
  const label=source==='Share' && node.parentElement?.matches('th,td') ? 'Share of jobs' : source;
  const output=locale==='en'?source:translate(label);
  if(output!==current){
    if(!record){record={};originals.set(node,record);}
    record[key]={source,output};
    write(output);
  }
}
function localize(node) {
  if(node.nodeType===Node.TEXT_NODE) {
    if(!node.data.trim())return;
    const parent=node.parentElement;
    if(parent?.tagName==='OPTION' && !parent.hasAttribute('value'))parent.value=parent.text;
    update(node,'text',()=>node.data,value=>node.data=value);
    return;
  }
  if(node.nodeType!==Node.ELEMENT_NODE||node.matches('script,style,#language,[translate="no"],#collections,#bookmark-list h3'))return;
  for(const key of attributes){
    if(node.hasAttribute(key))update(node,key,()=>node.getAttribute(key),value=>node.setAttribute(key,value));
  }
  if(node.matches('svg[aria-hidden="true"]'))return;
  for(const child of node.childNodes)localize(child);
}

export function initLanguage(redraw=()=>{}) {
  const host=document.getElementById('language');
  if(!host)return;
  host.innerHTML='<span aria-hidden="true"></span><select id="atlas-language"><option lang="en" value="en">English</option><option lang="sr-Latn" value="sr-Latn">Srpski (latinica)</option><option lang="sr-Cyrl" value="sr-Cyrl">Српски (ћирилица)</option></select>';
  const selector=host.querySelector('select');
  const observer=new MutationObserver(changes=>{
    for(const change of changes){
      if(!change.target.isConnected||change.target.parentElement?.closest('#language,[translate="no"]'))continue;
      if(change.type==='childList'){
        for(const child of change.addedNodes)if(child.isConnected)localize(child);
      }else if(change.type==='attributes'){
        const el=change.target, name=change.attributeName;
        if(el.hasAttribute(name))update(el,name,()=>el.getAttribute(name),value=>el.setAttribute(name,value));
      }else localize(change.target);
    }
  });
  function apply() {
    observer.disconnect();
    document.documentElement.lang=locale;
    selector.value=locale;
    selector.title=locale==='en'?'Language':script('Jezik');
    selector.setAttribute('aria-label',selector.title);
    host.querySelector('span').textContent=locale==='en'?'EN':script('SR');
    localize(document.body);
    if(locale!=='en')observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributeFilter:attributes});
  }
  selector.onchange=()=>{
    locale=selector.value;
    try{localStorage.setItem(key,locale);}catch{}
    apply();
    redraw();
  };
  apply();
}
