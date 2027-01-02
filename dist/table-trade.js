(function(root){
'use strict';
const E=root.WCA,P=root.PlayerCards,$=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let draft=null;
const supports=e=>['branding','foodCrisis','foreignPartner','exportInsight'].includes(e);
function reset(){draft=null;document.body.classList.remove('tabletop-trading');}
function begin(s,uid,effect,commit,refresh,options={}){
 if(effect==='foreignPartner'&&!options.purchase)return root.TableDeals.begin(s,uid,commit,refresh,null,{effect,onReady:purchase=>begin(s,uid,effect,commit,refresh,{purchase})});
 root.Tabletop.close();root.TableDeals.reset();root.TablePlay.reset();if($('tableWarehouse'))$('tableWarehouse').hidden=true;root.ActionWorkspace.open('trading',refresh);
 const c=P.card('Capitalist',uid),pending=s.pendingPlayerCard,d={indices:[],qty:0,choice:-1,source:null,event:null,refresh};draft=d;
 $('tablePlayZone').innerHTML=`<div class="table-trade-workspace">${root.ActionWorkspace.header(s,uid,c.name)}<div id="tableTradeChoices"></div><div class="table-export-card"><div id="tableTradeOffers"></div></div><div id="tableTradeExtra"></div><div id="tableTradeStock" class="table-warehouse"></div><div id="tableTradeStatus" role="status"></div><div class="table-build-actions"><button id="tableTradeCancel" class="quiet">戻す</button><button id="tableTradeCommit">確定</button></div></div>`;
 if(effect==='exportInsight'&&!pending){$('tableTradeChoices').innerHTML='<div class="table-insight-decks"><span>H</span><span>H</span></div>';$('tableTradeOffers').closest('.table-export-card').hidden=true;$('tableTradeStock').hidden=true;$('tableTradeStatus').textContent='輸出カードを2枚公開';$('tableTradeCommit').textContent='2枚を公開';$('tableTradeCommit').onclick=()=>{if(draft===d){draft=null;commit({type:'playerCardReveal',cardUid:uid});}};$('tableTradeCancel').onclick=refresh;return;}
 const event=indices=>({type:pending?'playerCardContinue':'playerCardEffect',cardUid:uid,plan:{...(options.purchase||{}),transactions:[...indices].sort((a,b)=>a-b),...(['branding','foodCrisis'].includes(effect)?{qty:d.qty}:{}),...(effect==='exportInsight'?{choice:d.choice}:{})}});
 const preview=indices=>E.reduce(s,event(indices));
 const draw=()=>{
  const cards=effect==='exportInsight'?[s.records.trade.exportCard,...pending.revealed]:[s.records.trade.exportCard],card=cards[d.choice+1]||cards[0],offers=card.offers;let after=null,error='';try{after=preview(d.indices);d.event=event(d.indices);}catch(e){error=e.message;d.event=null;}
  $('tableTradeChoices').innerHTML=effect==='exportInsight'?`<div class="table-insight-cards">${cards.map((card,i)=>`<button data-export-card-choice="${i-1}" aria-pressed="${d.choice===i-1}"><strong>${i===0?'現在':esc(card.id)}</strong>${card.offers.map(o=>`<span>${root.GameSymbols.icon(o.resource)} ${o.quantity} → ${root.GameSymbols.money(o.revenue)}</span>`).join('')}</button>`).join('')}</div>`:'';
  $('tableTradeOffers').innerHTML=root.TableExports.offerHtml(offers,offers.map((o,index)=>{const selected=d.indices.includes(index);let allowed=selected;try{if(!selected)preview([...d.indices,index]);allowed=true;}catch{}return {o,index,selected,allowed};}),{attribute:'data-trade-offer',source:d.source});
  const key=effect==='branding'?'luxury':'food',max=effect==='branding'?6:4;$('tableTradeExtra').innerHTML=['branding','foodCrisis'].includes(effect)?`<div class="table-choice-chips" aria-label="追加販売">${Array.from({length:max+1},(_,n)=>`<button data-trade-extra="${n}" aria-pressed="${n===d.qty}">${root.GameSymbols.icon(key)} ${n}</button>`).join('')}</div>`:'';
  let stock=after?.records.personal.Capitalist.values;if(!stock&&effect==='foreignPartner')try{stock=E.reduce(s,{...event([]),plan:{...event([]).plan,transactions:[]}}).records.personal.Capitalist.values;}catch{}$('tableTradeStock').innerHTML=root.TableExports.warehouse(stock||s.records.personal.Capitalist.values,true,d.source);
  $('tableTradeStatus').innerHTML=after?root.TablePlay.delta(s,after):!d.indices.length&&!d.qty&&['branding','foodCrisis'].includes(effect)?'販売する商品を選ぶ':esc(error);$('tableTradeCommit').disabled=!d.event;$('tableTradeCommit').textContent=effect==='exportInsight'?'交換・販売を確定':'販売を確定';
  root.TableInfo?.preview(s,after,$('tablePlayZone').querySelector('.table-trade-workspace'));
  const choose=i=>{if(effect==='foreignPartner'&&!['food','luxury'].includes(offers[i].resource)){$('tableTradeStatus').textContent='食料・ぜいたく品の取引を選ぶ';return;}d.indices=d.indices.includes(i)?d.indices.filter(x=>x!==i):[...d.indices,i];draw();$('tableTradeOffers').querySelector(`[data-trade-offer="${i}"]`)?.focus({preventScroll:true});};
  for(const b of $('tableTradeOffers').querySelectorAll('[data-trade-offer]')){const i=Number(b.dataset.tradeOffer);b.onclick=()=>choose(i);b.ondragover=e=>e.preventDefault();b.ondrop=e=>{e.preventDefault();if(e.dataTransfer.getData('application/x-hegemony-goods')===offers[i].resource&&!d.indices.includes(i))choose(i);};}
  for(const b of $('tableTradeExtra').querySelectorAll('[data-trade-extra]'))b.onclick=()=>{d.qty=Number(b.dataset.tradeExtra);draw();};for(const b of $('tableTradeChoices').querySelectorAll('[data-export-card-choice]'))b.onclick=()=>{d.choice=Number(b.dataset.exportCardChoice);d.indices=[];draw();};
  for(const b of $('tableTradeStock').querySelectorAll('[data-table-export-stock]')){b.onclick=()=>{d.source=b.dataset.tableExportStock;for(const offer of $('tableTradeOffers').querySelectorAll('[data-trade-offer]'))offer.classList.toggle('matching-stock',offers[Number(offer.dataset.tradeOffer)].resource===d.source);};b.ondragstart=e=>{e.dataTransfer.setData('application/x-hegemony-goods',b.dataset.tableExportStock);e.dataTransfer.effectAllowed='move';};}
 };
 $('tableTradeCancel').onclick=()=>effect==='foreignPartner'?root.TableDeals.begin(s,uid,commit,refresh,options.purchase.dealIndex,{effect,onReady:purchase=>begin(s,uid,effect,commit,refresh,{purchase})}):refresh();$('tableTradeCommit').onclick=()=>{if(draft===d&&d.event){const e=d.event;d.event=null;commit(e);}};draw();$('tablePlayZone').scrollIntoView({block:'nearest'});
}

root.TableTrade={supports,begin,reset};
})(globalThis);
