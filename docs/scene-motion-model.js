(function(root){
'use strict';
const owners=['Capitalist','Working','State'],goods=['food','luxury','health','education','influence'];
const titles={start:'労働者の手番',action:'労働者の行動',freeAction:'資源を使用',productionProduce:'生産と賃金',productionNeeds:'食料を購入',productionTaxes:'納税',productionImf:'IMF',scoringApply:'決算',preparationApply:'次のラウンド',gameEndApply:'最終得点',playerBuild:'企業を設立',playerPurchase:'商品を仕入れ',playerExport:'海外へ販売',playerSell:'企業を売却',playerLobby:'ロビー活動',capitalistFree:'フリーアクション',playerPolicy:'法案を提議',playerCardEffect:'カードを使用',electionDeclare:'投票駒を公開',electionResolve:'投票の結果'};
const value=(view,owner,key,storage='regular')=>{if(!view?.records)return 0;const r=view.records;if(owner==='Capitalist'&&storage==='freeTrade')key=key==='food'?'freeTradeFood':'freeTradeLuxury';return Number(owner==='State'&&['health','education','influence'].includes(key)?r.common.values[key]||0:r.personal[owner]?.values?.[key]||0);};
const wallet=(view,owner)=>owner==='Capitalist'?value(view,owner,'revenue')+value(view,owner,'capital'):value(view,owner,'cash');
function endpoint(owner,resource=null,extra={}){return {owner,...(resource?{resource}:{}),...extra};}
function pair(changes,kind,external){const left=changes.filter(x=>x.delta<0).map(x=>({...x,remaining:-x.delta})),right=changes.filter(x=>x.delta>0).map(x=>({...x,remaining:x.delta})),flows=[];for(const from of left){for(const to of right){const n=Math.min(from.remaining,to.remaining);if(n){if(from.point.owner!==to.point.owner||from.point.storage!==to.point.storage)flows.push({kind,from:from.point,to:to.point,quantity:n});from.remaining-=n;to.remaining-=n;}}if(from.remaining)flows.push({kind,from:from.point,to:endpoint(external,from.point.resource),quantity:from.remaining});}for(const to of right)if(to.remaining)flows.push({kind,from:endpoint(external,to.point.resource),to:to.point,quantity:to.remaining});return flows;}
function frame(transition){
 const {before:a,after:b,entry}=transition;if(!a?.records?.personal?.Working||!b?.records?.personal?.Working||entry.type==='setup')return null;
 const event=entry.event||{},p=event.plan||{},code=p.action,steps=[],actor=/^(production|scoring|preparation|gameEnd|election)/.test(entry.type)?'System':event.automatic?'Working':'Capitalist',title=entry.type==='action'?root.AutomaReport.titles[code]||titles.action:titles[entry.type]||'盤面を更新';
 if(entry.type==='electionDeclare'){const el=a.election;return {actor,title:'投票駒を公開',entry:entry.type,before:a,after:b,steps:[{kind:'election-reveal',proposal:el.queue[el.current],number:el.current+1,count:el.queue.length,cubes:{...b.election.cubes},sides:{...b.election.sides}}],newCompanies:[],removedCompanies:[]};}
 const add=step=>{if(!('quantity'in step)||step.quantity>0)steps.push(step);};
 if(entry.type==='start'&&b.card?.number)add({kind:'ai-card',number:String(b.card.number),owner:'Working'});
 if(event.cardUid&&!event.automatic&&root.PlayerCards.mainEvents.has(entry.type))add({kind:'hand-card',uid:event.cardUid,owner:'Capitalist'});
 const newCompanies=[],removedCompanies=[];
 for(const [id,c] of Object.entries(b.records.companies)){const old=a.records.companies[id];if(!old)continue;if(c.status==='built'&&old.status!=='built'){newCompanies.push(id);add({kind:'company-card',id,owner:root.PlayerCards.companyDefinition(b.records,id).class});}if(c.status!=='built'&&old.status==='built')removedCompanies.push(id);}
 const moneyChanges=[];
 for(const owner of owners){const loans=value(b,owner,'loans')-value(a,owner,'loans');if(loans)add({kind:'money',from:endpoint(loans>0?'Supply':owner),to:endpoint(loans>0?owner:'Supply'),quantity:Math.abs(loans)*50,label:loans>0?'借入':'返済'});moneyChanges.push({point:endpoint(owner),delta:wallet(b,owner)-wallet(a,owner)-loans*50});}
 if(entry.type==='electionResolve'){const result=b.voteReview?.result||b.election?.lastResult||b.lastElection;if(result)add({kind:'election-count',result,number:a.election.current+1,count:a.election.queue.length,autoPlans:a.election.autoPlans||{}});}
 const bgs=entry.type==='action'&&code==='BGS';
 if(bgs){
  if(p.bonusCash)add({kind:'money',from:endpoint('State'),to:endpoint('Working'),quantity:p.bonusCash,label:'給付'});
  if(p.publicProduction){
   for(const key of goods){const purchased=(p.purchases||[]).filter(x=>x.source==='State'&&(x.key||p.resource)===key).reduce((n,x)=>n+x.qty,0),made=value(b,'State',key)-value(a,'State',key)+purchased;if(made>0)add({kind:'goods',from:endpoint('Production',key),to:endpoint('State',key),quantity:made,label:'公共企業の生産'});}
   const wage=wallet(b,'Working')-wallet(a,'Working')-Number(p.bonusCash||0)+Number(p.workerCost??p.cost);if(wage>0)add({kind:'money',from:endpoint('State'),to:endpoint('Working'),quantity:wage,label:'賃金'});
  }
  for(const purchase of p.purchases||[]){const key=purchase.key||p.resource,cost=Number(purchase.workerCost??purchase.cost),tariff=Number(purchase.stateTariff||0),subsidy=Number(purchase.cost)-cost;add({kind:'exchange',resource:key,quantity:purchase.qty,from:endpoint(purchase.source,key),to:endpoint('Working',key),payments:[{from:endpoint('Working'),to:endpoint(purchase.source),quantity:Math.max(0,cost-tariff)},...(tariff?[{from:endpoint('Working'),to:endpoint('State'),quantity:tariff}]:[]),...(subsidy&&purchase.source!=='State'?[{from:endpoint('State'),to:endpoint(purchase.source),quantity:subsidy}]:[])],label:root.GameSymbols.names[key]+'を購入'});}
 }else{
  const external=entry.type==='playerPurchase'||entry.type==='playerExport'?'Foreign':'Supply';
  for(const flow of pair(moneyChanges,'money',external))add(flow);
  for(const key of goods){if(entry.type==='electionResolve'&&key==='influence')continue;const changes=[];for(const owner of owners){const storage=owner==='Capitalist'&&['food','luxury'].includes(key)?['regular','freeTrade']:['regular'];for(const area of storage){const delta=value(b,owner,key,area)-value(a,owner,key,area);if(delta)changes.push({point:endpoint(owner,key,{storage:area}),delta});}}
   if(entry.type==='freeAction'&&event.resource===key){const n=value(a,'Working',key)-value(b,'Working',key);add({kind:'use',from:endpoint('Working',key),to:endpoint('Working','prosperity'),quantity:n,resource:key,label:root.GameSymbols.names[key]+'を使用'});}
   else for(const flow of pair(changes,'goods',entry.type==='productionProduce'?'Production':external)){if(entry.type==='productionProduce'&&flow.from.owner==='Production'){let remaining=flow.quantity;for(const producer of root.WCARecords.productionPreview(a.records).items.filter(x=>x.class===flow.to.owner&&x.resource===key&&x.amount>0)){const quantity=Math.min(remaining,producer.amount);if(quantity){add({...flow,from:{...flow.from,id:producer.id},quantity});remaining-=quantity;}}if(remaining)add({...flow,quantity:remaining});}else add(flow);}
  }
 }
 // Match actual people, keeping origins and destinations distinct from printed slots.
 const departed=[],arrived=[];
 for(const [id,c] of Object.entries(b.records.companies)){const old=a.records.companies[id];if(!old)continue;for(let index=0;index<c.slots.length;index++){const x=old.slots[index],y=c.slots[index];if(!x||JSON.stringify(x)===JSON.stringify(y))continue;if(entry.type==='freeAction'&&x.owner===y.owner&&x.skill!==y.skill){add({kind:'skill',id,index,before:x,after:y});continue;}if(x.owner==='Working'&&(y.owner!==x.owner||y.skill!==x.skill))departed.push({id,index,slot:x});if(y.owner==='Working'&&(x.owner!==y.owner||x.skill!==y.skill))arrived.push({id,index,slot:y});else if(y.owner==='Working'&&x.owner===y.owner&&x.skill===y.skill&&x.committed!==y.committed)add({kind:'posture',id,index,before:x,after:y});}}
 if(entry.type==='freeAction'&&event.resource==='education'&&event.upgrade?.worker?.startsWith('u:'))add({kind:'skill',before:{owner:'Working',skill:event.upgrade.worker.split(':')[1],committed:false},after:{owner:'Working',skill:event.upgrade.toSkill,committed:false}});
 for(const target of arrived){const index=departed.findIndex(x=>x.slot.skill===target.slot.skill),source=index>=0?departed.splice(index,1)[0]:null;add({kind:'worker',from:source?endpoint('Working',null,{id:source.id,index:source.index}):endpoint('Working','pool',{skill:target.slot.skill}),to:endpoint('Working',null,{id:target.id,index:target.index}),quantity:1,slot:target.slot,label:root.PlayerCards.companyDefinition(b.records,target.id).name_jp+'へ配置'});}
 for(const source of departed)add({kind:'worker',from:endpoint('Working',null,{id:source.id,index:source.index}),to:endpoint('Working','pool',{skill:source.slot.skill}),quantity:1,slot:{...source.slot,committed:false}});
 for(const [id,c] of Object.entries(b.records.companies)){const old=a.records.companies[id];if(old&&!old.machinery&&c.machinery&&c.status==='built')add({kind:'machinery',id,owner:root.PlayerCards.companyDefinition(b.records,id).class});if(old&&old.wage!==c.wage&&c.status==='built')add({kind:'wage',id,from:old.wage,to:c.wage,label:root.PlayerCards.companyDefinition(b.records,id).name_jp+'の賃金'});if(old&&!old.strike&&c.strike)add({kind:'strike',id,quantity:1});}
 if(!a.records.common.tokens?.demonstration&&b.records.common.tokens?.demonstration)add({kind:'demonstration',quantity:1});
 for(const owner of ['Working','Capitalist']){const x=a.records.personal[owner]?.unions||{},y=b.records.personal[owner]?.unions||{};for(const [industry,active] of Object.entries(y))if(active&&!x[industry])add({kind:'union',owner,industry,quantity:1});const votes=value(b,owner,'vp')-value(a,owner,'vp'),prosperity=value(b,owner,'prosperity')-value(a,owner,'prosperity'),wealth=value(b,owner,'wealth')-value(a,owner,'wealth'),population=value(b,owner,'workerCount')-value(a,owner,'workerCount');if(votes||prosperity||wealth||population)add({kind:'benefit',owner,votes,prosperity,wealth,population});const voteKey=owner.toLowerCase()+'VotesOutside',bag=Number(a.records.common.values[voteKey])-Number(b.records.common.values[voteKey]);if(bag&&entry.type!=='electionResolve')add({kind:'votes',owner,quantity:Math.abs(bag),direction:bag>0?'in':'out'});}
 const proposals=entry.type==='action'&&code==='PB'?p.proposals||[]:entry.type==='playerPolicy'?[{id:event.id,from:a.positions[event.id],target:event.position,immediate:event.immediate}]:['playerCardEffect','playerCardContinue'].includes(entry.type)?(root.AutomaReport.report(entry)?.actions||[]).filter(x=>x.kind==='proposal').map(x=>({...x,target:x.to})):[];
 for(const proposal of proposals)add({kind:'proposal',owner:actor,...proposal});
 for(const [id,to] of Object.entries(b.positions||{}))if(a.positions[id]!==to)add({kind:'policy',id,from:a.positions[id],to});
 for(const id of removedCompanies)add({kind:'company-sell',id,quantity:1});
 if(entry.type==='electionResolve'){const ordered=[...steps.filter(x=>x.kind==='election-count'),...steps.filter(x=>x.kind==='policy'),...steps.filter(x=>!['election-count','policy','benefit'].includes(x.kind)),...steps.filter(x=>x.kind==='benefit')];steps.splice(0,steps.length,...ordered);}
 if(!steps.length)return null;
 return {actor,title,entry:entry.type,before:a,after:b,steps,newCompanies,removedCompanies};
}
function plan(transitions){return transitions.map(frame).filter(Boolean);}
root.SceneMotionModel={frame,plan,value,wallet,owners,goods};
})(globalThis);
