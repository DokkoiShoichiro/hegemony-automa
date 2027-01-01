(function(root){
'use strict';
const M=root.AutomaReport,S=root.GameSymbols,esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const systemTitles={productionProduce:'生産・賃金',productionNeeds:'食料の購入',productionTaxes:'納税',productionImf:'IMF',scoringApply:'ラウンド得点',preparationApply:'ラウンド準備',gameEndApply:'最終得点',electionResolve:'投票結果'};
const playerTitles={playerBuild:'設立',playerPurchase:'仕入れ',playerExport:'輸出',playerSell:'売却',playerLobby:'ロビー',playerPressure:'政治的圧力',playerPolicy:'法案提議',playerWage:'賃金',playerCardReveal:'カードを公開',playerCardContinue:'カード効果',playerCardEffect:'カード効果',capitalistFree:'フリー'};
const signed=n=>(n>0?'＋':'')+n,goods=(key,n)=>S.icon(key)+esc(n),money=n=>S.money(n),join=xs=>xs.filter(Boolean).join(' · ');
const actionPriority=Object.fromEntries(['proposal','vote','build','sell','production','purchase','export','sale','workers','return-workers','machinery','votes','draw','reveal','remove-votes','capital','wage','price'].map((kind,i)=>[kind,i]));
let rows=[],dialog=null,opener=null;
function name(s,id){return root.PlayerCards.companyDefinition(s.records,id)?.name_jp||'企業';}
function outcome(report,owner){if(!report)return [];return report.values.filter(x=>x.owner===owner&&['vp','prosperity','wealth','loans'].includes(x.key)).map(x=>x.key==='vp'?S.icon('vp',signed(x.after-x.before)):(x.key==='prosperity'?'繁栄 ':x.key==='wealth'?'富 ':'借入 ')+signed(x.after-x.before));}
function cost(report,owner){if(!report)return null;const keys=owner==='Capitalist'?['revenue','capital']:['cash'];return report.values.filter(x=>x.owner===owner&&keys.includes(x.key)).reduce((n,x)=>n+x.after-x.before,0)-report.values.filter(x=>x.owner===owner&&x.key==='loans').reduce((n,x)=>n+Math.max(0,x.after-x.before)*50,0);}
function aiSummary(s,view){
 const p=view.action.event?.plan||{},parts=[];
 if(view.code==='BGS'){for(const x of p.purchases||[])parts.push(esc(M.classes[x.source]||x.source)+'から '+goods(x.key||p.resource,x.qty));if(Number.isFinite(p.workerCost??p.cost))parts.push(money(-(p.workerCost??p.cost)));if(p.bonusCash)parts.push('給付 '+money(p.bonusCash));}
 else for(const x of view.rows){if(x.kind==='workers')parts.push(esc(name(s,x.id))+' '+x.quantity+'人');else if(x.kind==='strike')parts.push(esc(name(s,x.id)));else if(x.kind==='union')parts.push(esc(M.industries[x.industry])+'組合');else if(x.kind==='policy')parts.push(esc(M.policies[Number(x.id)-1])+' '+esc(x.from)+'→'+esc(x.target)+(x.resolved===true?' 可決':x.resolved===false?' 否決':x.immediate?' 即時投票':' 提議'));else if(x.kind==='change')parts.push(x.key==='cash'?money(signed(x.after-x.before)):x.key==='vp'?S.icon('vp',signed(x.after-x.before)):goods(x.key,signed(x.after-x.before)));else if(x.kind==='votes'&&x.amount!==null)parts.push('投票袋 '+signed(x.amount));else if(x.kind==='text'&&view.code==='SA')parts.push(esc(x.text));}
 const prosperity=view.free.reduce((n,x)=>n+Number(x.prosperity||0),0),vp=view.free.reduce((n,x)=>n+(x.result?.values||[]).filter(v=>v.owner==='Working'&&v.key==='vp').reduce((sum,v)=>sum+v.after-v.before,0),0);
 if(view.free.length)parts.push('使用 '+view.free.map(x=>goods(x.resource,x.quantity??'')).join(' '));if(prosperity)parts.push('繁栄 '+signed(prosperity));if(vp)parts.push(S.icon('vp',signed(vp)));
 return join(parts);
}
function actionText(s,x){
 const company=x.id&&s.records.companies[x.id]?name(s,x.id):'',policy=M.policies[Number(x.id)-1]||'政策'+x.id;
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
function playerSummary(s,entry){
 const e=entry.event||{},p=e.plan||{},r=M.report(entry),parts=[],cash=cost(r,'Capitalist');let title=playerTitles[entry.type],cardName='';const cardEvent=['playerCardEffect','playerCardContinue','playerCardReveal'].includes(entry.type);
 if(cardEvent){cardName=r?.cardEffect?.name||root.PlayerCards.card('Capitalist',e.cardUid)?.name||'';const actions=Array.isArray(r?.actions)?r.actions.slice().sort((a,b)=>(actionPriority[a.kind]??99)-(actionPriority[b.kind]??99)):[];const concrete=actions.map(x=>actionText(s,x)).filter(Boolean);if(!concrete.length&&String(root.PlayerCards.effects[String(e.cardUid||'').split('#')[0]]||'').startsWith('politics')&&p.id&&p.position)concrete.push(actionText(s,{kind:'proposal',id:p.id,to:p.position,immediate:p.immediate}));if(concrete.length){title=concrete[0];parts.push(...concrete.slice(1).map(esc));}else title=cash>0?'資金を獲得':cardName||title;}
 if(['playerBuild','playerSell','playerWage'].includes(entry.type))parts.push(esc(name(s,e.id)));
 if(entry.type==='playerWage')parts.push(esc(e.wage));
 if(entry.type==='playerPurchase'){const x=r?.purchase;if(x){if(x.food)parts.push(goods('food',x.food));if(x.luxury)parts.push(goods('luxury',x.luxury));}else parts.push(esc((entry.note||'').split('（')[0].replace(/^資本家が/,'')));}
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
 if(['playerCardEffect','playerCardContinue'].includes(entry.type)&&r)for(const x of r.values.filter(x=>x.owner==='Capitalist'&&['food','luxury','health','education','influence','freeTradeFood','freeTradeLuxury'].includes(x.key)))parts.push(goods(x.key==='freeTradeFood'?'food':x.key==='freeTradeLuxury'?'luxury':x.key,signed(x.after-x.before)));
 if(cash)parts.push(money(signed(cash)));parts.push(...outcome(r,'Capitalist'));
 return {title,summary:join(parts),...(cardName?{cardName}: {})};
}
function items(s,snapshots=[]){
 const ai=new Map(M.turns(s).map(t=>[t.actionIndex,t])),out=[];let round=1;
 for(let id=0;id<s.log.length;id++){
  const entry=s.log[id],r=M.report(entry);if(entry.type==='setup'){out.length=0;round=1;continue;}const turn=ai.get(id);
  if(turn){const view=M.describe(s,turn,snapshots);out.push({id,owner:'Working',round:view.round,turn:view.turn,title:view.title,summary:aiSummary(s,view),automaTurn:view.id});}
  else if(playerTitles[entry.type])out.push({id,owner:'Capitalist',round:r?.round||round,turn:r?.turn||entry.turn,...playerSummary(s,entry)});
  else if(systemTitles[entry.type]){
   if(entry.type==='productionImf'&&entry.note==='IMF介入なし')continue;
   let parts=[];
   if(entry.type==='electionResolve'&&r?.election?.proposal){const x=r.election;parts=[esc(M.policies[Number(x.proposal.id)-1])+'→'+esc(x.proposal.target),x.passed?'可決':'否決'];}
   else if(entry.type==='productionProduce'||entry.type==='productionTaxes'){for(const owner of ['Capitalist','Working']){const cash=cost(r,owner);if(cash)parts.push(esc(M.classes[owner])+' '+money(signed(cash)));}}
   else for(const owner of ['Capitalist','Working']){const benefits=outcome(r,owner);if(benefits.length)parts.push(esc(M.classes[owner])+' '+join(benefits));}
   if(!parts.length&&entry.type==='productionNeeds'){const paid=entry.note?.match(/支払(\d+)/)?.[1];parts.push('労働者'+(paid?' '+money(-Number(paid)):''));}
   out.push({id,owner:'System',round:r?.round||round,turn:r?.turn||entry.turn,title:systemTitles[entry.type],summary:join(parts)});
  }
  if(entry.type==='preparationApply')round++;
 }
 return out;
}
function rowHtml(x){return `<button type="button" class="game-log-entry" data-log-entry="${x.id}" data-log-owner="${x.owner}"><span class="game-log-actor">${x.owner==='System'?'共通':M.classes[x.owner]}</span><span class="game-log-message"><b>${esc(x.title)}</b>${x.summary?'　'+x.summary:''}${x.cardName?`<small class="game-log-card">${esc(x.cardName)}</small>`:''}</span></button>`;}
function close(){if(!dialog)return;dialog.close();dialog.remove();dialog=null;if(opener?.isConnected)opener.focus({preventScroll:true});opener=null;}
function open(selected=null){
 root.ScenePlayback?.finish();close();opener=document.activeElement;dialog=document.createElement('dialog');dialog.id='gameLogDialog';dialog.setAttribute('aria-label','行動ログ');dialog.innerHTML='<header><h2>行動ログ</h2><button type="button" aria-label="閉じる">×</button></header><div class="game-log-history">'+rows.slice().reverse().map(x=>`<article data-log-history="${x.id}"><small>R${x.round} · ${x.turn}手番</small>${rowHtml(x)}</article>`).join('')+'</div>';document.body.append(dialog);dialog.querySelector('header button').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 for(const button of dialog.querySelectorAll('[data-log-entry]'))button.onclick=()=>{const row=rows.find(x=>x.id===Number(button.dataset.logEntry));if(row?.automaTurn!==undefined){close();root.AutomaReportUi.open(row.automaTurn);}};
 dialog.showModal();dialog.querySelector('header button').focus({preventScroll:true});if(selected!==null)dialog.querySelector(`[data-log-history="${selected}"]`)?.scrollIntoView({block:'center'});
}
function render(s,snapshots=[]){
 close();document.getElementById('gameActionLog')?.remove();const stage=document.getElementById('soloStage');if(!stage||!root.WCA.isSolo(s))return;rows=items(s,snapshots);stage.style.setProperty('--log-count',String(Math.min(3,Math.max(1,rows.length))));
 const panel=document.createElement('section');panel.id='gameActionLog';panel.setAttribute('aria-label','直近の行動ログ');panel.innerHTML='<div id="gameLogRecent" class="game-log-recent" role="log" aria-live="polite">'+(rows.length?rows.slice(-3).reverse().map(rowHtml).join(''):'<span class="game-log-empty">ゲーム開始</span>')+'</div><button type="button" id="soloLogToggle" aria-controls="gameLogRecent" aria-expanded="true">ログ ▾</button><button type="button" class="game-log-open" aria-label="行動ログをすべて見る" title="行動ログ">↗</button>';stage.append(panel);panel.querySelector('#soloLogToggle').onclick=()=>root.TableStage.togglePanel('log');root.TableStage.syncPanels();panel.querySelector('.game-log-open').onclick=()=>open();
 for(const button of panel.querySelectorAll('[data-log-entry]'))button.onclick=()=>{root.ScenePlayback?.finish();const row=rows.find(x=>x.id===Number(button.dataset.logEntry));if(row.automaTurn!==undefined)root.AutomaReportUi.open(row.automaTurn);else open(row.id);};
 // The compact log replaces transient receipts, including on phones.
 document.getElementById('soloStageFeedback')?.replaceChildren();
}
root.GameLog={items,render,open,close};
})(globalThis);
