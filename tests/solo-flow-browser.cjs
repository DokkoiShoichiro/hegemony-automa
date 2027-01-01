const {chromium}=require(process.argv[2]||'playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 // Detailed physical playback is exercised in scene-playback-browser; keep the full rules run immediate.
 await page.addInitScript(()=>localStorage.setItem('wca-solo-display',JSON.stringify({motion:'instant',autoResult:true})));
 await page.goto(process.env.APP_URL||'http://127.0.0.1:4173');
 assert.equal(await page.locator('#setupSolo').isChecked(),true);
 await page.locator('#setupWelcomeForm button[type=submit]').click();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wca-assistant-v4')));
 const safe=async()=>{assert.equal(await page.locator('#boardInstructionDialog[open]').count(),0);assert.equal(await page.locator('#error').isVisible(),false,await page.locator('#error').textContent());};
 const playMain=async(s)=>{
  if(!s.playerFreeAction&&s.turn===1){await page.locator('#tableFree').click();await page.locator('[data-free-kind=PRICE]').click();await page.locator(`[data-price-food="${s.records.personal.Capitalist.values.foodPrice===15?9:15}"]`).click();await page.locator('#tableChoiceCommit').click();}
  const open=async()=>{await page.locator('[name=playerCard]').first().check();await page.locator('[data-card-mode=basic]').click();};await open();
  if(s.turn===2){await page.locator('#tableBeginLobby').click();await page.locator('#tableChoiceCommit').click();return;}
  if(s.turn===3&&s.records.trade.businessDeals.length){await page.locator('#tableBeginDeal').click();await page.locator('[data-table-deal="0"]').click();await page.locator('[data-table-deal-destination=freeTrade]').click();await page.locator('#tableDealCommit').click();return;}
  if(s.turn===4){await page.locator('#tableBeginExport').click();const eligible=page.locator('[data-table-export-offer][aria-disabled=false][aria-pressed=false]');if(await eligible.count()){await eligible.first().click();await page.locator('#tableExportCommit').click();return;}await page.locator('#tableExportCancel').click();await open();}
  if(s.turn===5&&Object.entries(s.records.companies).filter(([id,c])=>c.status==='built'&&id.startsWith('cc_')).length<12){await page.locator('#tableBeginBuild').click();const market=page.locator('[data-table-market]:not(:disabled)');if(await market.count()){await market.first().click();if(await page.locator('#tableBuildCommit').isEnabled()){await page.locator('#tableBuildCommit').click();return;}}await page.keyboard.press('Escape');await open();}
  await page.locator('#tableBeginPressure').click();await page.locator('#tableChoiceCommit').click();
 };
 console.log('solo setup completed');let data=await saved();assert.equal(data.state.playMode,'solo');assert.equal(data.state.phase,'player');assert.equal(data.state.log.filter(l=>l.type==='action').length,1);assert.equal(await page.locator('#soloStage').isVisible(),true);await safe();
 for(const width of [320,390,1280]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`overflow at ${width}`);}
 await page.setViewportSize({width:390,height:844});
 const same=(a,b,label)=>assert(JSON.stringify(a)===JSON.stringify(b),label);const before=await saved();await page.reload();same(await saved(),before,'initial reload changed save');console.log('initial reload passed');
 await page.locator('[name=playerCard]').first().check();await page.locator('[data-card-mode=basic]').click();await page.locator('#tableBeginPressure').click();await page.locator('#tableChoiceCommit').click();
 const used=await saved();assert.equal(used.state.playerCards.used,true);await safe();
 await page.locator('#playerEnd').click();data=await saved();assert.equal(data.state.turn,2);assert.equal(data.state.log.filter(l=>l.type==='action').length,2);await safe();
 await page.locator('#undo').click();same((await saved()).state,used.state,'grouped undo/reload changed player choice');await page.reload();same((await saved()).state,used.state,'grouped undo/reload changed player choice');await page.locator('#playerEnd').click();console.log('undo and resume passed');
 // Play the actual human controls until final scoring; no automa/phase buttons.
 for(let i=0;i<140;i++){
  const s=(await saved()).state;if(i%10===0)console.log('solo progress',i,s.round,s.turn,s.phase);await safe();if(s.voteReview){await page.locator('#voteReviewContinue').click();continue;}if(s.phase==='finished')break;
  if(s.phase==='player'){
   if(s.playerCards.used)await page.locator('#playerEnd').click();
   else{await playMain(s);}
  }else if(s.phase==='election'){
   if(s.election.step==='declare'){
    assert.equal(await page.locator('[data-election-cube]').first().isVisible(),false);
    await page.locator('[data-vote-side=against]').click();
    await page.locator('#tableVoteReveal').click();
   }else{await page.locator('#tableVoteResolve').click();}
  }else throw Error(`Unexpected automatic stop: ${s.phase}`);
 }
 data=await saved();assert.equal(data.state.phase,'finished');assert.equal(data.state.round,5);assert.equal(data.state.log.filter(l=>l.type==='action').length,25);assert.equal(data.state.playerCards.classes.Capitalist.discard.length,25);assert(new Set(data.state.log.filter(l=>['playerLobby','playerPressure','playerPurchase','playerExport','playerBuild'].includes(l.type)).map(l=>l.type)).size>=4,'full game should exercise different main actions');assert(data.state.log.some(l=>l.type==='capitalistFree'));assert.equal(await page.locator('#flow .winner').count()>0,true);await safe();
 await page.reload();same(await saved(),data,'finished reload changed save');
 // A human proposer has fixed stance; retain the influence choice and reveal once.
 await page.evaluate(()=>{state=WCA.reduce(WCA.initial(),{type:'setup',players:2,automaClass:'Working',playMode:'solo',confirmed:true,managePlayerCards:true});state.phase='election';state.election={step:'declare',mode:'immediate',queue:[{id:'2',from:'B',target:'A',proposer:'Capitalist',immediate:true}],current:0,returnPhase:'player',results:[]};state.records.personal.Capitalist.values.influence=2;history=[];persist();});
 await page.reload();data=await saved();assert.equal(data.state.election.step,'influence');assert.equal(await page.locator('#tableVoting').isVisible(),true);const cubes=data.state.election.cubes;await page.reload();assert.deepEqual((await saved()).state.election.cubes,cubes);await page.locator('[data-influence-count="1"]').click();await page.locator('#tableVoteResolve').click();await safe();assert.equal((await saved()).state.phase,'player');
 assert.equal(await page.locator('#voteReviewDialog[open]').count(),1);await page.locator('#voteReviewContinue').click();
 assert.match(await page.locator('#soloProgress .election-result').textContent(),/政策2：可決|政策2：否決/);
 await page.locator('#soloStageMenu').click();await page.locator('[data-scene-menu=history]').click();await page.screenshot({path:process.env.SOLO_SCREENSHOT||'/workspace/scratch/solo-after.png',fullPage:true});
 // Existing assistant saves retain their explicit execution flow after reload.
 await page.evaluate(()=>{state=WCA.reduce(WCA.initial(),{type:'setup',players:2,automaClass:'Working',confirmed:true,managePlayerCards:true});history=[];persist();});await page.reload();assert.equal((await saved()).state.phase,'start');assert.equal(await page.locator('#soloProgress').count(),0);assert.equal(await page.locator('#next').isVisible(),true);
 assert.deepEqual(errors,[]);console.log('PASS solo browser: new game, mobile/desktop, 25 human turns to final score, voting, grouped undo, saved resume, legacy mode');
 }finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
