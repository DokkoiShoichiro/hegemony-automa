const {test}=require('node:test'),assert=require('node:assert/strict');
for(const n of ['companies','boards','middle','judge','capitalist','action-card-data','middle-cards','player-cards','middle-ai-cards','middle-automa','state-data','state','engine'])require('../dist/'+n+'.js');
const E=WCA;
function setup(extra={}){return E.reduce(E.initial(),{type:'setup',players:2,automaClass:'Working',playMode:'solo',confirmed:true,managePlayerCards:true,market:['cc_supermarket_pool','cc_clinic_pool','cc_electronics_auto','cc_shopping_mall_pool'],immigrationDeck:Object.keys(E.IMMIGRATION_CARD_DATA),...extra});}
function settle(s){const result=E.advanceSolo(s);assert.equal(result.issue,null,`${s.round}/${s.turn} ${s.phase}: ${result.issue}`);return result.state;}
function random(seed){return ()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);}

for(const seed of [1,42,2026])test(`solo game completes five rounds with only player decisions (seed ${seed})`,t=>{
 t.mock.method(Math,'random',random(seed));
 let s=setup({deck:E.randomDeck()}),decisions=0;
 while(s.phase!=='finished'&&decisions++<150){
  s=settle(s);if(s.phase==='finished')break;
  if(s.priceAdjustment&&!s.voteReview){s=E.reduce(s,{type:'policyPriceAdjust',changes:[]});continue;}
  if(s.voteReview){s=E.reduce(s,{type:'electionContinue'});continue;}
  if(s.phase==='player'){
   // Pressure is a legal player decision, not a shortcut around card consumption.
   s=E.reduce(s,s.playerCards.used?{type:'playerEnd'}:{type:'playerPressure',cardUid:s.playerCards.classes.Capitalist.hand[0]});
  }else{
   assert.equal(s.phase,'election');
   s=E.reduce(s,s.election.step==='declare'?E.soloDeclaration(s,{Capitalist:decisions%2?'favor':'against'}):E.soloResolution(s,{Capitalist:0}));
  }
  // A saved choice must resume without executing a second time or drawing again.
  const saved=JSON.parse(JSON.stringify(s));E.validate(saved);s=saved;
 }
 assert.equal(s.phase,'finished');assert.equal(s.round,5);
 assert.equal(s.log.filter(l=>l.type==='action').length,25);
 assert.equal(s.log.filter(l=>l.type==='productionProduce').length,5);
 assert.equal(s.log.filter(l=>l.type==='scoringApply').length,5);
 assert.equal(s.log.filter(l=>l.type==='preparationApply').length,4);
 assert.equal(s.log.filter(l=>l.type==='gameEndApply').length,1);
 assert.equal(s.playerCards.classes.Capitalist.discard.length,25);
 assert.deepEqual(settle(JSON.parse(JSON.stringify(s))),s);
});

test('a saved human choice and pending card remain untouched',()=>{
 const s=settle(setup());assert.equal(s.phase,'player');
 assert.deepEqual(E.advanceSolo(JSON.parse(JSON.stringify(s))),{state:s,events:[],issue:null});
 const pending=E.copy(s);pending.pendingPlayerCard={kind:'export',owner:'Capitalist',step:'choose'};
 assert.deepEqual(E.advanceSolo(pending),{state:pending,events:[],issue:null});
});

