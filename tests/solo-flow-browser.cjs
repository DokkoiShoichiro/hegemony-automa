const {chromium}=require(process.argv[2]||'playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(process.env.APP_URL||'http://127.0.0.1:4173');
 assert.equal(await page.locator('#setupSolo').isChecked(),true);
 await page.locator('#setupWelcomeForm button[type=submit]').click();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wca-assistant-v4')));
 const safe=async()=>{assert.equal(await page.locator('#boardInstructionDialog[open]').count(),0);assert.equal(await page.locator('#error').isVisible(),false,await page.locator('#error').textContent());};
 console.log('solo setup completed');let data=await saved();assert.equal(data.state.playMode,'solo');assert.equal(data.state.phase,'player');assert.equal(data.state.log.filter(l=>l.type==='action').length,1);assert.equal(await page.locator('#soloProgress').isVisible(),true);await safe();
 for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`overflow at ${width}`);}
 await page.setViewportSize({width:390,height:844});
 const same=(a,b,label)=>assert(JSON.stringify(a)===JSON.stringify(b),label);const before=await saved();await page.reload();same(await saved(),before,'initial reload changed save');console.log('initial reload passed');
 await page.locator('[name=playerCard]').first().check();await page.locator('[data-card-mode=basic]').click();await page.locator('#capPressure').evaluate(el=>el.closest('details').open=true);await page.locator('#capPressure').click();
 const used=await saved();assert.equal(used.state.playerCards.used,true);await safe();
 await page.locator('#playerEnd').click();data=await saved();assert.equal(data.state.turn,2);assert.equal(data.state.log.filter(l=>l.type==='action').length,2);await safe();
 await page.locator('#undo').click();same((await saved()).state,used.state,'grouped undo/reload changed player choice');await page.reload();same((await saved()).state,used.state,'grouped undo/reload changed player choice');await page.locator('#playerEnd').click();console.log('undo and resume passed');
 // Play the actual human controls until final scoring; no automa/phase buttons.
 for(let i=0;i<140;i++){
  const s=(await saved()).state;if(i%10===0)console.log('solo progress',i,s.round,s.turn,s.phase);await safe();if(s.phase==='finished')break;
  if(s.phase==='player'){
   if(s.playerCards.used)await page.locator('#playerEnd').click();
   else{await page.locator('[name=playerCard]').first().check();await page.locator('[data-card-mode=basic]').click();await page.locator('#capPressure').evaluate(el=>el.closest('details').open=true);await page.locator('#capPressure').click();}
  }else if(s.phase==='election'){
   if(s.election.step==='declare'){
    assert.equal(await page.locator('[data-election-cube]').first().isVisible(),false);
    const choice=page.locator('select[data-election-side="Capitalist"]');if(await choice.count())await choice.selectOption('against');
    await page.locator('#electionDeclare').click();
   }else{const spend=page.locator('[data-human-spend="Capitalist"]');if(await spend.count())await spend.fill('0');await page.locator('#electionResolve').click();}
  }else throw Error(`Unexpected automatic stop: ${s.phase}`);
 }
 data=await saved();assert.equal(data.state.phase,'finished');assert.equal(data.state.round,5);assert.equal(data.state.log.filter(l=>l.type==='action').length,25);assert.equal(data.state.playerCards.classes.Capitalist.discard.length,25);assert.equal(await page.locator('#flow .winner').count()>0,true);await safe();
 await page.reload();same(await saved(),data,'finished reload changed save');
 // A human proposer has fixed stance; retain the influence choice and reveal once.
 await page.evaluate(()=>{state=WCA.reduce(WCA.initial(),{type:'setup',players:2,automaClass:'Working',playMode:'solo',confirmed:true,managePlayerCards:true});state.phase='election';state.election={step:'declare',mode:'immediate',queue:[{id:'2',from:'B',target:'A',proposer:'Capitalist',immediate:true}],current:0,returnPhase:'player',results:[]};state.records.personal.Capitalist.values.influence=2;history=[];persist();});
 await page.reload();data=await saved();assert.equal(data.state.election.step,'influence');assert.equal(await page.locator('[data-human-spend="Capitalist"]').isVisible(),true);const cubes=data.state.election.cubes;await page.reload();assert.deepEqual((await saved()).state.election.cubes,cubes);await page.locator('[data-human-spend="Capitalist"]').fill('1');await page.locator('#electionResolve').click();await safe();assert.equal((await saved()).state.phase,'player');
 assert.match(await page.locator('#soloProgress .election-result').textContent(),/政策2：可決|政策2：否決/);
 await page.locator('#soloRecent summary').click();await page.screenshot({path:process.env.SOLO_SCREENSHOT||'/workspace/scratch/solo-after.png',fullPage:true});
 // Existing assistant saves retain their explicit execution flow after reload.
 await page.evaluate(()=>{state=WCA.reduce(WCA.initial(),{type:'setup',players:2,automaClass:'Working',confirmed:true,managePlayerCards:true});history=[];persist();});await page.reload();assert.equal((await saved()).state.phase,'start');assert.equal(await page.locator('#soloProgress').count(),0);assert.equal(await page.locator('#next').isVisible(),true);
 assert.deepEqual(errors,[]);console.log('PASS solo browser: new game, mobile/desktop, 25 human turns to final score, voting, grouped undo, saved resume, legacy mode');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
