const {chromium}=require(process.argv[2]||'playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('wca-solo-display',JSON.stringify({motion:'instant'})));
  await page.goto('http://127.0.0.1:4173');await page.locator('#setupWelcomeLater').click();
  for(const [players,mode]of [[3,'Middle'],[3,'ThreeWorking'],[3,'ThreeCapitalist'],[2,'Working'],[2,'Capitalist']]){
   await page.evaluate(({players,mode})=>{state=E.reduce(E.initial(),{type:'setup',players,automaClass:mode,playMode:'solo',managePlayerCards:true,confirmed:true,randomSeed:82,middleSkill:'Blue',immigrationDeck:Object.keys(E.IMMIGRATION_CARD_DATA)});state.phase='player';history=[];render();persist();},{players,mode});
   const stable=await page.evaluate(()=>localStorage.getItem('wca-assistant-v4'));
   assert.equal(await page.locator('[data-score-owner]').count(),players);
   assert.equal(await page.locator('.table-score .table-round').count(),0);
   assert.equal(await page.locator('.table-policies [data-info-open=policy]').count(),7);
   if(players===3){assert.equal(await page.locator('#soloIntel .intel-desktop [data-info-faction]').count(),3);assert.equal(await page.locator('#soloIntel [data-info-faction=Working] [data-scene-value="Working.cash"]').count(),1);}
   for(const width of [1440,1280,900,768,390,320]){
    await page.setViewportSize({width,height:width<900?844:900});await page.mouse.move(0,0);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),mode+' page '+width);
    const cards=await page.evaluate(()=>{const nodes=[document.querySelector('.company-owner-cards'),document.querySelector('.table-public>div'),document.querySelector('#tableMiddleClass .middle-company-cards')].filter(Boolean);return nodes.map(n=>{const cs=[...n.children].map(x=>x.getBoundingClientRect());return{widths:cs.map(x=>x.width),gap:cs.length>1?(Math.abs(cs[1].top-cs[0].top)<1?cs[1].left-cs[0].right:cs[1].top-cs[0].bottom):8}})});
    for(const row of cards){for(const w of row.widths)assert(Math.abs(w-(width<900?118:126))<1,mode+' card '+width+' '+w);assert(Math.abs(row.gap-8)<1,mode+' gap '+width+' '+row.gap);}
    await page.locator('.hand-choice').first().click();
    const box=await page.locator('#tableCardDialog').evaluate(n=>{const a=n.querySelector('.working-card-actions,.table-inspect-action');return{w:a.getBoundingClientRect().width,overflow:a.scrollWidth-a.clientWidth,dialogOverflow:n.scrollWidth-n.clientWidth}});
    assert(box.w>=200,mode+' action '+width+' '+JSON.stringify(box));assert(box.overflow<=2);assert(box.dialogOverflow<=2);
    if(players===3&&mode==='Middle'&&[1440,390].includes(width))await page.screenshot({path:`/workspace/scratch/three-ui-card-${width}.png`});
    await page.keyboard.press('Escape');
   }
   await page.setViewportSize({width:1280,height:900});await page.locator('#tableFree').click();
   if(mode!=='Working'&&mode!=='ThreeCapitalist')assert(await page.locator('.working-free-body').evaluate(n=>n.clientWidth>600));
   await page.keyboard.press('Escape');
   for(const id of players===3?['Working','Middle','Capitalist']:['Working','Capitalist']){
    await page.locator(`[data-score-owner=${id}]`).click();assert.equal(await page.locator('#tableInfoDialog h2').innerText(),{Working:'労働者',Middle:'中産階級',Capitalist:'資本家'}[id]);assert(await page.locator(`#tableInfoDialog [data-scene-value="${id}.influence"]`).isVisible());
    if(id==='Middle')assert.match(await page.locator('#tableInfoDialog').innerText(),/購入済み/);
    await page.keyboard.press('Escape');
   }
   await page.locator('[data-table-company]').first().focus();await page.keyboard.press('Enter');assert(await page.locator('#tableInfoDialog').isVisible());assert.equal(await page.locator('dialog[open]').count(),1);await page.keyboard.press('Escape');
   await page.locator('.table-policies [data-info-open=policy]').first().click();assert.equal(await page.locator('[data-info-policy-option]').count(),3);await page.keyboard.press('Escape');
   await page.locator('[data-info-open=compare]').first().click();if(players===3)assert(await page.locator('[data-info-comparison^=mc_]').count()>0);await page.keyboard.press('Escape');
   if(players===3){await page.locator('[data-info-open=overview]').first().click();assert.equal(await page.locator('#tableInfoDialog [data-info-faction]').count(),3);await page.locator('#tableInfoDialog [data-info-open=score]').click();assert.match(await page.locator('#tableInfoDialog').innerText(),/中産階級/);await page.keyboard.press('Escape');}
   assert.equal(await page.evaluate(()=>localStorage.getItem('wca-assistant-v4')),stable);
   if(players===3&&mode==='Middle'){await page.mouse.move(0,0);await page.screenshot({path:'/workspace/scratch/three-ui-board-desktop.png'});await page.setViewportSize({width:390,height:844});await page.screenshot({path:'/workspace/scratch/three-ui-board-mobile.png'});}
  }
  assert.deepEqual(errors,[]);console.log('PASS all 5 solo roles: readable card/free dialogs at 6 widths, equal class scores and public references, fixed company gaps, independent 3-class information, no save mutation');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
