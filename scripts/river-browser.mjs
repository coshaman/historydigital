// Run against a server with an empty browser profile. No model requests.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch(process.env.PLAYWRIGHT_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH}:{});
const url=process.env.RIVER_URL||'http://127.0.0.1:4173/';
const faults=[];
try {
  const page=await browser.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror',error=>faults.push(error.message));
  await page.route('**/api/rpg/**',route=>route.fulfill({status:503,body:'offline'}));
  const get=s=>page.locator(s),click=s=>get(s).first().click();
  const ready=()=>get('html[data-game-ready]').waitFor();
  const act=()=>click('#actions button:visible');
  await page.goto(url);await ready();
  for(const [width,height] of [[1366,768],[1024,640],[844,390],[360,740],[390,844]]){
    await page.setViewportSize({width,height});
    for(const tab of ['#history-events-open','#roster-open','#trails']){
      await click(tab);
      assert.ok(await get('.journal').evaluate(e=>e.scrollHeight<=e.clientHeight+1&&document.body.scrollWidth<=innerWidth),width+' '+tab);
      await click('#dismiss');
    }
  }
  await click('#fold');await click('#fold');
  await click('#mission-walk');
  await get('#mission-walk').waitFor({state:'hidden'});
  await click('#use');await act();
  assert.match(await get('#bodyname').textContent(),/몸을 빌림/);
  const host=await get('#bodyname').textContent();
  await click('#journal-open');await click('#journal-close');
  await click('#history-events-open');
  await click('#actions button:nth-child(3)');
  await click('#actions button:nth-child(2)');
  await get('#source-reader[open]').waitFor();await click('#source-reader-close');
  await act();
  for(let step=1;step<=11;step++){
    if(step===2){await page.reload();await ready();}
    assert.equal(await get('#mission-progress').textContent(),step+' / 11');
    if(!await get('.reading').count())await click('#mission-walk');
    await get('.reading').waitFor();
    assert.notEqual(await get('#headline').textContent(),'길목이 막혔다');
    while(await get('#actions.await-line').count())await click('#forward-page');
    await get('#actions button:visible').last().click();await act();
  }
  assert.match(await get('#headline').textContent(),/죄와 벌 · 끝/);
  await act();assert.equal(await get('#bodyname').textContent(),host);
  console.log('PASS: menu sizing, walking, possession, novel, save recovery and return');
  await page.setViewportSize({width:1280,height:720});
  for(const [n,steps] of [3,2,3,2].entries()){
    await click('#trails');await click('#actions button:nth-child('+(n+1)+')');await act();
    for(let i=0;i<steps;i++){
      if(!await get('.reading').count())await click('#mission-walk');
      await get('.reading').waitFor();
      if(await get('#headline').textContent()==='바퀴 자국')await click('#actions button:nth-child(2)');
      await act();await act();
    }
    const title=await get('#headline').textContent();
    assert.match(title,/· 끝/);console.log('PASS:',title);
    await act();
  }
  for(const n of [1,2]){
    await click('#history-events-open');await click('#actions button:nth-child('+n+')');await act();
    await get('#mission-walk').waitFor({state:'hidden'});
    await click('#use');
    for(let i=0;i<12&&!await get('#source-reader[open]').count();i++){
      if(await get('#actions.await-line').count())await click('#forward-page');
      else if(await get('#actions button:visible').count())await act();
      else break;
    }
    await get('#source-reader[open]').waitFor();
    console.log('PASS: document',await get('#source-reader-title').textContent());
    await click('#source-reader-close');
  }
  assert.deepEqual(faults,[]);
}finally{await browser.close();}