function vote(s,{proposer='Working',influence=2,step='declare'}={}){
 s=E.copy(s);s.phase='election';s.records.personal.Capitalist.values.influence=influence;
 s.election={step,mode:'immediate',queue:[{id:'2',from:'B',target:'A',proposer,immediate:true}],current:0,returnPhase:'player',results:[]};return s;
}
test('voting waits for human stance before drawing, then for influence after drawing',()=>{
 const s=vote(settle(setup()));assert.deepEqual(E.advanceSolo(s).state,s);
 assert.throws(()=>E.soloDeclaration(s),/賛否/);
 const n=E.reduce(s,E.soloDeclaration(s,{Capitalist:'against'},()=>0));
 assert.equal(n.election.step,'influence');assert.equal(Object.values(n.election.cubes).reduce((a,b)=>a+b,0),5);
 assert.deepEqual(E.advanceSolo(n).state,n);
 const saved=JSON.parse(JSON.stringify(n));assert.deepEqual(E.advanceSolo(saved).state,n);
 const result=settle(E.reduce(saved,E.soloResolution(saved,{Capitalist:1},()=>0)));
 assert.equal(result.phase,'player');assert.equal(result.records.personal.Capitalist.values.influence,1);
 assert.deepEqual(s.election.cubes,undefined);
});
test('human proposer with no influence still waits for result confirmation; reserved cubes are reused',()=>{
 const s=vote(settle(setup()),{proposer:'Capitalist',influence:0});
 s.election.reservedCubes={Working:2,Middle:1,Capitalist:2};
 const n=settle(s);assert.equal(n.phase,'player');assert.deepEqual(n.lastElection.cubes,s.election.reservedCubes);assert.deepEqual(n.voteReview.result,n.lastElection);assert.deepEqual(settle(n),n);
 assert.equal(n.log.filter(l=>l.type==='electionDeclare').at(-1).event.automatic,true);
});
test('emergency refill occurs before stance selection and does not happen twice on resume',()=>{
 const s=vote(settle(setup()));Object.assign(s.records.common.values,{workingVotesOutside:24,middleVotesOutside:25,capitalistVotesOutside:25});
 const n=settle(s);assert.equal(n.election.step,'declare');assert.deepEqual(n.election.partialCubes,{Working:1,Middle:0,Capitalist:0});
 assert.deepEqual(settle(JSON.parse(JSON.stringify(n))),n);
 const declared=E.reduce(n,E.soloDeclaration(n,{Capitalist:'against'},()=>0));
 assert.equal(Object.values(declared.election.cubes).reduce((a,b)=>a+b,0),5);
});
test('unknown judgments stop without changing the board or choosing pressure',t=>{
 const s=E.reduce(setup(),{type:'start'}),ready=E.reduce(s,{type:'checkAll'}),before=E.copy(ready);
 t.mock.method(WCAJudge,'evaluateAction',()=>({feasible:null,summary:'unknown'}));
 const result=E.advanceSolo(ready);assert.match(result.issue,/最優先行動/);assert.deepEqual(result.state,before);assert.deepEqual(ready,before);assert.equal(result.events.length,0);
});
test('resource use, education, and IMF run without physical confirmation',()=>{
 const s=settle(setup());s.phase='end';s.card={number:'1',...E.copy(WCAJudge.CARD_DATA['1'])};s.records.personal.Working.values.luxury=3;s.records.personal.Working.values.education=3;s.records.personal.Working.values.health=3;
 let result=E.advanceSolo(s);assert.equal(result.issue,null);assert.equal(result.state.phase,'player');
 assert(result.events.filter(l=>l.type==='freeAction').length>=3);
 const imf=E.copy(result.state);imf.phase='production';imf.production={step:'imf',laborPolicy:'B'};
 imf.turn=5;const pile=imf.playerCards.classes.Capitalist;pile.discard.push(...pile.hand.splice(0,5));
 Object.assign(imf.records.personal.State.values,{cash:0,loans:3});result=E.advanceSolo(imf);assert.equal(result.issue,null);
 const entry=result.events.find(l=>l.type==='productionImf');assert(entry);assert.equal(entry.event.automatic,true);
});
test('failed execution retains the last valid state; automatic loops have a bound',t=>{
 const s=setup(),before=E.copy(s);t.mock.method(WCARecords,'applyStart',()=>{throw Error('invalid record');});
 const result=E.advanceSolo(s);assert.equal(result.issue,'invalid record');assert.deepEqual(result.state,before);assert.deepEqual(s,before);
 assert.match(E.advanceSolo(s,{limit:0}).issue,/上限/);
});
test('legacy assistant games keep manual progression; unsupported solo setups are rejected',()=>{
 const s=setup({playMode:undefined});assert.deepEqual(E.advanceSolo(s),{state:s,events:[],issue:null});
 assert(E.isSolo(setup({automaClass:'Capitalist'})));
 assert.throws(()=>setup({automaClass:'Both'}),/ソロ自動進行/);
 assert.throws(()=>setup({managePlayerCards:false}),/ソロ自動進行/);
 const bad=setup();bad.automaClass='Capitalist';assert.throws(()=>E.validate(bad),/ソロ自動進行/);
});
