const {chromium}=require(process.argv[2]||'playwright'),assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{
 const page=await browser.newPage({viewport:{width:1280,height:900}}),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(process.env.APP_URL||'http://127.0.0.1:4173');await page.locator('#setupWelcomeForm button[type=submit]').click();
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wca-assistant-v4'))),same=(a,b,message)=>assert.equal(JSON.stringify(a),JSON.stringify(b),message);
 assert.equal(await page.locator('#soloWorkspace>#boardSummary').isVisible(),true);
 assert.equal(await page.locator('#soloWorkspace>#view-turn').isVisible(),true);
 assert.equal(await page.locator('#soloAutomaDetails').evaluate(el=>el.open),false);
 assert.equal(await page.locator('#soloDock #playerEnd').count(),1);assert.equal(await page.locator('#playerEnd').isDisabled(),true);
 assert.equal(await page.locator('#boardSummary [data-summary-class=Middle]').isVisible(),false);
 assert.equal(await page.locator('[data-solo-policy]').count(),7);
 assert.equal(await page.locator('[name=playerCard]:checked').count(),0);
 assert.equal(await page.locator('#playerCardSummary').innerText(),'');
 assert.equal(await page.locator('#cardEffectControls').innerText(),'');
 assert.equal(await page.locator('#flow .basic-actions').evaluate(el=>el.disabled),true);
 assert.equal(await page.locator('.hand-instruction').isVisible(),false);
 assert.equal(await page.getByRole('button',{name:'基本アクション',exact:true}).locator('svg').count(),1);
 assert(await page.evaluate(()=>{const b=document.querySelector('#boardSummary').getBoundingClientRect(),f=document.querySelector('#view-turn').getBoundingClientRect();return b.right<=f.left&&Math.abs(b.top-f.top)<2;}));
 const select=page.locator('[name=playerCard]').nth(1);await select.check();const selected=await select.getAttribute('value');
 assert((await page.locator('#playerCardSummary').innerText()).length>0);
 assert.equal(await page.locator('#flow .basic-actions').evaluate(el=>el.disabled),false);
 await page.getByRole('button',{name:'基本アクション',exact:true}).click();assert.equal(await page.evaluate(()=>document.activeElement.matches('#flow .basic-actions')),true);
 // Create a draft in an existing purchase form. Board inspection must not rerender it.
 await page.locator('#capPurchaseSource').evaluate(el=>el.closest('details').open=true);
 const draft=page.locator('#capDestination');
 assert.equal(await draft.count(),1);await draft.selectOption('freeTrade');const draftValue=await draft.inputValue(),before=await saved();
 await page.locator('#soloOpenBoard').click();assert.equal(await page.locator('#soloBoardDialog[open]').count(),1);
 same(await saved(),before,'opening board changed saved game');
 assert.equal(await page.locator('#soloBoardDialog [data-solo-policy]').count(),7);
 await page.locator('#soloBoardDialog [data-summary-companies=Capitalist]>summary').click();
 assert.equal(await page.locator('#soloBoardDialog [data-summary-company=cc_supermarket_init]').isVisible(),true);
 await page.keyboard.press('Escape');assert.equal(await page.locator('#soloBoardDialog').count(),0);
 assert.equal(await page.locator('#soloWorkspace>#boardSummary').count(),1);
 assert.equal(await page.locator('[name=playerCard]:checked').inputValue(),selected);assert.equal(await draft.inputValue(),draftValue);
 assert.equal(await page.evaluate(()=>document.activeElement.id),'soloOpenBoard');same(await saved(),before,'closing board changed game');
 for(const width of [320,390,768,1000,1280]){
  await page.setViewportSize({width,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`page overflow at ${width}`);
  const mobile=width<=1000;assert.equal(await page.locator('#soloWorkspace>#boardSummary').isVisible(),!mobile);
  await page.locator('#soloOpenBoard').click();
  assert.equal(await page.locator('#soloBoardDialog').evaluate(el=>el.scrollWidth<=el.clientWidth),true,`board overflow at ${width}`);
  await page.locator('#soloBoardClose').click();assert.equal(await draft.inputValue(),draftValue);
 }
 await page.setViewportSize({width:390,height:844});
 await page.locator('#capPressure').evaluate(el=>el.closest('details').open=true);await page.locator('#capPressure').click();
 let data=await saved();assert.equal(data.state.playerCards.used,true);assert.equal(await page.locator('#soloDock #playerEnd').isEnabled(),true);
 const used=data.state;await page.locator('#playerEnd').click();data=await saved();assert.equal(data.state.turn,2);assert.equal(data.state.phase,'player');
 for(const key of ['revenue','capital','influence','food','luxury','health','education'])assert.equal(await page.locator(`[data-solo-pocket=${key}]`).innerText(),String(data.state.records.personal.Capitalist.values[key]));
 assert.equal(await page.locator('#playerEnd').isDisabled(),true);
 await page.locator('#undo').click();same((await saved()).state,used,'undo changed the previous choice');assert.equal(await page.locator('#playerEnd').isEnabled(),true);
 await page.reload();same((await saved()).state,used,'reload changed game');assert.equal(await page.locator('#soloDock #playerEnd').count(),1);
 // The other board tabs still work and the turn dock does not cover their editors.
 await page.locator('#tab-personal').click();assert.equal(await page.locator('#view-personal').isVisible(),true);assert.equal(await page.locator('#soloDock').isVisible(),false);assert.equal(await page.locator('#soloProgress').isVisible(),false);
 await page.locator('#tab-turn').click();assert.equal(await page.locator('#soloDock').isVisible(),true);
 await page.getByRole('button',{name:'手札と効果',exact:true}).click();assert.equal(await page.evaluate(()=>document.activeElement.id),'playerHand');
 // A game without a human turn still provides a way back to its current decision.
 await page.evaluate(()=>{state.phase='election';state.election={step:'influence',mode:'immediate',queue:[{id:'2',from:'B',target:'A',proposer:'Capitalist'}],current:0,returnPhase:'player',results:[],sides:{Working:'against',Capitalist:'favor'},cubes:{Working:2,Capitalist:2,Middle:1},autoPlans:{Working:{type:'none',spend:0,cards:0}}};render();});
 assert.equal(await page.locator('#soloDock #playerEnd').count(),0);assert.equal(await page.locator('#soloDock button').last().innerText(),'選択へ戻る');
 await page.locator('#soloDock button').last().click();assert.equal(await page.evaluate(()=>document.activeElement.id),'flow');
 // Restore a normal choice and record the actual layouts.
 await page.evaluate(()=>{state=history.at(-1)||state;state.phase='player';delete state.election;render();});await page.evaluate(()=>scrollTo(0,0));
 await page.screenshot({path:'/workspace/scratch/solo-workspace-mobile.png'});await page.setViewportSize({width:1280,height:900});await page.screenshot({path:'/workspace/scratch/solo-workspace-desktop.png'});
 // Switching back to assistant mode restores the original DOM and controls.
 await page.evaluate(()=>{state=E.reduce(E.initial(),{type:'setup',players:2,confirmed:true,managePlayerCards:true});history=[];render();persist();});
 assert.equal(await page.locator('#soloWorkspace').count(),0);assert.equal(await page.locator('#soloDock').count(),0);assert.equal(await page.locator('#soloAutomaDetails').count(),0);assert.equal(await page.locator('#view-turn .layout>.board').count(),1);assert.equal(await page.locator('#boardSummary').isVisible(),true);
 assert.deepEqual(errors,[]);console.log('PASS solo workspace: side-by-side play, five widths, live board without losing drafts, focus restoration, policy view, resource dock, grouped undo/reload, voting and legacy DOM');
 }finally{await browser.close();}})().catch(error=>{console.error(error);process.exitCode=1;});
