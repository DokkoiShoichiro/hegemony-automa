(function(root){
'use strict';
const M=root.AutomaReport,S=root.GameSymbols,esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const systemTitles={middleNeeds:'中産階級の食料購入',productionProduce:'生産・賃金',productionNeeds:'食料の購入',productionTaxes:'納税',productionImf:'IMF',scoringApply:'ラウンド得点',preparationApply:'ラウンド準備',gameEndApply:'最終得点',electionResolve:'投票結果'};
const playerTitles={middleBasic:'基本行動',middlePolicy:'法案提議',middleFree:'フリー',workingBasic:'基本行動',workingPolicy:'法案提議',workingLoan:'借入返済',workingSwap:'労働者の入れ替え',freeAction:'資源を使用',policyPriceAdjust:'政策変更後の価格',playerBuild:'設立',playerPurchase:'仕入れ',playerExport:'輸出',playerSell:'売却',playerLobby:'ロビー',playerPressure:'政治的圧力',playerPolicy:'法案提議',playerWage:'賃金',playerCardReveal:'カードを公開',playerCardContinue:'カード効果',playerCardEffect:'カード効果',capitalistFree:'フリー'};
const signed=n=>(n>0?'＋':'')+n,goods=(key,n)=>S.icon(key)+esc(n),money=n=>S.money(n),join=xs=>xs.filter(Boolean).join(' · ');
const actionPriority=Object.fromEntries(['vote-exchange','proposal','vote','build','sell','production','purchase','export','sale','workers','return-workers','machinery','votes','draw','reveal','remove-votes','capital','wage','price'].map((kind,i)=>[kind,i]));
let rows=[],dialog=null,opener=null,logState=null;
function name(s,id){return root.PlayerCards.companyDefinition(s.records,id)?.name_jp||'企業';}
function outcome(report,owner){if(!report)return [];return report.values.filter(x=>x.owner===owner&&['vp','prosperity','wealth','loans'].includes(x.key)).map(x=>x.key==='vp'?S.icon('vp',signed(x.after-x.before)):(x.key==='prosperity'?'繁栄 ':x.key==='wealth'?'富 ':'借入 ')+signed(x.after-x.before));}
function cost(report,owner){if(!report)return null;const keys=owner==='Capitalist'?['revenue','capital']:['cash'];return report.values.filter(x=>x.owner===owner&&keys.includes(x.key)).reduce((n,x)=>n+x.after-x.before,0)-report.values.filter(x=>x.owner===owner&&x.key==='loans').reduce((n,x)=>n+Math.max(0,x.after-x.before)*50,0);}
function aiSummary(s,view){
 if(view.report?.owner==='Middle'){const parts=view.rows.map(x=>x.kind==='text'?esc(x.text):x.kind==='policy'?esc(M.policies[Number(x.id)-1])+' '+esc(x.from||'')+'→'+esc(x.target):x.kind==='purchase'?esc(M.classes[x.source])+'から '+goods(x.resource,x.quantity):x.kind==='change'?x.key==='cash'?money(signed(x.after-x.before)):x.key.startsWith('consumed')?'購入済 '+goods(x.key[8].toLowerCase()+x.key.slice(9),signed(x.after-x.before)):goods(x.key,signed(x.after-x.before)):x.kind==='votes'?esc(M.classes[x.owner])+'の投票袋 '+signed(x.amount):'');for(const x of view.free){parts.push('使用 '+goods(x.resource,x.quantity));for(const v of x.result?.values.filter(v=>v.owner==='Middle'&&['vp','prosperity'].includes(v.key))||[])parts.push(v.key==='vp'?S.icon('vp',signed(v.after-v.before)):'繁栄 '+signed(v.after-v.before));}return join(parts);}
 if(view.report?.owner==='Capitalist'){const parts=view.rows.map(x=>x.kind==='policy'?esc(M.policies[Number(x.id)-1])+' '+esc(x.from)+'→'+esc(x.target):esc(x.text||''));for(const v of view.report.values.filter(x=>x.owner==='Capitalist')){if(['revenue','capital'].includes(v.key))parts.push((v.key==='revenue'?'収入 ':'資本 ')+money(signed(v.after-v.before)));else if(v.key==='influence')parts.push(goods('influence',signed(v.after-v.before)));else if(v.key==='vp')parts.push(S.icon('vp',signed(v.after-v.before)));}return join(parts);}
 const p=view.action.event?.plan||{},parts=[];
 if(view.code==='BGS'){for(const x of p.purchases||[])parts.push(esc(M.classes[x.source]||x.source)+'から '+goods(x.key||p.resource,x.qty));if(Number.isFinite(p.workerCost??p.cost))parts.push(money(-(p.workerCost??p.cost)));if(p.bonusCash)parts.push('給付 '+money(p.bonusCash));}
 else for(const x of view.rows){if(x.kind==='workers')parts.push(esc(name(s,x.id))+' '+x.quantity+'人');else if(x.kind==='strike')parts.push(esc(name(s,x.id)));else if(x.kind==='union')parts.push(esc(M.industries[x.industry])+'組合');else if(x.kind==='policy')parts.push(esc(M.policies[Number(x.id)-1])+' '+esc(x.from)+'→'+esc(x.target)+(x.resolved===true?' 可決':x.resolved===false?' 否決':x.immediate?' 即時投票':' 提議'));else if(x.kind==='change')parts.push(x.key==='cash'?money(signed(x.after-x.before)):x.key==='vp'?S.icon('vp',signed(x.after-x.before)):goods(x.key,signed(x.after-x.before)));else if(x.kind==='votes'&&x.amount!==null)parts.push('投票袋 '+signed(x.amount));else if(x.kind==='text'&&view.code==='SA')parts.push(esc(x.text));}
 const prosperity=view.free.reduce((n,x)=>n+Number(x.prosperity||0),0),vp=view.free.reduce((n,x)=>n+(x.result?.values||[]).filter(v=>v.owner==='Working'&&v.key==='vp').reduce((sum,v)=>sum+v.after-v.before,0),0);
 if(view.free.length)parts.push('使用 '+view.free.map(x=>goods(x.resource,x.quantity??'')).join(' '));if(prosperity)parts.push('繁栄 '+signed(prosperity));if(vp)parts.push(S.icon('vp',signed(vp)));
 return join(parts);
}
function actionText(s,x){
 const company=x.id&&s.records.companies[x.id]?name(s,x.id):'',policy=M.policies[Number(x.id)-1]||'政策'+x.id;
 if(x.kind==='vote-exchange'){const removed=Object.entries(x.drawn).filter(([owner,n])=>owner!==x.owner&&n).map(([owner,n])=>M.classes[owner]+n+'個').join('・');return '投票駒を置換 '+removed+' → '+M.classes[x.owner]+x.added+'個';}
 if(x.kind==='proposal')return policy+' '+(x.from?x.from+'→':'→')+x.to+'へ提議'+(x.immediate?'（即時投票）':'');
 if(x.kind==='vote')return policy+' '+x.from+'→'+x.to+'を即時投票';
 if(x.kind==='build')return company+'を設立';if(x.kind==='sell')return company+'を売却';
 if(x.kind==='wage')return company+'の賃金 '+x.from+'→'+x.to;
 if(x.kind==='machinery')return company+'を機械化';if(x.kind==='strike')return company+'でストライキ';
 if(x.kind==='workers')return company+'へ'+x.quantity+'人配置';if(x.kind==='return-workers')return company+'から'+x.quantity+'人戻す';
 if(x.kind==='production')return company+'で'+(S.names[x.resource]||x.resource)+x.quantity+'生産';
 if(x.kind==='purchase'||x.kind==='export')return (S.names[x.resource]||x.resource)+x.quantity+(x.kind==='purchase'?(x.resource==='influence'?'を購入':'を仕入れ'):'を輸出');
 if(x.kind==='votes')return (M.classes[x.owner]||x.owner)+'の投票袋'+(x.quantity>=0?'へ'+x.quantity+'個追加':'から'+(-x.quantity)+'個除去');
 if(x.kind==='sale')return (S.names[x.resource]||x.resource)+x.quantity+'を販売';if(x.kind==='capital')return '収入'+x.quantity+'を資本へ移動';if(x.kind==='price')return (S.names[x.resource]||x.resource)+'の販売価格 '+x.from+'→'+x.to;
 if(x.kind==='draw')return '投票袋から'+x.quantity+'個を公開';if(x.kind==='reveal')return '輸出カード'+x.quantity+'枚を公開';
 if(x.kind==='remove-votes')return x.quantity?'投票駒'+x.quantity+'個を除去':'公開した投票駒を袋へ戻す';return '';
}
function workingSummary(s,entry){const owner=M.report(entry)?.owner||((entry.type.startsWith('middle')||entry.event?.cardUid?.startsWith('mc_'))?'Middle':'Working'),r=M.report(entry),e=entry.event||{},p=e.plan||{},parts=[];let title=['workingBasic','middleBasic'].includes(entry.type)?({BC:'企業を設立',SC:'企業を売却',SHIFT:'追加シフト',SFM:'海外市場へ販売',AW:'労働者を配置',BGS:'商品・サービスを購入',STR:'ストライキ',DEM:'デモ',PRESSURE:'政治的圧力'})[p.action]||'基本行動':playerTitles[entry.type],cardName=r?.cardEffect?.name||root.PlayerCards.card(owner,e.cardUid)?.name||'';
 if(entry.type==='middleFree'&&p.action==='USE')title=(S.names[p.resource]||p.resource)+'を使用';
 if(entry.type==='freeAction')title=(S.names[e.resource]||e.resource)+'を使用';
 if(['workingBasic','middleBasic'].includes(entry.type)&&p.action==='BGS')for(const x of p.purchases||[])parts.push(esc(M.classes[x.source]||x.source)+'から '+goods(p.resource,x.qty));
 const concrete=(r?.actions||[]).map(x=>actionText(s,x)).filter(Boolean);if(concrete.length){if(entry.type==='playerCardEffect'||entry.type==='playerCardContinue')title=concrete.shift();parts.push(...concrete.map(esc));}
 if(['workingPolicy','middlePolicy'].includes(entry.type))parts.push(esc(actionText(s,{kind:'proposal',id:e.id,from:r?.actions?.find(x=>x.kind==='proposal')?.from,to:e.position||e.target,immediate:e.immediate})));
 for(const v of r?.values.filter(x=>x.owner===owner)||[]){const d=v.after-v.before;if(v.key==='cash')parts.push(money(signed(d)));else if(v.key.startsWith('consumed'))parts.push('購入済 '+goods(v.key.slice(8,9).toLowerCase()+v.key.slice(9),signed(d)));else if(['food','health','education','luxury','influence','vp'].includes(v.key))parts.push(goods(v.key,signed(d)));else if(['prosperity','loans','workerCount'].includes(v.key))parts.push(({prosperity:'繁栄 ',loans:'借入 ',workerCount:'労働者 '})[v.key]+signed(d));}
 if(['workingBasic','middleBasic'].includes(entry.type)&&p.action==='PRESSURE'){const v=r?.votes.find(x=>x.owner===owner);parts.push('投票袋 '+signed(v?v.after-v.before:0));}
 return {title:title||cardName||'カード効果',summary:join(parts),...(cardName?{cardName}: {})};}
function playerSummary(s,entry){if(['Working','Middle'].includes(M.report(entry)?.owner)||entry.type.startsWith('middle')||entry.event?.cardUid?.startsWith('mc_')||entry.event?.cardUid?.startsWith('wc_')||entry.type.startsWith('working')||entry.type==='freeAction')return workingSummary(s,entry);
 const e=entry.event||{},p=e.plan||{},r=M.report(entry),parts=[],cash=cost(r,'Capitalist');let title=playerTitles[entry.type],cardName='';const cardEvent=['playerCardEffect','playerCardContinue','playerCardReveal'].includes(entry.type);
 if(cardEvent){cardName=r?.cardEffect?.name||root.PlayerCards.card('Capitalist',e.cardUid)?.name||'';const actions=Array.isArray(r?.actions)?r.actions.slice().sort((a,b)=>(actionPriority[a.kind]??99)-(actionPriority[b.kind]??99)):[];const concrete=actions.map(x=>actionText(s,x)).filter(Boolean);if(!concrete.length&&String(root.PlayerCards.effects[String(e.cardUid||'').split('#')[0]]||'').startsWith('politics')&&p.id&&p.position)concrete.push(actionText(s,{kind:'proposal',id:p.id,to:p.position,immediate:p.immediate}));if(concrete.length){title=concrete[0];parts.push(...concrete.slice(1).map(esc));}else title=cash>0?'資金を獲得':cardName||title;}
 if(['playerBuild','playerSell','playerWage'].includes(entry.type))parts.push(esc(name(s,e.id)));
 if(entry.type==='policyPriceAdjust'){for(const x of e.changes||[])parts.push(goods(x.resource,'')+' '+money(x.price));if(!e.changes?.length)parts.push('据え置き');}
 if(entry.type==='playerWage')parts.push(esc(e.wage));
 if(entry.type==='playerPurchase'){const x=r?.purchase;if(x){if(x.food)parts.push(goods('food',x.food));if(x.luxury)parts.push(goods('luxury',x.luxury));parts.push(x.destination==='freeTrade'?'自由貿易区':x.destination==='mixed'?'倉庫を分割':'通常倉庫');parts.push('関税 '+money(x.tariff));for(const k of ['food','luxury'])if(x.lost?.[k])parts.push('超過 '+goods(k,x.lost[k]));}else parts.push(esc((entry.note||'').split('（')[0].replace(/^資本家が/,'')));}
 if(entry.type==='playerExport'){if(r?.export)for(const x of r.export.shipments)parts.push(goods(x.resource,x.quantity));else parts.push('海外市場へ販売');}
 if(entry.type==='playerPolicy'){const proposal=r?.actions?.find(x=>x.kind==='proposal');parts.push(esc(actionText(s,proposal||{kind:'proposal',id:e.id,to:e.position,immediate:e.immediate})));}
 if(entry.type==='playerLobby')parts.push(goods('influence',3));
 if(entry.type==='playerPressure')parts.push('投票袋 '+(r?.votes.find(x=>x.owner==='Capitalist')?signed(r.votes.find(x=>x.owner==='Capitalist').after-r.votes.find(x=>x.owner==='Capitalist').before):'へ追加'));
 if(entry.type==='capitalistFree'){
  title=({PRICE:'価格変更',WAGE:'賃金変更',BONUS:'ボーナス',STORAGE:'倉庫購入',LOAN:'借入返済'})[p.action]||title;
  if(p.action==='PRICE')for(const x of p.changes||[])parts.push(goods(x.resource,'')+' '+money(x.price));
  if(p.action==='WAGE')for(const x of p.changes||[{id:p.id,wage:p.wage}])parts.push(esc(name(s,x.id))+' '+esc(x.wage));
  if(p.action==='BONUS')parts.push(esc(name(s,p.id)));
  if(p.action==='STORAGE')parts.push(S.icon(p.resource));
 }
 if(r?.actions?.some(x=>x.kind==='vote-exchange')||cardName==='利益団体')for(const x of r?.votes||[])parts.push(esc(M.classes[x.owner])+' 袋内 '+x.before+'→'+x.after+'個');
 if(['playerCardEffect','playerCardContinue'].includes(entry.type)&&r)for(const x of r.values.filter(x=>x.owner==='Capitalist'&&['food','luxury','health','education','influence','freeTradeFood','freeTradeLuxury'].includes(x.key)))parts.push(goods(x.key==='freeTradeFood'?'food':x.key==='freeTradeLuxury'?'luxury':x.key,signed(x.after-x.before)));
 if(cash)parts.push(money(signed(cash)));parts.push(...outcome(r,'Capitalist'));
 return {title,summary:join(parts),...(cardName?{cardName}: {})};
}
const skills=root.WCA.IMMIGRATION_SKILL_NAMES;
function skillCounts(list,base={}){const counts={...base};for(const skill of list)counts[skill]=(counts[skill]||0)+1;return counts;}
function workerBadges(owner,counts,committed=false){return Object.entries(counts).filter(([skill,n])=>skills[skill]&&Number.isSafeInteger(n)&&n>0).map(([skill,n])=>`<span class="log-worker-badge">${root.CompanyCards?.meeple(owner,skill,committed)||root.WCARecords.workerIcon(owner,skill)}<span>${esc(skills[skill])}×${n}</span></span>`).join(' ');}
function initialRecord(s,entry){const p=entry.initialImmigration;if(p)return p;const setup=s.records?.setup;if(!setup)return null;const workingCards=setup.immigrationCards||[setup.immigrationCard].filter(Boolean),middleCards=setup.middleImmigrationCards||[],workingSkills=workingCards.length?workingCards.map(c=>c.Working):setup.immigrant?[setup.immigrant]:[];return workingSkills.length?{workingCards,middleCards,workingSkills,middleSkills:middleCards.map(c=>c.Middle)}:null;}
function initialSummary(p){return ['Working','Middle'].filter(owner=>(owner==='Working'?p.workingSkills:p.middleSkills)?.length).map(owner=>esc(M.classes[owner])+' '+workerBadges(owner,skillCounts(owner==='Working'?p.workingSkills:p.middleSkills))).join(' ／ ');}
function tradeDetails(trade){if(!trade)return '';return '<section class="log-trade-details"><h4>輸出カード</h4><div class="log-export-offers">'+(trade.exportCard?.offers||[]).map(o=>`<span>${goods(o.resource,o.quantity)} → ${money(o.revenue)}</span>`).join('')+'</div><h4>商取引カード</h4>'+(root.TableDeals?.publicCards(trade)||((trade.businessDeals||[]).map(d=>esc(d.name)+' '+goods('food',d.food)+' '+goods('luxury',d.luxury)+' '+money(d.cost)).join(' ／ ')||'なし'))+'</section>';}
function initialDetails(p,trade,expanded=false){return `<details class="game-log-preparation" ${expanded?'open':''}><summary>開始時に増えた労働者</summary><div class="game-log-preparation-body">${initialSummary(p)}${tradeDetails(trade)}</div></details>`;}
function workerFacts(s,reports){const out=[],pool=new Map(),workers=new Map();for(const r of reports.filter(Boolean)){
 for(const x of r.pool||[]){const delta=x.after-x.before,allocated=delta<0&&(r.workers||[]).some(w=>w.after.owner===x.owner&&w.before.owner!==x.owner&&w.after.skill===x.skill);if(!allocated&&delta){const key=[x.owner,x.skill,delta>0].join('|'),old=pool.get(key);pool.set(key,{...x,delta:(old?.delta||0)+delta});}}
 for(const w of r.workers||[])if(w.after.owner!=='empty'&&(w.before.owner!==w.after.owner||w.before.skill!==w.after.skill)){const key=[w.id,w.before.owner,w.before.skill,w.after.owner,w.after.skill,w.after.committed].join('|'),old=workers.get(key);workers.set(key,{...w,count:(old?.count||0)+1});}
 for(const u of r.unions||[])out.push(esc(M.industries[u.industry])+'組合 '+(u.active?'設立':'解散'));
 for(const w of r.wages||[])out.push(esc(name(s,w.id))+' 賃金 '+(w.before==='unknown'?esc(w.after)+'に設定':esc(w.before)+'→'+esc(w.after)));
 }const tail=out.splice(0);for(const x of pool.values())out.push(esc(M.classes[x.owner])+' 失業 '+workerBadges(x.owner,{[x.skill]:Math.abs(x.delta)})+' '+(x.delta>0?'追加':'減少'));
 for(const w of workers.values()){const from=w.before.owner==='empty'?'空き':(skills[w.before.skill]||w.before.skill);out.push(esc(name(s,w.id))+' '+esc(from)+'→'+workerBadges(w.after.owner,{[w.after.skill]:w.count},!!w.after.committed)+(w.after.committed?' 誓約':''));}
 return [...new Set([...out,...tail])].join(' · ');}

function normalizePreparation(p,round,middleActive=false){
 if(!p||!['A','B','C'].includes(p.policy||p.policies?.immigration))return null;
 const policy=p.policy||p.policies.immigration,count=({A:0,B:1,C:2})[policy],validSkills=list=>Array.isArray(list)&&list.length===count&&list.every(skill=>Object.hasOwn(skills,skill));
 const cards=list=>Array.isArray(list)&&list.length===count&&list.every(c=>c&&typeof c.id==='string'&&c.id.length<=64&&Object.hasOwn(skills,c.Working)&&Object.hasOwn(skills,c.Middle))?list.map(c=>({id:c.id,Working:c.Working,Middle:c.Middle})):null;
 const workingCards=cards(p.immigrationCards),workingSkills=validSkills(p.immigration)?[...p.immigration]:workingCards?.map(c=>c.Working);if(!workingSkills)return null;
 middleActive=typeof p.middleActive==='boolean'?p.middleActive:middleActive;const middleCards=cards(p.middleImmigrationCards||p.Middle?.immigrationCards);if(middleActive&&!middleCards)return null;
 const addedWorkers={};for(const owner of ['Working',...(middleActive?['Middle']:[])]){const stored=p.addedWorkers?.[owner];if(stored&&Object.entries(stored).every(([skill,n])=>Object.hasOwn(skills,skill)&&Number.isSafeInteger(n)&&n>=0))addedWorkers[owner]={...stored};}
 addedWorkers.Working??=skillCounts(workingSkills,{Gray:2});if(middleActive&&Object.hasOwn(skills,p.Middle?.skill))addedWorkers.Middle??=skillCounts(middleCards.map(c=>c.Middle),skillCounts([p.Middle.skill],{Gray:1}));
 const targetRound=p.round??round;if(!Number.isInteger(targetRound)||targetRound<2||targetRound>5)return null;
 return {round:targetRound,policy,count,workingCards,workingSkills,middleActive,middleCards,addedWorkers,trade:p.trade};
}
function preparationRecord(s,id,snapshots){
 const entry=s.log[id];if(entry.preparation)return normalizePreparation(entry.preparation,entry.preparation.round);
 // Recover only from a saved result with this exact history prefix, never a later round's draw.
 for(const source of [s,...snapshots])if(source.lastPreparation&&source.log?.findLastIndex(x=>x.type==='preparationApply')===id&&JSON.stringify(source.log.slice(0,id+1))===JSON.stringify(s.log.slice(0,id+1))){const p=normalizePreparation(source.lastPreparation,source.round,source.records?.participants.Middle!=='absent');if(p)return p;}
 return null;
}
function preparationSummary(p){if(!p)return '移民カード：記録なし';if(!p.count)return '移民なし（政策7A）';return '移民 '+p.count+'枚 · '+workerBadges('Working',skillCounts(p.workingSkills))+(p.middleActive?' ／ 中産階級 '+workerBadges('Middle',skillCounts(p.middleCards.map(c=>c.Middle))):'');}
function preparationDetails(p,expanded=false){
 if(!p)return '<p class="game-log-detail-note">この準備フェイズの移民カードの詳細は未記録です。</p>';
 const list=(owner,cards)=>`<section><h4>${esc(M.classes[owner])}</h4>${cards?`<ol class="log-immigration-cards">${cards.map((c,i)=>`<li data-immigration-card="${esc(c.id)}" data-immigration-owner="${owner}"><small>${i+1}枚目</small>${workerBadges(owner,{[c[owner]]:1})}</li>`).join('')}</ol>`:`<p>カードIDの記録なし · ${workerBadges(owner,skillCounts(p.workingSkills))}</p>`}</section>`;
 return `<details class="game-log-preparation" ${expanded?'open':''}><summary>移民カード ${p.count}枚 · 政策7${p.policy}</summary><div class="game-log-preparation-body">${p.count?list('Working',p.workingCards)+(p.middleActive?list('Middle',p.middleCards):''):'<p>政策7Aのため、移民カードのドローなし</p>'}<div class="log-preparation-added"><h4>追加労働者 <small>通常追加を含む</small></h4>${Object.entries(p.addedWorkers).map(([owner,counts])=>`<div data-immigration-added="${owner}"><span>${esc(M.classes[owner])}</span>${workerBadges(owner,counts)}</div>`).join('')}</div>${tradeDetails(p.trade)}</div></details>`;
}
function items(s,snapshots=[]){
 const ai=new Map(M.turns(s).map(t=>[t.actionIndex,t])),out=[];let round=1;
 for(let id=0;id<s.log.length;id++){
  const entry=s.log[id],r=M.report(entry);if(entry.type==='setup'){out.length=0;round=1;const initial=initialRecord(s,entry);if(initial)out.push({id,owner:'System',round:1,turn:1,title:'開始時の移民',summary:initialSummary(initial),initial,trade:entry.startingTrade});continue;}const turn=ai.get(id);
  if(turn){const view=M.describe(s,turn,snapshots);out.push({id,owner:view.report?.owner||'Working',round:view.round,turn:view.turn,title:view.title,summary:aiSummary(s,view),automaTurn:view.id});}
  else if(playerTitles[entry.type]&&!(entry.type==='freeAction'&&entry.event?.automatic))out.push({id,owner:r?.owner||((entry.type.startsWith('working')||entry.type==='freeAction')?'Working':'Capitalist'),round:r?.round||round,turn:r?.turn||entry.turn,...playerSummary(s,entry)});
  else if(systemTitles[entry.type]){
   if(entry.type==='productionImf'&&entry.note==='IMF介入なし')continue;
   let parts=[];
   if(entry.type==='electionResolve'&&r?.election?.proposal){const x=r.election;parts=[esc(M.policies[Number(x.proposal.id)-1])+'→'+esc(x.proposal.target),x.passed?'可決':'否決'];for(const owner of ['Capitalist','Working','Middle'].filter(id=>s.records.participants[id]!=='absent')){const benefits=outcome(r,owner);if(benefits.length)parts.push(esc(M.classes[owner])+' '+join(benefits));}}
   else if(entry.type==='productionProduce'||entry.type==='productionTaxes'){for(const owner of ['Capitalist','Working','Middle'].filter(id=>s.records.participants[id]!=='absent')){const cash=cost(r,owner);if(cash)parts.push(esc(M.classes[owner])+' '+money(signed(cash)));const benefits=outcome(r,owner);if(benefits.length)parts.push(esc(M.classes[owner])+' '+join(benefits));}}
   else for(const owner of ['Capitalist','Working','Middle'].filter(id=>s.records.participants[id]!=='absent')){const benefits=outcome(r,owner);if(benefits.length)parts.push(esc(M.classes[owner])+' '+join(benefits));}
   if(entry.type==='productionProduce'&&r){for(const x of r.values.filter(x=>['food','luxury','health','education','influence'].includes(x.key)&&x.after>x.before))parts.push(esc(M.classes[x.owner])+' '+goods(x.key,'＋'+(x.after-x.before)));for(const x of r.public||[])if(x.after!==x.before)parts.push('公共 '+goods(x.key,signed(x.after-x.before)));}
   if(entry.type==='productionNeeds'){const need=r?.needs||entry.event?.plan;if(need?.capitalist)parts.push('資本家から '+goods('food',need.capitalist));if(need?.middle)parts.push('中産階級から '+goods('food',need.middle));if(need?.state)parts.push('国家から '+goods('food',need.state));if(need?.foreign)parts.push('海外から '+goods('food',need.foreign));const cash=cost(r,'Working');if(cash)parts.push(money(signed(cash)));}
   if(!parts.length&&entry.type==='productionNeeds'){const paid=entry.note?.match(/支払(\d+)/)?.[1];parts.push('労働者'+(paid?' '+money(-Number(paid)):''));}
   if(entry.type==='middleNeeds'){const p=entry.event?.plan||{};if(p.Capitalist)parts.push('資本家から '+goods('food',p.Capitalist));if(p.Foreign)parts.push('海外から '+goods('food',p.Foreign));const n=cost(r,'Middle');if(n)parts.push(money(signed(n)));}
   const preparation=entry.type==='preparationApply'?preparationRecord(s,id,snapshots):undefined;if(entry.type==='preparationApply')parts.unshift(preparationSummary(preparation));
   out.push({id,owner:'System',round:preparation?.round||(entry.type==='preparationApply'?(r?.round||round)+1:r?.round||round),turn:entry.type==='preparationApply'?1:r?.turn||entry.turn,title:systemTitles[entry.type],summary:join(parts),...(entry.type==='preparationApply'?{preparation}: {})});
  }
  if(entry.type==='preparationApply')round++;
 }
 for(const row of out){if(row.initial||row.preparation)continue;const turn=ai.get(row.id),reports=turn?turn.entries.map(M.report):[M.report(s.log[row.id])],facts=workerFacts(s,reports);if(facts)row.summary=join([facts,row.summary]);}
 return out;
}
function rowHtml(x){return `<button type="button" class="game-log-entry" data-log-entry="${x.id}" data-log-owner="${x.owner}"><span class="game-log-actor">${x.owner==='System'?'共通':M.classes[x.owner]}</span><span class="game-log-message"><b>${esc(x.title)}</b>${x.summary?'<span class="game-log-outcome">'+x.summary+'</span>':''}${x.cardName?`<small class="game-log-card">${esc(x.cardName)}</small>`:''}</span></button>`;}
function close(){if(!dialog)return;dialog.close();dialog.remove();dialog=null;if(opener?.isConnected)opener.focus({preventScroll:true});opener=null;}
function changeDetails(entry){
 const r=M.report(entry);if(!r)return '';
 const labels={cash:'資金',revenue:'収入',capital:'資本',loans:'貸付金',prosperity:'繁栄',wealth:'富',workerCount:'労働者',population:'人口',foodPrice:'食料単価',luxuryPrice:'ぜいたく品単価',healthPrice:'医療単価',educationPrice:'教育単価',freeTradeFood:'自由貿易区 食料',freeTradeLuxury:'自由貿易区 ぜいたく品'};
 const lines=[];for(const v of r.values)lines.push(`<div><span>${esc(M.classes[v.owner]||v.owner)} · ${S.names[v.key]?S.icon(v.key):esc(labels[v.key]||v.key)}</span><b>${v.before} <i>→</i> ${v.after}</b></div>`);
 for(const v of r.votes)lines.push(`<div><span>${esc(M.classes[v.owner])} · 投票袋</span><b>${v.before} <i>→</i> ${v.after}個</b></div>`);
 for(const v of r.workers){const label=x=>x.owner==='empty'?'空き':(M.classes[x.owner]||x.owner)+' '+(root.WCA.IMMIGRATION_SKILL_NAMES[x.skill]||x.skill)+(x.committed?'（誓約）':'');lines.push(`<div><span>${esc(logState?name(logState,v.id):v.id)} · 枠${v.index+1}</span><b>${esc(label(v.before))} <i>→</i> ${esc(label(v.after))}</b></div>`);}
 for(const v of r.pool||[])lines.push(`<div><span>${esc(M.classes[v.owner])} · 失業 ${esc(skills[v.skill]||v.skill)}</span><b>${v.before} <i>→</i> ${v.after}人</b></div>`);
 for(const v of r.unions||[])lines.push(`<div><span>${esc(M.industries[v.industry])}組合</span><b>${v.active?'設立':'解散'}</b></div>`);
 for(const v of r.wages||[])lines.push(`<div><span>${esc(logState?name(logState,v.id):v.id)} · 賃金</span><b>${esc(v.before==='unknown'?'未設定':v.before)} <i>→</i> ${esc(v.after)}</b></div>`);
 for(const v of r.public||[])lines.push(`<div><span>公共 ${S.icon(v.key)}</span><b>${v.before} <i>→</i> ${v.after}</b></div>`);
 for(const v of r.policies||[])lines.push(`<div><span>${esc(M.policies[Number(v.id)-1])}</span><b>${esc(v.from)} <i>→</i> ${esc(v.to)}</b></div>`);
 return lines.length?'<details class="game-log-changes"><summary>数値の変化</summary><div>'+lines.join('')+'</div></details>':'';
}
function open(selected=null){
 root.ScenePlayback?.finish();close();opener=document.activeElement;dialog=document.createElement('dialog');dialog.id='gameLogDialog';dialog.setAttribute('aria-label','行動ログ');
 const rounds=[...new Set(rows.map(x=>x.round))].sort((a,b)=>b-a);dialog.innerHTML='<header><h2>行動ログ</h2><button type="button" aria-label="閉じる">×</button></header><nav class="game-log-filters" aria-label="ログの絞り込み"><select aria-label="ラウンド"><option value="">全ラウンド</option>'+rounds.map(n=>`<option value="${n}">ラウンド ${n}</option>`).join('')+'</select><select aria-label="実行者"><option value="">全員</option><option value="Capitalist">資本家</option><option value="Working">労働者</option>'+(root.MiddleClass.hasMiddle(logState.records)?'<option value="Middle">中産階級</option>':'')+'<option value="System">共通処理</option></select><input type="search" aria-label="ログを検索" placeholder="カード・企業・政策を検索"></nav><div class="game-log-history"></div>';document.body.append(dialog);dialog.querySelector('header button').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 const [round,owner]=dialog.querySelectorAll('select'),search=dialog.querySelector('input');
 function paint(){let last=null;const list=rows.slice().reverse().filter(x=>(!round.value||x.round===Number(round.value))&&(!owner.value||x.owner===owner.value)&&(!search.value||[x.title,x.cardName,x.summary.replace(/<[^>]*>/g,'')].join(' ').includes(search.value.trim())));dialog.querySelector('.game-log-history').innerHTML=list.map(x=>{const heading=x.round!==last?`<h3 class="game-log-round">ラウンド ${x.round}</h3>`:'';last=x.round;return heading+`<article data-log-history="${x.id}"><small>R${x.round} · ${x.initial?'開始時':Object.hasOwn(x,'preparation')?'準備':x.turn+'手番'}</small>${rowHtml(x)}${x.initial?initialDetails(x.initial,x.trade,x.id===selected):Object.hasOwn(x,'preparation')?preparationDetails(x.preparation,x.id===selected):changeDetails(logState.log[x.id])}</article>`;}).join('')||'<p class="game-log-empty">該当する記録はありません</p>';
 for(const button of dialog.querySelectorAll('[data-log-entry]'))button.onclick=()=>{const row=rows.find(x=>x.id===Number(button.dataset.logEntry));if(row?.automaTurn!==undefined){close();root.AutomaReportUi.open(row.automaTurn);}else{const detail=button.closest('[data-log-history]').querySelector('details');if(detail)detail.open=!detail.open;}};
 if(selected!==null){const article=dialog.querySelector(`[data-log-history="${selected}"]`);const detail=article?.querySelector('details');if(detail)detail.open=true;article?.scrollIntoView({block:'center'});}}
 round.onchange=owner.onchange=search.oninput=()=>{selected=null;paint();};paint();dialog.showModal();dialog.querySelector('header button').focus({preventScroll:true});if(selected!==null)dialog.querySelector(`[data-log-history="${selected}"]`)?.scrollIntoView({block:'center'});
}

function render(s,snapshots=[]){
 logState=s;close();document.getElementById('gameActionLog')?.remove();const stage=document.getElementById('soloStage');if(!stage||!root.WCA.isSolo(s))return;rows=items(s,snapshots);stage.style.setProperty('--log-count',String(Math.min(3,Math.max(1,rows.length))));
 const panel=document.createElement('section');panel.id='gameActionLog';panel.setAttribute('aria-label','直近の行動ログ');panel.innerHTML='<div id="gameLogRecent" class="game-log-recent" role="log" aria-live="polite">'+(rows.length?rows.slice(-3).reverse().map(rowHtml).join(''):'<span class="game-log-empty">ゲーム開始</span>')+'</div><button type="button" id="soloLogToggle" aria-controls="gameLogRecent" aria-expanded="true">ログ ▾</button><button type="button" class="game-log-open" aria-label="行動ログをすべて見る" title="行動ログ">↗</button>';stage.append(panel);panel.querySelector('#soloLogToggle').onclick=()=>root.TableStage.togglePanel('log');root.TableStage.syncPanels();panel.querySelector('.game-log-open').onclick=()=>open();
 for(const button of panel.querySelectorAll('[data-log-entry]'))button.onclick=()=>{root.ScenePlayback?.finish();const row=rows.find(x=>x.id===Number(button.dataset.logEntry));if(row.automaTurn!==undefined)root.AutomaReportUi.open(row.automaTurn);else open(row.id);};
 // The compact log replaces transient receipts, including on phones.
 document.getElementById('soloStageFeedback')?.replaceChildren();
}
root.GameLog={items,render,open,close,preparationDetails,changeDetails,workerFacts};
})(globalThis);
