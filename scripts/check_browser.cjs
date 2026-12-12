// Run with npm run dev in a separate terminal. Uses a fresh isolated context.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.ATLAS_URL||'http://127.0.0.1:4173/';
(async()=>{
 const browser=await chromium.launch(process.env.CHROME_CHANNEL?{channel:process.env.CHROME_CHANNEL}:{});
 try{
  const errors=[],context=await browser.newContext({viewport:{width:1280,height:800},reducedMotion:'reduce'});
  const p=await context.newPage();
  p.on('pageerror',e=>{console.error(e);errors.push(e.message);});
  p.setDefaultTimeout(7000);
  const click=s=>p.locator(s).click(),visible=s=>p.locator(s).waitFor({state:'visible'});
  const ready=async()=>{await p.waitForSelector('#loading',{state:'detached'});await visible('#quick-lenses button:first-child');};
  const check=async selector=>{await visible(selector);assert.deepEqual(errors,[]);};
  async function advisors(id){
    await click('#advisors-button');await click('#'+id);
  }
  async function lens(id){
    await click('#lenses-button');
    await click('#lens-catalogue [data-lens="'+id+'"]');
    await check('#quick-lenses [aria-pressed=true][data-lens="'+id+'"]');
  }
  const requested=[];
  p.on('request',r=>requested.push(new URL(r.url()).pathname));
  await p.goto(base);
  await ready();
  await check('#guide');
  assert(!requested.some(path=>/farm-resources.json|city-municipalities.geojson|tourism.json/.test(path)));
  await click('#guide .hud-button');
  await click('#guide .hud-button');
  await check('#cv-overview');
  await click('#guide .hud-button');
  await check('#lens-catalogue');
  await click('#guide .hud-button');await click('#guide .hud-button');
  await check('#map-key');
  const ids=await p.locator('#lens-catalogue [data-lens]').evaluateAll(bs=>bs.map(b=>b.dataset.lens));
  assert.equal(ids.length,25);
  for(const id of ids)await lens(id);
  console.log('Onboarding and all 25 lenses passed.');
  await lens('census');
  await click('.time-steps button:first-child');
  await p.selectOption('#other-lens','pay-history');await check('#divider');
  await p.locator('#divider').press('ArrowRight');
  await click('#share-button');
  const shared=new URL(await p.inputValue('#share-link'));
  assert.match(shared.hash,/year=2002/);assert.match(shared.hash,/split=51/);
  await p.goto(shared.href);
  await p.waitForFunction(()=>document.querySelector('#divider')?.value==='51');
  await p.fill('#search','Ниш');await p.press('#search','Enter');await check('#profile-compare');
  assert.equal(await p.textContent('.city-heading h2'),'Niš');
  await click('[data-city-section=cv-workforce]');
  await p.goBack();
  await p.waitForFunction(()=>!location.hash.includes('tab=')&&document.querySelector('#cv-overview'));
  await p.goForward();
  await p.waitForFunction(()=>location.hash.includes('tab=cv-workforce')&&document.querySelector('#cv-overview'));
  await click('#share-button');
  for(const selector of ['#download-map','#download-card']){
    const [download]=await Promise.all([p.waitForEvent('download'),click(selector)]);
    assert.match(download.suggestedFilename(),/\.png$/);
    assert.equal(await download.failure(),null);
  }
  await click('#save-bookmark');await p.fill('#save-view input','Cities');await click('#save-view button');
  await check('#bookmark-list a');await click('#modal .close');
  await click('#profile-compare');await check('#pr-table');await click('#modal .close');
  await advisors('rankings');await check('#pr-list');await click('#modal .close');
  await advisors('discover');await click('.discovery-list button:nth-child(3)');
  for(let i=0;i<5;i++){await click('#answers button:first-child');await click('#next');}
  await check('#again');await click('#modal .close');
  console.log('Comparison, sharing, history, both exports, bookmarks, rankings and quiz passed.');
  await p.setViewportSize({width:390,height:844});
  await p.fill('#search','Нови Сад');await p.press('#search','Enter');await check('.sheet-grip');
  await click('.city-details-toggle');await check('#detail[data-size=folded]');
  await click('.city-details-toggle');await check('#detail[data-size=half]');
  const box=await p.locator('.city-heading').boundingBox();
  await p.mouse.move(box.x+40,box.y+20);await p.mouse.down();await p.mouse.move(box.x+40,box.y-70,{steps:5});await p.mouse.up();
  await check('#detail[data-size=full]');
  await click('#detail .close');
  await p.selectOption('#atlas-language','sr-Cyrl');
  await p.reload();await check('html[lang=sr-Cyrl] #lenses-button');
  await p.selectOption('#atlas-language','en');
  await lens('city-detail');await p.selectOption('#local-city','Vranje');
  assert.equal(await p.locator('#local-place option').count(),3);
  await lens('terrain');
  await advisors('display');await click('[data-option=accessible]');await click('#clean');
  await check('#restore-ui');await click('#restore-ui');
  console.log('Mobile sheet, language persistence, local map and display controls passed.');
  await advisors('display');await click('#install-offline');
  await p.locator('#remove-offline').waitFor({timeout:45000});
  await context.setOffline(true);
  await p.reload();await check('#quick-lenses button:first-child');
  await lens('farms');await check('#farm-category');
  await lens('city-detail');await check('#local-city');
  await context.setOffline(false);
  await advisors('display');await click('#remove-offline');
  await check('#install-offline');
  assert.deepEqual(errors,[]);
  console.log('Offline installation, reload, optional datasets and removal passed.');
  const retry=await browser.newPage();
  retry.on('pageerror',e=>errors.push(e.message));
  await retry.route('**/farm-resources.json',route=>route.abort(),{times:1});
  await retry.goto(base+'#lens=farms');
  await retry.locator('#layer-messages button').click({timeout:7000});
  await retry.locator('.layer-status').waitFor({state:'detached',timeout:7000});
  await retry.fill('#search','Arilje');
  await retry.locator('#results button').filter({hasText:'Raspberries'}).waitFor({timeout:7000});
  await retry.close();
  assert.deepEqual(errors,[]);
  console.log('Optional layer failure and retry passed.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
