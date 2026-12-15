import {latin} from './language.js';
// Index both scripts on the same Latin key. Keep the human label intact.
export function normalize(name){
  return latin(name).toLowerCase()
    .replaceAll('đ','dj').normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/[^a-z0-9]/g,'').replaceAll('beograd','belgrade');
}
const labels={city:'Cities',town:'Towns',municipality:'Municipalities','local-unit':'City municipalities',
  'census-settlement':'Census settlements',settlement:'Settlements',farm:'Farm resources',
  brutalism:'Brutalist Architecture',memorials:'Memorial Parks',museum:'Museums & Art',artwork:'Artworks',wonder:'Heritage',park:'Natural wonders',mine:'Mines',plant:'Power stations'};
const aliases={nis:['nish'],novisad:['neusatz','ujvidek'],pristina:['prishtina'],subotica:['szabadka']};
export function resultsFor(places,input){
  const query=normalize(input);
  if(!query)return [];
  const groups=new Map();
  for(const p of places){
    const name=normalize(p.name);
    const variants=[name,...aliases[name]||[]];
    if(p.sr)variants.push(normalize(p.sr));
    if(p.artist)variants.push(normalize(p.artist));
    if(p.heritage)variants.push(normalize(p.heritage));
    if(p.cyrillic)variants.push(normalize(p.cyrillic));
    if(name.startsWith('grad'))variants.push(name.slice(4));
    const score=Math.min(...variants.map(v=>v===query?0:v.startsWith(query)?1:v.includes(query)?2:Infinity));
    if(!Number.isFinite(score))continue;
    const group=labels[p.kind]||p.kind;
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push({p,score});
  }
  const order=Object.values(labels);
  return [...groups].map(([group,rows])=>({group,rows:rows.sort((a,b)=>a.score-b.score||
    a.p.name.localeCompare(b.p.name,'sr-Latn'))})).sort((a,b)=>a.rows[0].score-b.rows[0].score||
    order.indexOf(a.group)-order.indexOf(b.group));
}

export function bindSearch(field,out,places,select){
  field.oninput=()=>{
    const q=field.value.trim();
    out.hidden=!q;
    out.replaceChildren();
    if(!q)return;
    let count=0;
    for(const {group,rows} of resultsFor(places(),q)){
      const title=document.createElement('h3');
      title.textContent=group;
      out.append(title);
      for(const {p} of rows){
        const b=document.createElement('button');
        b.textContent=p.name;
        b.onclick=()=>{
          field.value='';out.hidden=true;field.blur();
          select(p);
        };
        out.append(b);
        if(++count===60){
          out.insertAdjacentHTML('beforeend','<p>Showing the first 60 results. Type more to narrow the list.</p>');
          return;
        }
      }
    }
    if(!count)out.innerHTML='<p>No matching places.</p>';
  };
  field.onkeydown=e=>{
    if(out.hidden)return;
    if(e.key==='Enter'){
      // A selected result can focus a dialog's close button during this keydown.
      e.preventDefault();out.querySelector('button')?.click();
    }
    if(e.key==='ArrowDown'){e.preventDefault();out.querySelector('button')?.focus();}
  };
  out.onkeydown=e=>{
    const buttons=[...out.querySelectorAll('button')],i=buttons.indexOf(e.target);
    if(i<0||!['ArrowDown','ArrowUp'].includes(e.key))return;
    e.preventDefault();
    if(e.key==='ArrowUp'&&!i)field.focus();
    else buttons[Math.min(buttons.length-1,i+(e.key==='ArrowDown'?1:-1))].focus();
  };
  out.parentElement.addEventListener('focusout',e=>{
    if(!e.currentTarget.contains(e.relatedTarget))out.hidden=true;
  });
}
