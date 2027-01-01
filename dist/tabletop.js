(function(root){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let lifted=[],opener=null,placement=null;
function close(){
 const dialog=document.getElementById('tableCardDialog');if(!dialog)return;
 for(const [node,marker,hidden] of lifted){node.hidden=hidden;if(marker.isConnected)marker.replaceWith(node);}lifted=[];
 dialog.close();dialog.remove();opener?.focus({preventScroll:true});opener=null;
}
function move(node,to){if(!node)return;const marker=document.createComment('table card home');node.before(marker);lifted.push([node,marker,node.hidden]);to.append(node);}
function free(s,commit,refresh){
 if(root.TablePlay)return root.TablePlay.free(s,commit,refresh);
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

function build(s,uid,commit,refresh,companyId,options={}){
 close();
 const table=document.getElementById('soloTabletop'),defs=root.HegemonyCompanyDefinitions(s.records),effect=options.effect||null;
 const candidates=()=>{const records=draft.virtual;return defs.filter(d=>d.class==='Capitalist'&&(draft.mode==='search'?root.WCARecords.marketCandidates(records).some(x=>x.id===d.id):records.companies[d.id]?.status==='market')&&(effect!=='industrialization'||['Food','Luxury'].includes(d.industry)));};
 const draft={uid,companyId:companyId||null,slots:[],skill:null,wage:null,event:null,cancel:refresh,builds:[],mode:'discount',virtual:s.records};placement=draft;
 table.classList.add('placing-company');document.getElementById('tableFree')?.setAttribute('disabled','');document.getElementById('soloOpenBoard')?.setAttribute('disabled','');
 document.querySelectorAll('#playerHand input,[data-table-deal]').forEach(el=>el.disabled=true);
 const zone=document.getElementById('tablePlayZone');zone.innerHTML=`<div class="table-build-card playing-card">${face(root.PlayerCards.card('Capitalist',uid),uid)}</div><div id="tableBuildDraft"></div>`;
 const skillNames={Gray:'未熟練',Green:'農業',Blue:'ぜいたく品',White:'医療',Orange:'教育',Purple:'メディア'};
 const remaining=skill=>draft.virtual.common.unemployed.Working[skill]-draft.slots.filter(x=>x===skill).length;
 const fits=(req,skill)=>root.WCARecords.workerFits(req,'Working',skill,'Capitalist');
 const chooseCompany=id=>{draft.companyId=id;draft.slots=[];draft.skill=null;draft.wage=null;draw();};
 function draw(){
  const market=candidates(),d=market.find(d=>d.id===draft.companyId),box=document.getElementById('tableBuildDraft');draft.event=null;
  table.querySelector('.table-market>span').textContent=draft.mode==='search'?'企業山札':'企業市場';
  const cost=d=>effect==='industrialization'?Math.ceil(d.cost/2):effect==='investment'?(draft.mode==='search'?d.cost+10:Math.max(0,d.cost-10)):d.cost;
  table.querySelector('.table-market>div').innerHTML=market.map(d=>`<button type="button" data-table-market="${esc(d.id)}" data-industry="${esc(d.industry)}" aria-label="${esc(root.WCARecords.companyName(d))}">${root.CompanyCards.face(s,d,{records:draft.virtual,owned:false,cost:cost(d),eager:draft.mode!=='search'})}</button>`).join('');
  const intro=`<div class="table-build-kind">${effect==='businessExpansion'?`事業拡大 · ${draft.builds.length+1} / 2`:effect==='industrialization'?'工業化':effect==='investment'?'投資機会':'基本行動'}</div>${effect==='investment'?`<div class="table-build-modes"><button type="button" data-build-mode="discount" aria-pressed="${draft.mode==='discount'}">市場 · −10V</button><button type="button" data-build-mode="search" aria-pressed="${draft.mode==='search'}">山札 · ＋10V</button></div>`:''}${draft.builds.length?`<p class="table-staged-build">${esc(root.WCARecords.companyName(defs.find(d=>d.id===draft.builds[0].companyId)))} ✓ <button type="button" id="tableBuildRestart" class="quiet">選び直す</button></p>`:''}`;
  const wireIntro=()=>{for(const button of box.querySelectorAll('[data-build-mode]'))button.onclick=()=>{draft.mode=button.dataset.buildMode;chooseCompany(null);};box.querySelector('#tableBuildRestart')?.addEventListener('click',()=>{draft.builds=[];draft.virtual=s.records;chooseCompany(null);});};
  table.querySelectorAll('.table-company-preview').forEach(el=>el.remove());
  for(const plan of draft.builds){const d=defs.find(d=>d.id===plan.companyId);table.querySelector('.table-enterprises').insertAdjacentHTML('beforeend',`<article class="table-company table-company-preview" data-industry="${esc(d.industry)}">${root.CompanyCards.face(s,d,{records:draft.virtual,owned:true})}<span class="company-planned-label">予定</span></article>`);}
  for(const button of table.querySelectorAll('[data-table-market]')){button.disabled=false;button.setAttribute('aria-pressed',String(button.dataset.tableMarket===draft.companyId));button.onclick=()=>chooseCompany(button.dataset.tableMarket);}
  const pool=document.getElementById('tableWorkerPool');pool.innerHTML=Object.keys(skillNames).map(skill=>`<button type="button" data-table-worker="${skill}" aria-label="${skillNames[skill]} ${remaining(skill)}人" aria-pressed="${draft.skill===skill}" ${remaining(skill)>0?'':'disabled'} draggable="${remaining(skill)>0}">${root.CompanyCards.meeple('Working',skill,false)}<b>${remaining(skill)}</b></button>`).join('');
  for(const button of pool.querySelectorAll('[data-table-worker]')){button.onclick=()=>{draft.skill=button.dataset.tableWorker;draw();};button.ondragstart=event=>{event.dataTransfer.setData('application/x-hegemony-worker',button.dataset.tableWorker);event.dataTransfer.effectAllowed='move';};}
  if(!d){box.innerHTML=intro+'<p class="table-build-prompt">企業を1枚選ぶ</p><button type="button" id="tableBuildCancel" class="quiet">手札に戻す</button>';wireIntro();document.getElementById('tableBuildCancel').onclick=refresh;root.TableInfo?.preview(s,draft.builds.length?{...s,records:draft.virtual}:null,box);return;}
  const wages=Object.keys(d.wages||{}).filter(level=>Number(level.slice(1))>=({A:3,B:2,C:1})[s.positions[2]]);draft.wage=draft.wage||wages[0]||'unknown';
  box.innerHTML=intro+`<div class="table-draft-company" data-industry="${esc(d.industry)}">${root.CompanyArt[d.id]?`<div class="company-draft-photo"><img src="company-art/${esc(root.CompanyArt[d.id])}" alt="" draggable="false"><span class="company-draft-cost">${cost(d)}${root.GameSymbols.icon('vardis')}</span></div>`:''}<strong>${esc(root.WCARecords.companyName(d))}</strong><div class="table-draft-slots">${d.workers.map((req,index)=>{const skill=draft.slots[index],allowed=!!skill||!draft.skill||fits(req,draft.skill);return `<button type="button" data-table-slot="${index}" class="${skill?'planned':''} skill-${esc(req.color||'Gray')}" aria-label="${index+1}枠 ${skill?skillNames[skill]+' 仮配置・誓約中（寝かす）':req.type==='Skilled'?skillNames[req.color]+'の熟練者':'任意の技能'}" ${allowed?'':'disabled'}>${root.CompanyCards.workerSlot(req,skill?{owner:'Working',skill,committed:true}:{owner:'empty'},index)}</button>`;}).join('')||'<span>⚙</span>'}</div>${wages.length?`<div class="table-draft-wages" aria-label="賃金">${wages.map(level=>`<button type="button" data-table-wage="${level}" aria-pressed="${draft.wage===level}">${level} · ${d.wages[level]}${root.GameSymbols.icon('vardis')}</button>`).join('')}</div>`:''}</div><p id="tableBuildStatus" role="status"></p><div class="table-build-actions"><button type="button" id="tableBuildCancel" class="quiet">戻す</button><button type="button" id="tableBuildCommit">${effect==='businessExpansion'&&!draft.builds.length?'2社目へ':'設立'} · ${cost(d)}${root.GameSymbols.icon('vardis')}</button></div>`;wireIntro();
  const place=(index,skill)=>{if(!skill||remaining(skill)<=0||!fits(d.workers[index],skill))return;draft.slots[index]=skill;draw();};
  for(const button of box.querySelectorAll('[data-table-slot]')){const index=Number(button.dataset.tableSlot);button.onclick=()=>{if(draft.slots[index]){draft.slots[index]=null;draw();}else place(index,draft.skill);};button.ondragover=event=>event.preventDefault();button.ondrop=event=>{event.preventDefault();place(index,event.dataTransfer.getData('application/x-hegemony-worker'));};}
  for(const button of box.querySelectorAll('[data-table-wage]'))button.onclick=()=>{draft.wage=button.dataset.tableWage;draw();};
  const slots=d.workers.map((req,i)=>draft.slots[i]?{owner:'Working',skill:draft.slots[i],committed:true}:{owner:'empty',skill:req.color||'Gray',committed:false}),filled=slots.filter(slot=>slot.owner!=='empty').length;
  let error='',candidate=null;
  if(filled&&filled!==slots.length)error=`配置 ${filled} / ${slots.length}`;
  else try{
   if(effect){
    const plan={companyId:d.id,wage:draft.wage,workers:filled?slots.map(slot=>slot.skill):[]},builds=[...draft.builds,plan];
    candidate={...s,records:root.PlayerCards.previewBuilds(s,uid,builds,draft.mode)};
    if(effect==='businessExpansion'&&builds.length===1)draft.event={staged:plan};
    else{const payload=effect==='businessExpansion'?{builds}:effect==='investment'?{...plan,mode:draft.mode}:plan,event={type:'playerCardEffect',cardUid:uid,plan:payload};
     const preview=effect==='businessExpansion'?{...event,plan:{...payload,marketAdds:root.WCARecords.marketCandidates(s.records).slice(0,2).map(d=>d.id)}}:event;candidate=root.WCA.reduce(s,preview);draft.event=event;}
   }else{const common=root.WCA.copy(s.records.common);for(const slot of slots)if(slot.owner==='Working')common.unemployed.Working[slot.skill]--;
    const event={type:'playerBuild',id:d.id,cardUid:uid,common,value:{status:'built',wage:draft.wage,operating:slots.length===filled?'yes':'no',machinery:false,strike:false,note:'',slots}};
    candidate=root.WCA.reduce(s,event);draft.event=event;}

  }catch(e){error=e.message;}
  root.TableInfo?.preview(s,candidate,box);
  document.getElementById('tableBuildStatus').textContent=error||(effect==='industrialization'?`国家負担 ${Math.floor(d.cost/2)}V · `:'')+(filled?'配置して操業':'配置なしで設立');document.getElementById('tableBuildCommit').disabled=!draft.event;
  document.getElementById('tableBuildCommit').onclick=()=>{if(placement!==draft||!draft.event)return;if(draft.event.staged){draft.builds.push(draft.event.staged);draft.virtual=root.PlayerCards.previewBuilds(s,uid,draft.builds,draft.mode);chooseCompany(null);}else commit(draft.event);};document.getElementById('tableBuildCancel').onclick=refresh;
 }
 draw();document.getElementById('tableBuildDraft').scrollIntoView({block:'nearest',behavior:'auto'});
}
function targetCompany(s,uid,commit,refresh){
 close();const table=document.getElementById('soloTabletop'),card=root.PlayerCards.card('Capitalist',uid),zone=document.getElementById('tablePlayZone');
 const draft={cancel:refresh,event:null};placement=draft;table.classList.add('targeting-company');
 document.querySelectorAll('#playerHand input,[data-table-deal]').forEach(el=>el.disabled=true);document.getElementById('tableFree')?.setAttribute('disabled','');document.getElementById('soloOpenBoard')?.setAttribute('disabled','');
 for(const button of table.querySelectorAll('[data-table-market]'))button.disabled=true;
 zone.innerHTML=`<div class="table-build-card playing-card">${face(card,uid)}</div><div class="table-target-control"><p id="tableTargetResult" role="status">生産する企業を選ぶ</p><div class="table-build-actions"><button type="button" id="tableTargetCancel" class="quiet">戻す</button><button type="button" id="tableTargetCommit" disabled>生産</button></div></div>`;
 let count=0;
 for(const tile of table.querySelectorAll('[data-table-company]')){
  const event={type:'playerCardEffect',cardUid:uid,plan:{companyId:tile.dataset.tableCompany}};let next;
  try{next=root.WCA.reduce(s,event);}catch{tile.setAttribute('aria-disabled','true');continue;}
  count++;tile.classList.add('table-company-eligible');tile.tabIndex=0;tile.setAttribute('role','button');tile.setAttribute('aria-label',root.WCARecords.companyName(root.PlayerCards.companyDefinition(s.records,event.plan.companyId))+'で追加シフト');
  const choose=()=>{for(const other of table.querySelectorAll('.table-company-eligible'))other.setAttribute('aria-pressed',String(other===tile));draft.event=event;const p=next.lastPlayerCard.production,d=root.PlayerCards.companyDefinition(s.records,event.plan.companyId);document.getElementById('tableTargetResult').innerHTML=`${esc(root.WCARecords.companyName(d))}<br>${root.GameSymbols.icon(d.production.resource)} ＋${p.amount} · 賃金 ${p.wage}${root.GameSymbols.icon('vardis')}${p.storage?.lost?` · 廃棄 ${p.storage.lost}`:''}`;document.getElementById('tableTargetCommit').disabled=false;root.TableInfo?.preview(s,next,zone.querySelector('.table-target-control'));};
  tile.onclick=choose;tile.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();choose();}};
 }
 if(!count)document.getElementById('tableTargetResult').textContent='追加シフトできる企業がありません';
 document.getElementById('tableTargetCancel').onclick=refresh;document.getElementById('tableTargetCommit').onclick=()=>{if(placement===draft&&draft.event)commit(draft.event);};zone.scrollIntoView({block:'nearest'});
}
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&placement&&!document.querySelector('dialog[open]')){event.preventDefault();placement.cancel();}});
function inspect(s,trigger,mode='effect',commit,refresh){
 if(document.getElementById('tableCardDialog'))return;
 const P=root.PlayerCards,uid=P.activeOwner(s)&&root.PlayerCardsUi.selection(s);if(!uid)return;
 const card=P.card('Capitalist',uid),dialog=document.createElement('dialog');dialog.id='tableCardDialog';dialog.setAttribute('aria-label',card.name);opener=trigger;
 dialog.innerHTML=`<button type="button" class="table-card-close" aria-label="手札に戻す">×</button><div class="table-inspect-face playing-card">${face(card,uid)}</div><div class="table-inspect-action"><div class="table-card-modes"><button type="button" data-card-mode="effect">カード効果</button><button type="button" data-card-mode="basic">基本行動</button></div><div id="tableEffect"></div><div id="tableBasic" hidden></div></div>`;
 document.body.append(dialog);
 move(document.getElementById('playerCardSummary'),dialog.querySelector('#tableEffect'));move(document.getElementById('cardEffectControls'),dialog.querySelector('#tableEffect'));move(document.querySelector('#flow .basic-actions'),dialog.querySelector('#tableBasic'));
 const availability=P.availability(s,'Capitalist',uid);
 if(!s.pendingPlayerCard&&availability.ready&&['extraShift','industrialization','businessExpansion','investment'].includes(availability.effect)){
  dialog.querySelector('#cardEffectControls').hidden=true;
  const button=document.createElement('button');button.id='tableBeginEffect';button.type='button';button.textContent=availability.effect==='extraShift'?'生産する企業を選ぶ':'企業を選んで設立する';button.onclick=()=>availability.effect==='extraShift'?targetCompany(s,uid,commit,refresh):build(s,uid,commit,refresh,null,{effect:availability.effect});dialog.querySelector('#tableEffect').append(button);
 }
 const buildAction=dialog.querySelector('#capBuild')?.closest('details');if(buildAction){buildAction.hidden=true;const button=document.createElement('button');button.id='tableBeginBuild';button.type='button';button.textContent='企業を設立';button.onclick=()=>build(s,uid,commit,refresh);dialog.querySelector('#tableBasic').prepend(button);}
 const political=P.effects[card.id];
 if(availability.ready&&root.TablePolitics?.supports(political)&&(!s.pendingPlayerCard||s.pendingPlayerCard.step==='second')){dialog.querySelector('#cardEffectControls').hidden=true;const button=document.createElement('button');button.type='button';button.id='tableBeginProposal';button.textContent='政策トラックに法案を置く';button.onclick=()=>root.TablePolitics.propose(s,uid,commit,refresh,{effect:political});dialog.querySelector('#tableEffect').append(button);}
 const dealAction=dialog.querySelector('#capPurchase')?.closest('details');if(dealAction){dealAction.hidden=true;const button=document.createElement('button');button.id='tableBeginDeal';button.type='button';button.textContent='商取引カードを選ぶ';button.onclick=()=>root.TableDeals.begin(s,uid,commit,refresh);dialog.querySelector('#tableBasic').append(button);}
 const exportAction=dialog.querySelector('#capExport')?.closest('details');if(exportAction){exportAction.hidden=true;const button=document.createElement('button');button.id='tableBeginExport';button.type='button';button.textContent='輸出カードへ商品を置く';button.onclick=()=>root.TableExports.begin(s,uid,commit,refresh);dialog.querySelector('#tableBasic').append(button);}
 const policyAction=dialog.querySelector('#capPropose')?.closest('details');if(policyAction){policyAction.hidden=true;const button=document.createElement('button');button.id='tableBeginPolicy';button.type='button';button.textContent='法案を提議';button.onclick=()=>root.TablePolitics.propose(s,uid,commit,refresh);dialog.querySelector('#tableBasic').prepend(button);}
 root.TablePlay?.install(s,uid,dialog,commit,refresh);root.TableInfo?.tools(s,dialog);
 const submit=dialog.querySelector('#playCardEffect');if(submit)submit.textContent=s.pendingPlayerCard?'続ける':'このカードを場に出す';
 const choose=value=>{for(const button of dialog.querySelectorAll('[data-card-mode]'))button.setAttribute('aria-pressed',String(button.dataset.cardMode===value));dialog.querySelector('#tableEffect').hidden=value!=='effect';dialog.querySelector('#tableBasic').hidden=value!=='basic';};
 for(const button of dialog.querySelectorAll('[data-card-mode]'))button.onclick=()=>choose(button.dataset.cardMode);
 if(s.pendingPlayerCard)dialog.querySelector('[data-card-mode=basic]').disabled=true;
 dialog.querySelector('.table-card-close').onclick=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});choose(mode);dialog.showModal();
}
function render(s,commit,refresh){
 placement=null;
 root.TablePolitics?.reset();root.TableExports?.reset();root.TableDeals?.reset();root.TablePlay?.reset();root.TableTrade?.reset();
 document.getElementById('soloTabletop')?.remove();document.body.classList.toggle('tabletop-game',root.WCA.isSolo(s));root.TablePlay?.display(s);if(!root.WCA.isSolo(s))return;
 const flow=document.getElementById('flow'),P=root.PlayerCards,records=s.records,companies=root.HegemonyCompanyDefinitions(records),cardEvent=[...s.log].reverse().find(l=>P.mainEvents.has(l.type)&&l.event.cardUid),played=cardEvent?P.card('Capitalist',cardEvent.event.cardUid):null;
 const table=document.createElement('section');table.id='soloTabletop';table.setAttribute('aria-label','ヘゲモニーの盤面');
 const policyNames=['財政','労働','税制','医療','教育','貿易','移民'];
 const company=(d,c)=>`<article class="table-company ${c.operating==='yes'?'operating':'stopped'}" data-table-company="${esc(d.id)}" data-industry="${esc(d.industry)}" data-owner="${esc(d.class)}">${root.CompanyCards.face(s,d,{owned:true,live:true,eager:true})}${cardEvent?.type==='playerCardEffect'&&s.lastPlayerCard?.production?.companyId===d.id?`<div class="table-production-result">${root.GameSymbols.icon(d.production.resource)} ＋${s.lastPlayerCard.production.amount} · 賃金 ${s.lastPlayerCard.production.wage}${root.GameSymbols.icon('vardis')}</div>`:''}</article>`;
 const owned=owner=>companies.filter(d=>d.class===owner&&records.companies[d.id]?.status==='built').map(d=>company(d,records.companies[d.id])).join('');
 const cap=records.personal.Capitalist.values,w=records.personal.Working.values;
 table.innerHTML=`<div class="table-score"><span class="capital-score">資本家 ${root.GameSymbols.icon('vp',cap.vp)}</span><span class="table-round">${s.round} / 5</span><span class="working-score">${root.GameSymbols.icon('vp',w.vp)} 労働者</span></div><div class="table-policies">${policyNames.map((name,i)=>`<div data-policy-track="${i+1}"><small>${name}</small><span>${['A','B','C'].map(position=>`<button type="button" data-table-policy="${i+1}" data-table-position="${position}" class="${s.positions[i+1]===position?'policy-token':''}" aria-label="政策${i+1} ${position}" disabled>${position}</button>`).join('')}</span></div>`).join('')}</div><div class="table-public"><span>公共部門</span><div>${owned('State')}</div></div><div class="table-middle"><div class="table-deck" aria-label="山札 ${s.playerCards.classes.Capitalist.deck.length}枚"><span>H</span><small>${s.playerCards.classes.Capitalist.deck.length}</small></div><div id="tablePlayZone" class="table-play-zone" aria-label="カードを出す場所">${played?`<article class="playing-card table-played-card" data-played-card="${esc(cardEvent.event.cardUid)}">${face(played,cardEvent.event.cardUid)}</article>`:'<span class="table-empty-mark" aria-hidden="true">◇</span>'}</div><div class="table-discard" aria-label="捨て札 ${s.playerCards.classes.Capitalist.discard.length}枚"><span>↗</span><small>${s.playerCards.classes.Capitalist.discard.length}</small></div></div><div class="table-enterprises">${owned('Capitalist')}</div>`;
 flow.prepend(table);
 const supply=document.createElement('section');supply.className='table-state-supply';supply.setAttribute('aria-label','国庫と公共サービス');supply.innerHTML=`<span>国庫 ${root.GameSymbols.money(records.personal.State.values.cash)}</span>${['health','education','influence'].map(k=>`<span>${root.GameSymbols.icon(k)} <b>${records.common.values[k]}</b></span>`).join('')}`;table.querySelector('.table-score').append(supply);
 const exportMini=document.createElement('section');exportMini.className='table-export-mini';exportMini.setAttribute('aria-label','輸出カード');exportMini.innerHTML=`<strong>EXPORT</strong><div>${['food','health','luxury','education'].map(k=>`<div>${root.GameSymbols.icon(k)}${records.trade.exportCard.offers.filter(o=>o.resource===k).map(o=>`<span>${o.quantity} → ${root.GameSymbols.money(o.revenue)}</span>`).join('')}</div>`).join('')}</div>`;table.querySelector('.table-middle').prepend(exportMini);
 if(s.priceAdjustment&&!s.voteReview){const box=document.createElement('section');box.className='table-policy-prices';box.setAttribute('aria-label','政策変更後の価格調整');box.innerHTML='<strong>販売価格を調整</strong>';const changes=[];for(const k of s.priceAdjustment){const line=document.createElement('label');line.innerHTML=root.GameSymbols.icon(k);const select=document.createElement('select');select.setAttribute('aria-label',root.GameSymbols.names[k]+'の販売価格');for(const price of (k==='food'?[9,12,15]:[5,8,10]))select.add(new Option(String(price),String(price),false,price===cap[k+'Price']));line.append(select);select.onchange=()=>{const i=changes.findIndex(x=>x.resource===k);if(i>=0)changes.splice(i,1);changes.push({resource:k,price:Number(select.value)});};box.append(line);}const done=document.createElement('button');done.textContent='価格を確定';done.onclick=()=>commit({type:'policyPriceAdjust',changes});const actions=document.createElement('div');actions.className='table-build-actions';actions.append(done);box.append(actions);table.querySelector('#tablePlayZone').replaceChildren(box);}

 const market=companies.filter(d=>d.class==='Capitalist'&&records.companies[d.id]?.status==='market');
 const marketBox=document.createElement('div');marketBox.className='table-market';marketBox.innerHTML=`<span>企業市場</span><div>${market.map(d=>`<button type="button" data-table-market="${esc(d.id)}" data-industry="${esc(d.industry)}" aria-label="${esc(root.WCARecords.companyName(d))}" ${s.phase==='player'&&!s.playerCards.used&&!s.pendingPlayerCard?'':'disabled'}>${root.CompanyCards.face(s,d,{owned:false,eager:true})}</button>`).join('')}</div>`;table.append(marketBox);
 const pool=document.createElement('div');pool.className='table-pool';pool.innerHTML=`<span>失業者</span><div id="tableWorkerPool">${Object.entries(records.common.unemployed.Working).map(([skill,n])=>`<span>${root.CompanyCards.meeple('Working',skill,false)}<b>${n}</b></span>`).join('')}</div>`;table.append(pool);
 for(const button of marketBox.querySelectorAll('[data-table-market]'))button.onclick=()=>{const uid=root.PlayerCardsUi.selection(s);if(uid)build(s,uid,commit,refresh,button.dataset.tableMarket);else{const first=document.querySelector('#playerHand input:not(:disabled)');first?.focus();document.getElementById('playerHand')?.scrollIntoView({block:'nearest'});}};
 const hand=document.getElementById('playerHand');if(!hand)return;
 if(s.phase==='player'){const button=document.createElement('button');button.id='tableFree';button.type='button';button.className='quiet';button.textContent='フリー';button.disabled=!!s.playerFreeAction||!!s.pendingPlayerCard;button.onclick=()=>free(s,commit,refresh);document.querySelector('.solo-dock-actions').insertBefore(button,document.getElementById('playerEnd'));}
 for(const label of hand.querySelectorAll('.hand-choice')){
  const input=label.querySelector('input'),uid=input.value,c=P.card('Capitalist',uid),span=label.querySelector(':scope>span');label.classList.add('playing-card');span.innerHTML=face(c,uid);label.setAttribute('aria-label',c.name);label.draggable=!input.disabled;
  label.addEventListener('click',()=>{if(input.checked&&!input.disabled&&root.PlayerCardsUi.selection(s)===uid)inspect(s,input,'effect',commit,refresh);});
  label.addEventListener('dragstart',event=>{event.dataTransfer.setData('text/plain',uid);event.dataTransfer.effectAllowed='move';table.querySelector('#tablePlayZone').classList.add('awaiting-card');});label.addEventListener('dragend',()=>table.querySelector('#tablePlayZone').classList.remove('awaiting-card'));
 }
 hand.addEventListener('change',event=>{if(event.target.matches('[name=playerCard]'))inspect(s,event.target,'effect',commit,refresh);});
 table.ondragover=event=>{if(event.dataTransfer.types.includes('text/plain')){event.preventDefault();event.dataTransfer.dropEffect='move';}};table.ondrop=event=>{const uid=event.dataTransfer.getData('text/plain'),input=[...hand.querySelectorAll('[name=playerCard]')].find(el=>el.value===uid);if(!input||input.disabled)return;event.preventDefault();event.stopPropagation();input.checked=true;input.dispatchEvent(new Event('change',{bubbles:true}));};
 root.TableExports?.render(s,table);root.TableDeals?.render(s,table,commit,refresh);
 if(s.priceAdjustment&&!s.voteReview){document.querySelectorAll('#playerHand input,[data-table-market],[data-table-deal],#tableFree,#playerEnd').forEach(b=>b.disabled=true);return;}
 let handled=root.TablePolitics?.render(s,table,commit,refresh);if(s.pendingPlayerCard&&!handled){const p=s.pendingPlayerCard,e=P.effects[p.cardId];if(e==='politicsFake'){root.TablePlay.begin(s,p.uid,e,commit,refresh);handled=true;}else if(e==='exportInsight'){root.TableTrade.begin(s,p.uid,e,commit,refresh);handled=true;}}if(s.pendingPlayerCard&&!handled)inspect(s,hand,'effect',commit,refresh);
}
root.Tabletop={render,close,cardFace:face,build,targetCompany};
})(globalThis);
