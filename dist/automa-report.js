(function(root){
'use strict';
const classes={Working:'労働者',Capitalist:'資本家',Middle:'中産階級',State:'公共',Foreign:'海外'},industries={Food:'農業',Luxury:'ぜいたく品',Health:'医療',Education:'教育',Media:'メディア'},policies=['財政','労働市場','税制','医療','教育','貿易','移民'];
const titles={BC:'企業を設立',SC:'企業を売却',SFM:'海外市場へ販売',LOB:'ロビー活動',AW:'労働者を配置',BGS:'商品・サービスを購入',STR:'ストライキ',DEM:'デモ',PB:'法案を提議',PRESSURE:'政治的圧力',SA:'特殊行動'};
const playerEvents=new Set(['middleBasic','middlePolicy','middleFree','policyPriceAdjust','workingBasic','workingPolicy','workingLoan','workingSwap','playerBuild','playerPurchase','playerExport','playerSell','playerLobby','playerPressure','playerPolicy','playerWage','capitalistFree','playerCardReveal','playerCardEffect','playerCardContinue']);
const valueKeys=['consumedFood','consumedLuxury','consumedHealth','consumedEducation','cash','revenue','capital','food','luxury','health','education','influence','prosperity','wealth','population','workerCount','vp','loans','freeTradeFood','freeTradeLuxury','foodPrice','luxuryPrice','healthPrice','educationPrice'],semantic=new Set(['middleNeeds','middleAutomaFree','start','action','freeAction','end','electionResolve','productionProduce','productionNeeds','productionImf','productionTaxes','scoringApply','preparationApply','gameEndApply']);
function changedValues(before,after){const out=[];for(const owner of ['Working','Capitalist','State','Middle'])for(const key of valueKeys){const a=before.personal?.[owner]?.values?.[key],b=after.personal?.[owner]?.values?.[key];if(Number.isFinite(a)&&Number.isFinite(b)&&a!==b)out.push({owner,key,before:a,after:b});}return out;}
function workerChanges(before,after){const out=[];for(const [id,c] of Object.entries(after.companies||{})){const old=before.companies?.[id];if(!old)continue;for(let i=0;i<c.slots.length;i++){const a=old.slots[i],b=c.slots[i];if(a&&JSON.stringify(a)!==JSON.stringify(b))out.push({id,index:i,before:{...a},after:{...b}});}}return out;}
function playerActions(before,after,entry,report){
 const out=[],a=before.records,b=after.records,p=entry.event?.plan||{},cardEvent=['playerCardEffect','playerCardContinue','playerCardReveal'].includes(entry.type),last=after.lastPlayerCard;
 for(const [id,c] of Object.entries(b.companies)){const old=a.companies[id];if(!old)continue;
  if(old.status!=='built'&&c.status==='built')out.push({kind:'build',id});
  else if(old.status==='built'&&c.status!=='built')out.push({kind:'sell',id});
  else if(c.status==='built'){
   if(old.wage!==c.wage)out.push({kind:'wage',id,from:old.wage,to:c.wage});
   if(!old.machinery&&c.machinery)out.push({kind:'machinery',id});
   if(!old.strike&&c.strike)out.push({kind:'strike',id});
   const quantity=report.workers.filter(x=>x.id===id&&['Working','Middle'].includes(x.after.owner)&&(x.before.owner!==x.after.owner||x.before.skill!==x.after.skill)).length;if(quantity)out.push({kind:'workers',id,quantity});
   const returned=report.workers.filter(x=>x.id===id&&['Working','Middle'].includes(x.before.owner)&&(x.after.owner!==x.before.owner||x.after.skill!==x.before.skill)).length;if(returned)out.push({kind:'return-workers',id,quantity:returned});
  }
 }
 const signature=x=>x&&[x.id,x.from,x.target,x.proposer].join('|'),oldBills=Object.entries(before.proposals||{}).map(([id,x])=>({id,...x})),oldQueue=before.phase==='election'?before.election?.queue||[]:[],seen=new Set([...oldBills,...oldQueue].map(signature));
 for(const bill of [...Object.entries(after.proposals||{}).map(([id,x])=>({id,...x})),...(after.phase==='election'?after.election?.queue||[]:[])]){
  const key=signature(bill);if(!seen.has(key)){seen.add(key);out.push({kind:'proposal',id:String(bill.id),from:bill.from,to:bill.target,immediate:!!bill.immediate});}
  else if(cardEvent&&before.pendingPlayerCard?.step==='poll'&&String(before.pendingPlayerCard.proposal?.id)===String(bill.id)&&after.phase==='election'&&!out.some(x=>x.kind==='vote'&&x.id===String(bill.id)))out.push({kind:'vote',id:String(bill.id),from:bill.from,to:bill.target});
 }
 if(cardEvent){
  if(entry.type==='playerCardEffect'&&last?.production)out.push({kind:'production',id:last.production.companyId,resource:last.production.resource,quantity:last.production.amount});
  if(last?.tradeEffect?.type==='foreignPartner'&&entry.type==='playerCardEffect')for(const resource of ['food','luxury'])if(last.tradeEffect.deal[resource])out.push({kind:'purchase',resource,quantity:last.tradeEffect.deal[resource]});
  for(const index of p.transactions||[]){const offer=b.trade?.exportCard?.offers?.[index];if(offer)out.push({kind:'export',resource:offer.resource,quantity:offer.quantity});}
  const effect=root.PlayerCards.effects[last?.id];if(['branding','foodCrisis'].includes(effect)&&p.qty>0)out.push({kind:'export',resource:effect==='branding'?'luxury':'food',quantity:p.qty});
  if(entry.type==='playerCardReveal')out.push({kind:'reveal',quantity:after.pendingPlayerCard?.revealed?.length||0});
  if(entry.type==='playerCardEffect'&&last?.politics?.type==='politicsInterest'){const x=last.politics;out.push({kind:'vote-exchange',owner:last.owner||'Capitalist',drawn:{...x.drawn},added:x.added,refills:JSON.parse(JSON.stringify(x.refills||[])),totals:report.votes.map(v=>({...v}))});}
  if(entry.type==='playerCardEffect'&&last?.politics?.drawn)out.push({kind:'draw',quantity:Object.values(last.politics.drawn).reduce((n,x)=>n+x,0)});
  if(entry.type==='playerCardContinue'&&before.pendingPlayerCard?.step==='remove')out.push({kind:'remove-votes',quantity:Object.values(p.remove||{}).reduce((n,x)=>n+x,0)});
  if(!out.some(x=>['draw','remove-votes'].includes(x.kind)))for(const change of report.votes)out.push({kind:'votes',owner:change.owner,quantity:change.after-change.before});
  if(['campaign','industryVotes'].includes(effect)&&!out.some(x=>x.kind==='votes'&&x.owner==='Capitalist'))out.push({kind:'votes',owner:'Capitalist',quantity:0});
  if(effect==='influence'){const gained=report.values.find(x=>x.owner==='Capitalist'&&x.key==='influence');if(gained)out.push({kind:'purchase',resource:'influence',quantity:gained.after-gained.before});}
  if(['sellHealth','sellEducation','sellLuxury'].includes(effect)&&p.qty>0)out.push({kind:'sale',resource:{sellHealth:'health',sellEducation:'education',sellLuxury:'luxury'}[effect],quantity:p.qty});
  if(effect==='offshore'){const moved=report.values.find(x=>x.owner==='Capitalist'&&x.key==='capital');if(moved)out.push({kind:'capital',quantity:moved.after-moved.before});}
  for(const change of report.values.filter(x=>x.owner==='Capitalist'&&['foodPrice','luxuryPrice','healthPrice','educationPrice'].includes(x.key)))out.push({kind:'price',resource:change.key.replace('Price',''),from:change.before,to:change.after});
 }
 return out;
}
function capture(before,after){
 const entry=after.log.at(-1),player=playerEvents.has(entry?.type)||entry?.type==='freeAction'&&!entry.event?.automatic;if(!entry||!player&&(!entry.event?.automatic&&entry.type!=='electionResolve'||!semantic.has(entry.type))||!before.records||!after.records)return;
 const a=before.records,b=after.records,report={version:1,round:before.round,turn:before.turn,card:String(before.card?.number||after.card?.number||''),owner:before.automaClass||'Working',values:changedValues(a,b),workers:workerChanges(a,b),unions:[],votes:[],companies:[],public:[],pool:[],policies:[]};
 for(const owner of ['Working','Middle'])for(const [skill,y] of Object.entries(b.common.unemployed?.[owner]||{})){const x=a.common.unemployed?.[owner]?.[skill];if(Number.isFinite(x)&&Number.isFinite(y)&&x!==y)report.pool.push({owner,skill,before:x,after:y});}
 for(const [id,to] of Object.entries(after.positions||{})){const from=before.positions[id];if(from!==to)report.policies.push({id,from,to});}
 if(entry.type==='electionResolve')report.election=JSON.parse(JSON.stringify(after.lastElection||after.election?.results?.at(-1)||null));
 for(const [industry,active] of Object.entries(b.personal.Working?.unions||{}))if(Boolean(active)!==Boolean(a.personal.Working?.unions?.[industry]))report.unions.push({industry,active:!!active});
 for(const owner of ['Working','Capitalist','Middle']){const key=owner.toLowerCase()+'VotesOutside',x=a.common.values[key],y=b.common.values[key];if(Number.isFinite(x)&&Number.isFinite(y)&&x!==y)report.votes.push({owner,before:25-x,after:25-y});}
 for(const [id,c] of Object.entries(b.companies)){const old=a.companies[id];if(old&&(old.strike!==c.strike||old.status!==c.status))report.companies.push({id,strikeBefore:old.strike,strikeAfter:c.strike,statusBefore:old.status,statusAfter:c.status});}
 for(const key of ['health','education','influence']){const x=a.common.values[key],y=b.common.values[key];if(Number.isFinite(x)&&Number.isFinite(y)&&x!==y)report.public.push({key,before:x,after:y});}
 if(entry.type==='action'&&entry.event?.plan?.action==='PB'&&report.owner==='Middle')report.proposalFrom=before.positions[entry.event.plan.id];
 if(a.common.tokens?.demonstration!==b.common.tokens?.demonstration)report.demonstration=!!b.common.tokens?.demonstration;
 if(player){report.owner=root.WCA.humanClass(before);report.actions=playerActions(before,after,entry,report);if(['playerCardEffect','playerCardContinue','playerCardReveal'].includes(entry.type)){const id=String(entry.event.cardUid||'').split('#')[0]||before.pendingPlayerCard?.cardId||after.lastPlayerCard?.id,definition=root.PlayerCards.definition(report.owner,id);if(definition)report.cardEffect={id,name:definition.name};}if(entry.type==='playerPurchase')report.purchase=JSON.parse(JSON.stringify(after.lastPurchase));if(entry.type==='playerExport')report.export=JSON.parse(JSON.stringify(after.lastExport));}
 report.wages=Object.entries(b.companies).filter(([id,c])=>a.companies[id]&&a.companies[id].wage!==c.wage&&c.status==='built').map(([id,c])=>({id,before:a.companies[id].wage,after:c.wage}));
 if(entry.type==='productionNeeds')report.needs={...root.WCARecords.foodNeedPreview(a,before.positions[6]),capitalist:entry.event.plan?.capitalist||0,foreign:entry.event.plan?.foreign||0};
 entry.automaReport=report;
}
function report(entry){const r=entry?.automaReport;if(r?.actions!==undefined&&(!Array.isArray(r.actions)||!r.actions.every(x=>x&&typeof x.kind==='string')))return null;if(r?.version!==1||!Number.isInteger(r.round)||!Number.isInteger(r.turn)||!['values','workers','unions','votes','companies','public'].every(k=>Array.isArray(r[k])))return null;for(const list of [r.values,r.votes,r.public,r.pool||[]])if(!Array.isArray(list)||!list.every(x=>x&&Number.isFinite(x.before)&&Number.isFinite(x.after)))return null;if(!r.workers.every(x=>x&&typeof x.id==='string'&&Number.isInteger(x.index)&&x.before&&x.after&&typeof x.before.owner==='string'&&typeof x.after.owner==='string')||!r.unions.every(x=>x&&typeof x.industry==='string'&&typeof x.active==='boolean'))return null;return r;}
function turns(state){
 const out=[];let active=null,round=1;
 for(let index=0;index<state.log.length;index++){
  const entry=state.log[index],r=report(entry);
  if(entry.type==='setup'){out.length=0;active=null;round=1;}
  if(entry.event?.automatic&&entry.type==='start'){active={id:index,round:r?.round||round,turn:r?.turn||entry.turn,card:r?.card||entry.note?.match(/#(\d+)/)?.[1]||'',entries:[],action:null,complete:false};out.push(active);}
  if(entry.event?.automatic&&entry.type==='action'){
   if(!active){active={id:index,round:r?.round||round,turn:r?.turn||entry.turn,card:r?.card||'',entries:[],action:null,complete:false};out.push(active);}
   active.action=entry;active.actionIndex=index;if(r?.owner==='Capitalist')active.complete=true;
  }
  if(active&&(entry.event?.automatic||entry.type==='electionResolve')&&semantic.has(entry.type))active.entries.push(entry);
  if(entry.type==='end'&&entry.event?.automatic&&active){active.complete=true;active=null;}
  if(entry.type==='preparationApply'){round++;active=null;}
 }
 return out.filter(t=>t.action);
}
function legacyWorkers(state,turn,history){
 const plan=turn.action.event?.plan;if(plan?.action!=='AW')return {workers:[],unions:[],legacy:true};
 const minimum=Math.max(0,turn.id-1);
 const previous=history.filter(s=>s.records&&s.log.length>=minimum&&s.log.length<=turn.id&&s.log.every((entry,i)=>JSON.stringify(entry)===JSON.stringify(state.log[i]))).sort((a,b)=>b.log.length-a.log.length)[0];
 if(!previous)return {workers:[],unions:[],legacy:true};
 const after={...previous.records,companies:{...previous.records.companies,...plan.reassignment?.companies}};
 const workers=workerChanges(previous.records,after),unions=Object.entries(plan.reassignment?.unions||{}).filter(([id,v])=>v&&!previous.records.personal.Working.unions[id]).map(([industry])=>({industry,active:true}));
 return {workers,unions,legacy:false};
}
function describe(state,turn,history=[]){
 const entry=turn.action,p=entry.event?.plan||{},r=report(entry),legacy=r?null:legacyWorkers(state,turn,history),workers=r?.workers||legacy.workers,unions=r?.unions||legacy.unions,code=p.action||entry.note?.split(' ')[0],rows=[],targets=new Set();
 if(r?.owner==='Middle'){
  const name=id=>root.PlayerCards.companyDefinition(state.records,id)?.name_jp||id;
  if(code==='BC'&&p.id){rows.push({kind:'text',text:name(p.id)+'を設立'});targets.add(p.id);}
  if(code==='PB')rows.push({kind:'policy',id:p.id,from:r.proposalFrom||state.proposals[p.id]?.from,target:p.target,immediate:p.immediate,resolved:null});
  if(code==='BGS'){for(const x of p.purchases||[])rows.push({kind:'purchase',source:x.source,resource:p.resource,quantity:x.qty,cost:x.qty*Number(x.price||0)});}
  const grouped=new Map();for(const x of workers)if(['Working','Middle'].includes(x.after.owner)&&(x.before.owner!==x.after.owner||x.before.skill!==x.after.skill)){if(!grouped.has(x.id))grouped.set(x.id,[]);grouped.get(x.id).push(x);}
  for(const [id,slots]of grouped){rows.push({kind:'workers',id,slots,quantity:slots.length});targets.add(id);}
  for(const x of r.values.filter(x=>x.owner==='Middle'&&['cash','influence','vp','consumedFood','consumedHealth','consumedEducation','consumedLuxury'].includes(x.key)))rows.push({kind:'change',...x});
  for(const x of r.votes)rows.push({kind:'votes',owner:x.owner,amount:x.after-x.before});
  if(code==='SA')rows.unshift({kind:'text',text:root.MCAJudge.CARD_DATA[turn.card]?.special||entry.event.note||entry.note});
  if(code==='SFM')for(const x of r.values.filter(x=>x.owner==='Middle'&&['food','luxury','health','education'].includes(x.key)&&x.after<x.before))rows.unshift({kind:'text',text:root.GameSymbols.names[x.key]+(x.before-x.after)+'を輸出'});
  const free=turn.entries.filter(x=>x.type==='middleAutomaFree').map(x=>{const rr=report(x),used=rr?.values.find(v=>v.owner==='Middle'&&v.key.startsWith('consumed')&&v.after<v.before);return{resource:used?used.key[8].toLowerCase()+used.key.slice(9):'',quantity:used?used.before-used.after:0,prosperity:rr?.values.filter(v=>v.owner==='Middle'&&v.key==='prosperity').reduce((n,v)=>n+v.after-v.before,0)||0,result:rr};});
  return {...turn,code,title:titles[code]||'中産階級の行動',rows,free,targets:[...targets],report:r,legacy:false};
 }
 if(r?.owner==='Capitalist'){
  const name=id=>root.PlayerCards.companyDefinition(state.records,id)?.name_jp||id,deal=p.businessDeal||(p.specialType==='businessDeal'?p.deal:null);if(deal)rows.push({kind:'text',text:'商取引 '+deal.name+'：食料'+deal.food+'・ぜいたく品'+deal.luxury+'を'+deal.cost+'Vで購入（自由貿易区）'});
  if(code==='BC')for(const b of p.builds||[p]){rows.push({kind:'text',text:name(b.companyId)+'を設立'});if(b.companyId)targets.add(b.companyId);}
  else if(code==='SC'){rows.push({kind:'text',text:name(p.companyId)+'を売却'});targets.add(p.companyId);}
  else if(code==='SFM')for(const sale of [...(p.bonusSales||[]),...(p.transactions||[])])rows.push({kind:'text',text:(root.GameSymbols.names[sale.resource]||sale.resource)+sale.quantity+'を輸出'});
  else if(code==='PB')for(const b of p.proposals||[])rows.push({kind:'policy',...b,resolved:null});
  else if(code==='SA')rows.push({kind:'text',text:root.CCAJudge.CARD_DATA[turn.card]?.special||entry.note});
  const title=({BC:'企業を設立',SC:'企業を売却',SFM:'海外市場へ販売',LOB:'ロビー活動',PB:'法案を提議',SA:'特殊行動',PRESSURE:'政治的圧力'})[code]||'資本家の行動';
  return {...turn,code,title,rows,free:[],targets:[...targets],report:r,legacy:false};
 }
 if(code==='AW'){
  const grouped=new Map();for(const change of workers){if(change.after.owner!=='Working'||change.before.owner==='Working'&&change.before.skill===change.after.skill)continue;if(!grouped.has(change.id))grouped.set(change.id,[]);grouped.get(change.id).push(change);}
  for(const [id,slots] of grouped){rows.push({kind:'workers',id,slots,quantity:slots.length});targets.add(id);}
  for(const union of unions.filter(x=>x.active))rows.push({kind:'union',industry:union.industry});
  if(r)for(const change of r.values.filter(x=>x.owner==='Working'&&x.key==='cash'))rows.push({kind:'change',...change});
  if(!rows.length)rows.push({kind:'text',text:r?'労働者の配置と誓約を更新':entry.event.note||'労働者を配置'});
 }else if(code==='BGS'){
  if(p.publicProduction)rows.push({kind:'text',text:(industries[p.publicProductionIndustry]||'対象')+'の公共企業が先に生産'});
  for(const purchase of p.purchases||[])rows.push({kind:'purchase',source:purchase.source,resource:purchase.key||p.resource,quantity:purchase.qty,cost:purchase.cost});
  rows.push({kind:'payment',amount:p.workerCost??p.cost,bonus:p.bonusCash||0,subsidy:p.stateSubsidy||0});
 }else if(code==='STR'){for(const id of p.companyIds||[]){rows.push({kind:'strike',id});targets.add(id);}}
 else if(code==='PB'){for(const proposal of p.proposals||[]){const resolution=state.log.slice(turn.actionIndex+1).map(report).find(x=>x?.round===turn.round&&x.election?.proposal?.proposer==='Working'&&String(x.election.proposal.id)===String(proposal.id)&&x.election.proposal.from===proposal.from&&x.election.proposal.target===proposal.target)?.election;rows.push({kind:'policy',...proposal,resolved:resolution?!!resolution.passed:null,completed:turn.complete});}}
 else if(code==='DEM')rows.push({kind:'text',text:'デモトークンを配置'});
 else if(code==='PRESSURE'){const vote=r?.votes.find(x=>x.owner==='Working');rows.push({kind:'votes',owner:'Working',amount:r?(vote?Math.max(0,vote.after-vote.before):0):null});}
 else if(code==='SA'){
  const effects={payCapitalistForVp:'資本家へ支払い、勝利点を獲得',largestEmployerPays:(classes[p.payer]||'最多雇用主')+'から資金を受領',buyInfluenceOrVotes:'影響力を購入し、不足分を投票駒に交換',removeWorkersForCash:'失業者を除いて資金を獲得',addWorkingVotes:'投票駒を袋へ追加',replaceOtherVotes:'他階級の投票駒と交換',removeDrawnVotes:'引いた投票駒から他階級の駒を除去'};
  rows.push({kind:'text',text:effects[p.effect]||entry.event.note||entry.note});if(r){for(const change of r.values.filter(x=>x.owner==='Working'&&['cash','influence','vp','workerCount'].includes(x.key)))rows.push({kind:'change',...change});for(const vote of r.votes)rows.push({kind:'votes',owner:vote.owner,amount:vote.after-vote.before});}
 }
 const free=turn.entries.filter(x=>x.type==='freeAction').map(x=>{const result=report(x),goods=result?.values.find(d=>d.owner==='Working'&&d.key===x.event.resource),prosperity=result?.values.find(d=>d.owner==='Working'&&d.key==='prosperity');return {resource:x.event.resource,quantity:goods?goods.before-goods.after:null,prosperity:prosperity?prosperity.after-prosperity.before:null,upgrade:x.event.upgrade,result};});
 const title=code==='BGS'?({health:'医療を購入',education:'教育を購入',luxury:'ぜいたく品を購入'}[p.resource]||titles.BGS):titles[code]||'オートマの行動';
 return {...turn,code,title,rows,free,targets:[...targets],report:r,legacy:!r&&code==='AW'&&!!legacy.legacy};
}
function systemEvents(state,turn){if(!turn?.complete)return [];const end=turn.entries.findLast(x=>x.type==='end'),from=end?state.log.indexOf(end)+1:turn.id,next=turns(state).find(t=>t.id>turn.id);return state.log.slice(from,next?.id??state.log.length).filter(x=>x.event?.automatic&&(/^(production|scoring|preparation|gameEnd)/.test(x.type)||x.type==='electionResolve'||x.type==='middleNeeds'));}
root.AutomaReport={capture,report,turns,describe,systemEvents,classes,industries,policies,titles};
})(globalThis);
