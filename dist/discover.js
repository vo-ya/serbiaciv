import {esc} from './usaciv/format.js';
import {ranking,measures,areaName} from './profile-data.js';

const q=selector=>document.querySelector(selector);
const cache='serbia-civ.bookmarks.v1',welcome='serbia-civ.welcome.v1';
const pick=rows=>rows[Math.floor(Math.random()*rows.length)];
function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}
}
function store(key,value){
  try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
}

export function discover({data,openModal,selectPlace,switchLens,closeDetail,menu,reset,viewState,first}){
  const guide=q('#guide'),modal=q('#modal');
  const savedRows=read(cache,[]);
  const bookmarks=Array.isArray(savedRows)?savedRows.filter(row=>typeof row?.hash==='string'):[];
  const seat=name=>data.centres.find(p=>p.name===name);
  function leave(){delete guide.dataset.intro;guide.hidden=true;guide.replaceChildren();store(welcome,true);}
  function prompt(label,body,next,action){
    guide.hidden=false;
    guide.innerHTML='<div><strong>'+esc(label)+'</strong><p>'+esc(body)+'</p></div><button class="hud-button">'+esc(next)+'</button><button aria-label="Dismiss guide" class="dismiss-guide">×</button>';
    guide.querySelector('button').onclick=action;
    guide.querySelector('.dismiss-guide').onclick=leave;
  }
  function start(){
    modal.close();menu.closeMenus();leave();closeDetail();switchLens('terrain');reset();
    prompt('Explore Serbia','Choose a banner on the map to see the surrounding area, or start with Novi Sad.','Novi Sad',()=>{
      selectPlace(seat('Novi Sad'));
      prompt('City View','Select a statistic to see its rank. Try a district plaque to see the jobs behind it.','Map lenses',()=>{
        closeDetail();menu.openCatalogue();
        prompt('Choose a lens','Lenses colour the same places by different measures. Try comparing population density.','Density',()=>{
          menu.closeMenus();switchLens('density');menu.showKey();
          prompt('Read the key','Select a municipality for its value. Compare on the right adds a second measure.','Finish',leave);
        });
      });
    });
  }
  function random(){
    modal.close();menu.closeMenus();leave();
    const p=pick(data.centres);
    switchLens('terrain');selectPlace(p);
    const rows=ranking(data.provinces,'manufacturing'),r=rows.find(r=>r.place===p.region);
    prompt(p.name,r?'Manufacturing accounts for '+r.label+' of classified jobs here. Rank '+r.rank+' of '+rows.length+' in 2022.':'Explore the local workforce.','Another',random);
  }
  function followDanube(){
    modal.close();leave();closeDetail();menu.closeMenus();
    const sites=['Petrovaradin Fortress','Belgrade Fortress','Golubac Fortress','Lepenski Vir'];
    function visit(i){
      const site=data.wonders.find(p=>p.name===sites[i]);
      reset();selectPlace(site);
      const last=i===sites.length-1;
      prompt((i+1)+' / 4 · '+site.name,site.description,last?'Finish':'Next',last?leave:()=>visit(i+1));
    }
    visit(0);
  }
  function story(key,lens){
    modal.close();leave();menu.closeMenus();
    const rows=ranking(data.provinces,key);
    const stops=[rows[0],rows[Math.floor(rows.length/2)],rows.at(-1)];
    function visit(i){
      const row=stops[i];
      closeDetail();switchLens(lens);reset();selectPlace(row.place);
      prompt((i+1)+' / 3 · '+areaName(row.place),measures[key][0]+' · '+row.label+' · #'+row.rank+' / '+rows.length,
        i===2?'Finish':'Next',i===2?leave:()=>visit(i+1));
    }
    if(rows.length)visit(0);
  }
  function quiz(round=0,score=0){
    leave();menu.closeMenus();
    const key=['north','manufacturing','net','east','employment'][round];
    if(!key){
      openModal('<h2>Quiz complete</h2><p>'+score+' / 5</p><button class="hud-button" id="again">Play again</button>');
      q('#again').onclick=()=>quiz();return;
    }
    const axes={north:'lat',east:'lon'},axis=axes[key];
    const rows=axis?data.centres.map(place=>({place,value:+place[axis].toFixed(2),label:place[axis].toFixed(2)+'° '+(axis==='lat'?'N':'E')})):ranking(data.provinces,key);
    const options=[];
    if(!rows.length){openModal('<h2>Data unavailable</h2>');return;}
    const pool=[...new Map(rows.map(r=>[r.value,r])).values()];
    while(options.length<3&&pool.length)options.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
    const best=[...options].sort((a,b)=>b.value-a.value)[0];
    const question=axis?(axis==='lat'?'Which seat is farthest north?':'Which seat is farthest east?'):'Which area ranks highest?';
    openModal('<div class="eyebrow">Quiz · '+(round+1)+' / 5</div><h2>'+question+'</h2><p>'+esc(measures[key]?.[0]||'')+'</p><div class="discovery-list" id="answers">'+
      options.map(r=>'<button class="hud-button">'+esc(areaName(r.place))+'</button>').join('')+'</div><p id="feedback" role="status"></p><button class="hud-button" id="next" hidden>Next</button>');
    const buttons=[...document.querySelectorAll('#answers button')];
    buttons.forEach((button,i)=>button.onclick=()=>{
      buttons.forEach((b,j)=>{b.disabled=true;b.textContent=areaName(options[j].place)+' · '+options[j].label;});
      const correct=options[i]===best;
      q('#feedback').textContent=(correct?'Correct! · ':'Answer · ')+areaName(best.place)+' · '+best.label;
      q('#next').hidden=false;q('#next').onclick=()=>quiz(round+1,score+Number(correct));q('#next').focus();
    });
  }
  function saved(){
    menu.closeMenus();leave();
    openModal('<h2>Saved places</h2><p>Save the current map to a collection on this device.</p><form id="save-view"><input placeholder="Collection" aria-label="Collection" maxlength="45" list="collections"><datalist id="collections"></datalist> <button class="hud-button">Save view</button></form><p id="saved-status" role="status"></p><div id="bookmark-list"></div>');
    function render(){
      const list=q('#bookmark-list');
      list.replaceChildren();q('#collections').replaceChildren();
      for(const name of new Set(bookmarks.map(b=>b.collection))){
        q('#collections').append(new Option(name,name));
        const h=document.createElement('h3');h.textContent=name;list.append(h);
        for(const b of bookmarks.filter(row=>row.collection===name)){
          const row=document.createElement('div'),a=document.createElement('a'),remove=document.createElement('button');
          a.textContent=b.title;a.href='#'+new URLSearchParams(b.hash);a.onclick=()=>modal.close();
          remove.className='hud-button';remove.textContent='Remove';
          remove.onclick=()=>{bookmarks.splice(bookmarks.indexOf(b),1);persist();};
          row.append(a,remove);list.append(row);
        }
      }
    }
    function persist(){
      q('#saved-status').textContent=store(cache,bookmarks)?'Saved on this device.':'Storage unavailable. Changes are temporary.';
      render();
    }
    q('#save-view').onsubmit=e=>{
      e.preventDefault();
      const state=viewState(),collection=q('#save-view input').value.trim()||'Favourites';
      const hash=state.toString(),title=[state.get('place'),q('#legend-title').textContent].filter(Boolean).join(' · ');
      if(!bookmarks.some(b=>b.hash===hash&&b.collection===collection))bookmarks.push({hash,title,collection});
      persist();
    };
    render();
  }
  q('#discover').onclick=()=>{
    menu.closeMenus();leave();
    const choices=[['Quick tour',start],['Random place',random],['Geography quiz',()=>quiz()],['Saved places',saved],
      ['Follow the Danube',followDanube],
      ['Where manufacturing jobs cluster',()=>story('manufacturing','manufacturing')],
      ['Farming and the workforce',()=>story('agriculture','agriculture')],
      ['Professional occupations',()=>story('professionals','professionals')]];
    openModal('<h2>Discover Serbia</h2><div class="discovery-list">'+choices.map(([label],i)=>(i===4?'<h3>Guided stories</h3>':'')+'<button class="hud-button">'+label+'</button>').join('')+'</div>');
    document.querySelectorAll('.discovery-list button').forEach((b,i)=>b.onclick=choices[i][1]);
  };
  q('#save-bookmark').onclick=saved;
  if(first&&!read(welcome,false)){
    prompt('New to the atlas?','Start with a city, then explore the map.','Quick tour',start);
    store(welcome,true);
    for(const el of [q('#map'),q('#ribbon'),q('#lens-area')])el.addEventListener('pointerdown',()=>{
      if(!guide.hidden&&guide.dataset.intro==='true')leave();
    },{once:true});
    guide.dataset.intro='true';
    guide.addEventListener('click',()=>delete guide.dataset.intro,{once:true});
  }
}
