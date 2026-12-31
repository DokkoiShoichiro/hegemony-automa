(function(root){
'use strict';
const E=root.WCA,$=id=>root.document.getElementById(id),keys=['food','luxury','health','education'],names={food:'食料',luxury:'ぜいたく品',health:'医療',education:'教育'},esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let draft=null;
const freeKey=k=>k==='food'?'freeTradeFood':k==='luxury'?'freeTradeLuxury':null;
function preview(s,uid,indices){const event={type:'playerExport',cardUid:uid,transactions:[...indices].sort((a,b)=>a-b)},state=E.reduce(s,event);return {event,state,receipt:state.lastExport};}
function cubes(key,n,ghost=false){return Array.from({length:Math.min(12,n)},()=>`<i class="table-goods-cube ${ghost?'ghost':''}" data-goods="${key}" aria-hidden="true">${root.GameSymbols.icon(key)}</i>`).join('');}
function warehouse(v,interactive=false,source=null){
 const pile=(key,storage)=>{const count=v[storage==='freeTrade'?freeKey(key):key],inside=`${storage==='regular'&&v[key+'Storage']?`<i class="table-storage-tile" aria-label="追加倉庫" title="容量${root.WCARecords.capitalistStorageLimit(v,key)}">＋</i>`:''}<span class="table-stock-name">${root.GameSymbols.icon(key)} <b>${count}</b><small> / ${root.WCARecords.capitalistStorageLimit(v,key,storage)}</small>${storage==='regular'?`<small class="intel-stock-price">${root.GameSymbols.money(v[key+'Price'])}</small>`:''}</span><span class="table-stock-pieces">${cubes(key,count)}</span>`;return interactive?`<button type="button" data-table-export-stock="${key}" data-export-storage="${storage}" aria-label="${storage==='freeTrade'?'自由貿易区':'通常倉庫'} ${names[key]} ${count}個" aria-pressed="${source===key}" ${count?'':'disabled'} draggable="${count>0}">${inside}</button>`:`<div data-table-stock="${key}" data-export-storage="${storage}" aria-label="${names[key]} ${count}個">${inside}</div>`;};
 return `<div class="table-stock-area"><span>通常倉庫</span><div>${keys.map(k=>pile(k,'regular')).join('')}</div></div><div class="table-stock-area table-free-trade"><span>自由貿易区</span><div>${['food','luxury'].map(k=>pile(k,'freeTrade')).join('')}</div></div>`;
}
function reset(){draft=null;root.document?.body.classList.remove('tabletop-exporting');}
function render(s,table){
 const box=root.document.createElement('section');box.id='tableWarehouse';box.className='table-warehouse';box.setAttribute('aria-label','資本家の商品倉庫');box.innerHTML=warehouse(s.records.personal.Capitalist.values);table.querySelector('.table-enterprises').after(box);
 const action=[...s.log].reverse().find(l=>root.PlayerCards.mainEvents.has(l.type)),r=s.lastExport;
 if(s.phase==='player'&&action?.type==='playerExport'&&r?.round===s.round&&r.turn===s.turn&&r.cardUid===(action.event.cardUid||null)){
  const receipt=root.document.createElement('div');receipt.id='tableExportReceipt';receipt.className='table-export-receipt';receipt.setAttribute('role','status');receipt.innerHTML=`<strong>売上 ＋${r.revenue}${root.GameSymbols.icon('vardis')}</strong><span>${r.shipments.map(o=>`${root.GameSymbols.icon(o.resource)} ×${o.quantity}`).join('　')}</span>`;box.prepend(receipt);
 }
}
function begin(s,uid,commit,refresh){
 root.Tabletop.close();const table=$('soloTabletop'),zone=$('tablePlayZone'),offers=s.records.trade.exportCard.offers,card=root.PlayerCards.card('Capitalist',uid),stock=$('tableWarehouse');
 const current={cancel:refresh,indices:[],source:null,event:null,submitted:false};draft=current;root.document.body.classList.add('tabletop-exporting');
 root.document.querySelectorAll('#playerHand input,[data-table-market],[data-table-deal],#tableFree,#soloOpenBoard').forEach(el=>el.disabled=true);
 zone.innerHTML=`<div class="table-export-board"><header class="table-export-heading"><div class="table-build-card playing-card">${root.Tabletop.cardFace(card,uid)}</div><div><h3>海外市場</h3><span>${esc(s.records.trade.exportCard.name)}</span></div></header><section class="table-export-card" aria-label="輸出カード"><div id="tableExportOffers"></div></section><p id="tableExportStatus" role="status"></p><div id="tableExportWarehouse"></div><div class="table-build-actions"><button type="button" id="tableExportCancel" class="quiet">戻す</button><button type="button" id="tableExportCommit" disabled>販売</button></div></div>`;$('tableExportWarehouse').append(stock);
 function draw(){
  let plan=null;if(current.indices.length)plan=preview(s,uid,current.indices);current.event=plan?.event||null;
  stock.innerHTML=warehouse(plan?.state.records.personal.Capitalist.values||s.records.personal.Capitalist.values,true,current.source);
  const choices=offers.map((o,index)=>{const selected=current.indices.includes(index);let allowed=selected,error='';if(!selected)try{preview(s,uid,[...current.indices,index]);allowed=true;}catch(e){error=e.message;}return {o,index,selected,allowed,error};});
  $('tableExportOffers').innerHTML=choices.map(({o,index,selected,allowed})=>`<button type="button" data-table-export-offer="${index}" data-goods="${o.resource}" aria-label="${names[o.resource]}${o.quantity}個を${o.revenue}Vで販売${selected?' 選択済み':''}" aria-pressed="${selected}" aria-disabled="${!allowed}" class="${current.source===o.resource?'matching-stock':''}"><span class="table-export-terms">${root.GameSymbols.icon(o.resource)} ×${o.quantity} <span>→</span> <b>${o.revenue}${root.GameSymbols.icon('vardis')}</b></span><span class="table-export-cargo">${cubes(o.resource,o.quantity,!selected)}</span><span class="table-cargo-check" aria-hidden="true">${selected?'✓':'＋'}</span></button>`).join('');
  const amount=plan?.receipt.revenue||0;$('tableExportCommit').disabled=!plan;$('tableExportCommit').innerHTML=`販売${plan?' · '+amount+root.GameSymbols.icon('vardis'):''}`;
  $('tableExportStatus').textContent=!offers.length?'輸出カードがありません':!choices.some(x=>x.allowed)?'販売できる在庫がありません':current.source?names[current.source]+'の取引枠を選ぶ · 自由貿易区から先に使用':plan?`${current.indices.length}取引 · 売上 ＋${amount}V`:'取引枠に商品を置く';
  root.TableInfo?.preview(s,plan?.state,zone.querySelector('.table-export-board'));
  const choose=index=>{const option=choices[index];if(!option.allowed){$('tableExportStatus').textContent=option.error;return;}current.indices=option.selected?current.indices.filter(i=>i!==index):[...current.indices,index];current.source=null;draw();$('tableExportOffers').querySelector(`[data-table-export-offer="${index}"]`)?.focus({preventScroll:true});};
  for(const button of $('tableExportOffers').querySelectorAll('[data-table-export-offer]')){const index=Number(button.dataset.tableExportOffer);button.onclick=()=>choose(index);button.ondragover=event=>{event.preventDefault();event.dataTransfer.dropEffect='move';};button.ondrop=event=>{event.preventDefault();const key=event.dataTransfer.getData('application/x-hegemony-goods');if(key===offers[index].resource&&!current.indices.includes(index))choose(index);};}
  for(const button of stock.querySelectorAll('[data-table-export-stock]')){button.onclick=()=>{current.source=current.source===button.dataset.tableExportStock?null:button.dataset.tableExportStock;draw();stock.querySelector(`[data-table-export-stock="${button.dataset.tableExportStock}"][data-export-storage="${button.dataset.exportStorage}"]`)?.focus({preventScroll:true});};button.ondragstart=event=>{event.dataTransfer.setData('application/x-hegemony-goods',button.dataset.tableExportStock);event.dataTransfer.effectAllowed='move';};}
 }
 $('tableExportCancel').onclick=refresh;$('tableExportCommit').onclick=()=>{if(draft!==current||current.submitted||!current.event)return;current.submitted=true;if(commit(current.event)===false)current.submitted=false;};draw();zone.scrollIntoView({block:'nearest'});$('tableExportOffers').querySelector('button')?.focus({preventScroll:true});
}
root.document?.addEventListener('keydown',event=>{if(event.key==='Escape'&&draft&&!root.document.querySelector('dialog[open]')){event.preventDefault();draft.cancel();}});
root.TableExports={preview,begin,render,reset,cubes,warehouse};
})(globalThis);
