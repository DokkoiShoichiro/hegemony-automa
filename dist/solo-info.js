(function(root){
'use strict';
const R=root.WCARecords,E=root.WCA,goods=['food','luxury','health','education'],factions=['Working','Middle','Capitalist'];
const bagKeys={Working:'workingVotesOutside',Middle:'middleVotesOutside',Capitalist:'capitalistVotesOutside'};
const cache=new WeakMap();
function bag(s){return factions.map(id=>({id,inside:25-Number(s.records.common.values[bagKeys[id]]),outside:Number(s.records.common.values[bagKeys[id]]),participating:s.records.participants[id]!=='absent'}));}
function participants(s){return factions.filter(id=>s.records.participants[id]!=='absent').map(id=>({id,human:E.humanClass(s)===id,values:s.records.personal[id].values,pool:s.records.common.unemployed[id]||null}));}
function company(s,id){
 const definition=root.PlayerCards.companyDefinition(s.records,id);if(!definition)return null;
 const value=s.records.companies[id],production=R.productionPreview(s.records).items.find(c=>c.id===id),pools={Working:{...s.records.common.unemployed.Working},Middle:{...s.records.common.unemployed.Middle}};
 let staffable=true;const requirements=definition.workers.filter(req=>!(definition.class==='Middle'&&req.type!=='MiddleClass')).sort((a,b)=>(b.type==='Skilled')-(a.type==='Skilled'));
 for(const req of requirements){let found=false;for(const owner of ['Working','Middle']){if(s.records.participants[owner]==='absent')continue;const skill=Object.keys(pools[owner]).find(k=>pools[owner][k]>0&&R.workerFits(req,owner,k,definition.class));if(skill){pools[owner][skill]--;found=true;break;}}if(!found)staffable=false;}
 return {id,definition,value,base:Number(definition.production.amount),machineryBonus:Number(definition.production.machinery_bonus||0),potential:Number(definition.production.amount)+(value.machinery?Number(definition.production.machinery_bonus||0):0),actual:production?.amount??0,wages:definition.wages||{},staffable,remainingMachinery:6-Object.values(s.records.companies).filter(c=>c.status==='built'&&c.machinery).length};
}
// Run only deterministic settlement events on a copy. No elections, preparation,
// future automa turns, card draws or speculative random outcomes are executed.
function forecast(s){
 if(!E.isSolo(s)||!['player','election'].includes(s.phase))return null;
 if(cache.has(s))return cache.get(s);
 let result;
 try{
  // Settlement does not consult past events; keep the hypothetical log small.
  let next=E.copy({...s,log:[]});next.phase='production';next.production={step:'produce',laborPolicy:s.positions[2]};
  const productionRecords=s.records.common.tokens?.demonstration&&s.aside.actions.DEM==='demonstration'?R.resolveDemonstration(s.records).records:s.records;
  const production=R.productionPreview(productionRecords),produced=R.applyProduction(productionRecords).preview.storage;next=E.reduce(next,{type:'productionProduce'});
  const needs=R.foodNeedPlan(next.records,next.positions[6]);next=E.reduce(next,{type:'productionNeeds',plan:needs});
  if(root.MiddleClass?.hasMiddle(next.records)){const p=root.MiddleClass.foodPreview(next.records,next.positions),n=p.capitalistPrice<=p.foreignPrice?Math.min(p.shortage,p.capitalistStock):0;next=E.reduce(next,{type:'middleNeeds',plan:{Capitalist:n,Foreign:p.shortage-n}});}
  next=E.reduce(next,{type:'productionImf'});const imfChanged=Object.keys(s.positions).some(id=>s.positions[id]!==next.positions[id]);
  if(next.priceAdjustment)next=E.reduce(next,{type:'policyPriceAdjust',changes:[]});
  const tax=R.taxPreview(next.records,next.positions,next.production.laborPolicy);next=E.reduce(next,{type:'productionTaxes'});
  const scoring=R.scoringPreview(next.records),cap=next.records.personal.Capitalist.values;
  result={production,storage:produced,needs,tax,scoring,capital:scoring.Capitalist.capital,revenue:cap.revenue,loans:cap.loans,newLoans:cap.loans-s.records.personal.Capitalist.values.loans,imfChanged,positions:next.positions,records:next.records};
 }catch(error){result={issue:error.message};}
 cache.set(s,result);return result;
}
function policy(s,id,to){
 id=String(id);const from=s.positions[id],positions={...s.positions,[id]:to},records=R.applyPolicyChange(s.records,id,from,to,s.positions),next={...s,positions,records};
 const before=R.productionPreview(s.records),after=R.productionPreview(records),built=r=>Object.entries(r.companies).filter(([key,c])=>c.status==='built'&&root.PlayerCards.companyDefinition(r,key)?.class==='State').length;
 return {id,from,to,effect:R.policyEffect(id,to),wagesBefore:before.totals.Capitalist.wagesPaid,wagesAfter:after.totals.Capitalist.wagesPaid,workingWagesBefore:before.totals.Working.wagesReceived,workingWagesAfter:after.totals.Working.wagesReceived,middleWagesBefore:before.totals.Middle?.wagesPaid||0,middleWagesAfter:after.totals.Middle?.wagesPaid||0,taxBefore:R.taxMultiplier(s.positions),taxAfter:R.taxMultiplier(positions),publicBefore:built(s.records),publicAfter:built(records),loansBefore:s.records.personal.State.values.loans,treasuryBefore:s.records.personal.State.values.cash,treasuryAfter:records.personal.State.values.cash,loansAfter:records.personal.State.values.loans,next};
}
function score(s){
 const cap=s.records.personal.Capitalist.values,w=s.records.personal.Working.values,total=Number(cap.capital)+Number(cap.revenue),level=R.wealthLevel(total),nextThreshold=R.wealthThresholds.find(n=>n>total)??null;
 const industries=['Food','Luxury','Health','Education','Media'];
 const unions=industries.map(id=>({id,active:!!s.records.personal.Working.unions[id],workers:Object.entries(s.records.companies).filter(([key,c])=>c.status==='built'&&root.PlayerCards.companyDefinition(s.records,key)?.industry===id).reduce((n,[,c])=>n+c.slots.filter(slot=>slot.owner==='Working').length,0)}));
 return {wealth:cap.wealth,capital:cap.capital,revenue:cap.revenue,total,level,nextThreshold,shortfall:nextThreshold===null?0:nextThreshold-total,prosperity:w.prosperity,population:w.population,unions,final:s.phase==='finished'&&s.finalScoring?.Capitalist?s.finalScoring:R.gameEndPreview(s.records,s.positions)};
}
function market(s){
 const r=s.records,cap=r.personal.Capitalist.values,w=r.personal.Working.values,imports=R.importPrices(s.positions[6]);
 return goods.map(key=>({key,price:cap[key+'Price'],stock:cap[key],freeTrade:key==='food'?cap.freeTradeFood:key==='luxury'?cap.freeTradeLuxury:0,capacity:R.capitalistStorageLimit(cap,key),freeCapacity:R.capitalistStorageLimit(cap,key,'freeTrade'),owned:w[key],need:Math.max(0,w.population-w[key]),competitorPrice:imports[key]?imports[key].base+imports[key].tariff:({A:0,B:5,C:10})[s.positions[key==='health'?4:5]],competitorStock:imports[key]?null:r.common.values[key],competitor:imports[key]?'海外':'公共',...(root.MiddleClass?.hasMiddle(r)?{middlePrice:r.personal.Middle.values[key+'Price'],middleStock:r.personal.Middle.values[key]}:{})}));
}
root.SoloInfo={invalidate:s=>cache.delete(s),bag,participants,company,forecast,policy,score,market,goods};
})(globalThis);
