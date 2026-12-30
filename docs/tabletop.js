(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lifted=[],opener=null;
function close(){
 const dialog=document.getElementById('tableCardDialog');if(!dialog)return;
 for(const [node,marker] of lifted){if(marker.isConnected)marker.replaceWith(node);}lifted=[];
 dialog.close();dialog.remove();opener?.focus({preventScroll:true});opener=null;
}
function move(node,to){if(!node)return;const marker=document.createComment('table card home');node.before(marker);lifted.push([node,marker]);to.append(node);}
function free(s){
 if(document.getElementById('tableCardDialog'))return;
 const actions=document.querySelector('#flow .free-actions');if(!actions)return;
 const dialog=document.createElement('dialog');dialog.id='tableCardDialog';dialog.className='table-free-dialog';dialog.setAttribute('aria-label','フリーアクション');dialog.innerHTML='<button type="button" class="table-card-close" aria-label="卓に戻る">×</button>';
 opener=document.getElementById('tableFree');document.body.append(dialog);move(actions,dialog);actions.open=true;dialog.querySelector('.table-card-close').onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.showModal();
}
function art(id){
 const variant=[...id].reduce((n,c)=>n+c.charCodeAt(0),0)%3;
 return `<svg class="table-card-art" viewBox="0 0 160 105" aria-hidden="true"><circle cx="120" cy="27" r="18" fill="currentColor" opacity=".16"/><path d="M8 88H152M18 85V47L45 33V85M52 85V24H82V85M92 85V53L116 38V85M122 85V62H145V85" fill="none" stroke="currentColor" stroke-width="2"/><path d="M60 34H74M60 46H74M60 58H74M60 70H74M26 56H37M26 68H37M101 63H110M130 72H138" stroke="currentColor" opacity=".55" stroke-width="3"/>${variant===1?'<path d="m20 26 28-13 30 5 28-12" stroke="currentColor" stroke-width="2" fill="none"/>':variant===2?'<circle cx="25" cy="20" r="7" fill="currentColor" opacity=".3"/>':''}</svg>`;
}
function face(card,uid){return `<span class="table-card-top"><span>資本家</span><small>${esc(String(uid).split('#')[1]||'')}</small></span><strong class="table-card-name">${esc(card.name)}</strong>${art(card.id)}<span class="table-card-rule">${esc(card.effect)}</span><span class="table-card-bottom">HEGEMONY <i>◆</i></span>`;}
function inspect(s,trigger,mode='effect'){
 if(document.getElementById('tableCardDialog'))return;
 const P=root.PlayerCards,uid=P.activeOwner(s)&&root.PlayerCardsUi.selection(s);if(!uid)return;
 const card=P.card('Capitalist',uid),dialog=document.createElement('dialog');dialog.id='tableCardDialog';dialog.setAttribute('aria-label',card.name);opener=trigger;
 dialog.innerHTML=`<button type="button" class="table-card-close" aria-label="手札に戻す">×</button><div class="table-inspect-face playing-card">${face(card,uid)}</div><div class="table-inspect-action"><div class="table-card-modes"><button type="button" data-card-mode="effect">カード効果</button><button type="button" data-card-mode="basic">基本行動</button></div><div id="tableEffect"></div><div id="tableBasic" hidden></div></div>`;
 document.body.append(dialog);
 move(document.getElementById('playerCardSummary'),dialog.querySelector('#tableEffect'));move(document.getElementById('cardEffectControls'),dialog.querySelector('#tableEffect'));move(document.querySelector('#flow .basic-actions'),dialog.querySelector('#tableBasic'));
 const submit=dialog.querySelector('#playCardEffect');if(submit)submit.textContent=s.pendingPlayerCard?'続ける':'このカードを場に出す';
 const choose=value=>{for(const button of dialog.querySelectorAll('[data-card-mode]'))button.setAttribute('aria-pressed',String(button.dataset.cardMode===value));dialog.querySelector('#tableEffect').hidden=value!=='effect';dialog.querySelector('#tableBasic').hidden=value!=='basic';};
 for(const button of dialog.querySelectorAll('[data-card-mode]'))button.onclick=()=>choose(button.dataset.cardMode);
 if(s.pendingPlayerCard)dialog.querySelector('[data-card-mode=basic]').disabled=true;
 dialog.querySelector('.table-card-close').onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});choose(mode);dialog.showModal();
}
function render(s){
 document.getElementById('soloTabletop')?.remove();document.body.classList.toggle('tabletop-game',root.WCA.isSolo(s));if(!root.WCA.isSolo(s))return;
 const flow=document.getElementById('flow'),P=root.PlayerCards,records=s.records,companies=root.HegemonyCompanyDefinitions(records),cardEvent=[...s.log].reverse().find(l=>P.mainEvents.has(l.type)&&l.event.cardUid),played=cardEvent?P.card('Capitalist',cardEvent.event.cardUid):null;
 const table=document.createElement('section');table.id='soloTabletop';table.setAttribute('aria-label','ヘゲモニーの盤面');
 const policyNames=['財政','労働','税制','医療','教育','貿易','移民'];
 const company=(d,c)=>`<article class="table-company ${c.operating==='yes'?'operating':'stopped'}" data-table-company="${esc(d.id)}"><div class="table-company-title">${root.GameSymbols.icon(d.production.resource)}<strong>${esc(root.WCARecords.companyName(d))}</strong><b>${d.production.amount}</b></div><div class="table-workers">${c.slots.map(slot=>`<span class="table-worker ${slot.owner==='empty'?'vacant':''}" title="${esc(slot.owner+' '+slot.skill)}">${slot.owner==='empty'?'○':root.WCARecords.workerIcon(slot.owner,slot.skill)}${slot.committed?'<i>◆</i>':''}</span>`).join('')||'<span class="table-automated">⚙</span>'}</div><div class="table-company-base"><span>${c.operating==='yes'?'操業':'停止'}${c.strike?' · ストライキ':''}</span><span>${esc(c.wage)} ${d.wages?.[c.wage]??''}${root.GameSymbols.icon('vardis')}</span></div></article>`;
 const owned=owner=>companies.filter(d=>d.class===owner&&records.companies[d.id]?.status==='built').map(d=>company(d,records.companies[d.id])).join('');
 const cap=records.personal.Capitalist.values,w=records.personal.Working.values;
 table.innerHTML=`<div class="table-score"><span class="capital-score">資本家 ${root.GameSymbols.icon('vp',cap.vp)}</span><span class="table-round">${s.round} / 5</span><span class="working-score">${root.GameSymbols.icon('vp',w.vp)} 労働者</span></div><div class="table-policies">${policyNames.map((name,i)=>`<div><small>${name}</small><span>${['A','B','C'].map(position=>`<b class="${s.positions[i+1]===position?'policy-token':''}">${position}</b>`).join('')}</span></div>`).join('')}</div><div class="table-public"><span>公共部門</span><div>${owned('State')}</div></div><div class="table-middle"><div class="table-deck" aria-label="山札 ${s.playerCards.classes.Capitalist.deck.length}枚"><span>H</span><small>${s.playerCards.classes.Capitalist.deck.length}</small></div><div id="tablePlayZone" class="table-play-zone" aria-label="カードを出す場所">${played?`<article class="playing-card table-played-card" data-played-card="${esc(cardEvent.event.cardUid)}">${face(played,cardEvent.event.cardUid)}</article>`:'<span class="table-empty-mark" aria-hidden="true">◇</span>'}</div><div class="table-discard" aria-label="捨て札 ${s.playerCards.classes.Capitalist.discard.length}枚"><span>↗</span><small>${s.playerCards.classes.Capitalist.discard.length}</small></div></div><div class="table-enterprises">${owned('Capitalist')}</div>`;
 flow.prepend(table);
 const hand=document.getElementById('playerHand');if(!hand)return;
 if(s.phase==='player'){const button=document.createElement('button');button.id='tableFree';button.type='button';button.className='quiet';button.textContent='フリー';button.disabled=!!s.playerFreeAction||!!s.pendingPlayerCard;button.onclick=()=>free(s);document.querySelector('.solo-dock-actions').insertBefore(button,document.getElementById('playerEnd'));}
 for(const label of hand.querySelectorAll('.hand-choice')){
  const input=label.querySelector('input'),uid=input.value,c=P.card('Capitalist',uid),span=label.querySelector(':scope>span');label.classList.add('playing-card');span.innerHTML=face(c,uid);label.setAttribute('aria-label',c.name);label.draggable=!input.disabled;
  label.addEventListener('click',()=>setTimeout(()=>{if(input.checked&&!input.disabled)inspect(s,input);},0));
  label.addEventListener('dragstart',event=>{event.dataTransfer.setData('text/plain',uid);event.dataTransfer.effectAllowed='move';table.querySelector('#tablePlayZone').classList.add('awaiting-card');});label.addEventListener('dragend',()=>table.querySelector('#tablePlayZone').classList.remove('awaiting-card'));
 }
 hand.addEventListener('change',event=>{if(event.target.matches('[name=playerCard]'))inspect(s,event.target);});
 const zone=table.querySelector('#tablePlayZone');zone.ondragover=event=>{event.preventDefault();event.dataTransfer.dropEffect='move';};zone.ondrop=event=>{event.preventDefault();const uid=event.dataTransfer.getData('text/plain'),input=[...hand.querySelectorAll('[name=playerCard]')].find(el=>el.value===uid);if(!input||input.disabled)return;input.checked=true;input.dispatchEvent(new Event('change',{bubbles:true}));};
 if(s.pendingPlayerCard)inspect(s,hand);
}
root.Tabletop={render,close};
})(globalThis);
