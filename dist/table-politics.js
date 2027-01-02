(function(root){
'use strict';
const E=root.WCA,$=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),names={Working:'労働者',Capitalist:'資本家',Middle:'中産階級',State:'国家'};
let draft=null;
const supports=effect=>['politicsMovement','politicsRadical','politicsDouble','politicsPolling'].includes(effect);
function reset(){draft=null;document.body.classList.remove('tabletop-proposing','tabletop-election');}
function freeze(){document.querySelectorAll('#playerHand input,[data-table-market],[data-table-deal],#tableFree,#soloOpenBoard').forEach(el=>el.disabled=true);}
function marker(button,owner,preview=false){const token=document.createElement('i');token.className='table-bill-token'+(preview?' preview':'');token.dataset.billOwner=owner;token.setAttribute('aria-label',names[owner]+'の法案');button.append(token);}
function decorate(s,table){
 const proposals={...s.proposals};if(s.phase==='election'){const p=E.currentElection(s);proposals[p.id]=p;}
 for(const [id,p] of Object.entries(proposals)){const button=table.querySelector(`[data-table-policy="${id}"][data-table-position="${p.target}"]`);if(button)marker(button,p.proposer);}
}
function propose(s,uid,commit,refresh,{effect=null}={}){
 root.Tabletop.close();const table=$('soloTabletop'),zone=$('tablePlayZone'),card=root.PlayerCards.card('Capitalist',uid),pending=s.pendingPlayerCard;
 const current={cancel:refresh,id:null,position:null,immediate:effect!=='politicsRadical'&&effect!=='politicsPolling'&&s.records.personal.Capitalist.values.billMarkers<1&&s.records.personal.Capitalist.values.influence>0,event:null};draft=current;freeze();document.body.classList.add('tabletop-proposing');
 zone.innerHTML=`<div class="table-build-card playing-card">${root.Tabletop.cardFace(card,uid)}</div><div class="table-proposal-controls"><p id="tableProposalStatus" role="status">提議先の区画を選ぶ${pending?.step==='second'?' · 2つ目の法案':''}</p>${effect!=='politicsRadical'&&effect!=='politicsPolling'?'<div class="table-proposal-modes"><button type="button" data-proposal-immediate="false">通常提議</button><button type="button" data-proposal-immediate="true">即時投票 · 影響力1</button></div>':''}<div class="table-build-actions"><button type="button" id="tableProposalCancel" class="quiet">戻す</button><button type="button" id="tableProposalCommit" disabled>${effect==='politicsPolling'?'提出して5個を公開':'法案を置く'}</button></div></div>`;
 const event=(id,position)=>effect?{type:pending?'playerCardContinue':'playerCardEffect',cardUid:uid,plan:{id,position,immediate:current.immediate}}:{type:'playerPolicy',cardUid:uid,id,position,immediate:current.immediate};
 function draw(){
  let legalCount=0;current.event=null;table.querySelectorAll('.table-bill-token.preview').forEach(el=>el.remove());
  for(const button of table.querySelectorAll('[data-table-policy]')){
   const id=button.dataset.tablePolicy,position=button.dataset.tablePosition;let allowed=false;
   try{E.previewProposal(s,event(id,position));allowed=true;}catch{}
   if(allowed)legalCount++;button.disabled=!allowed;button.classList.toggle('proposal-eligible',allowed);button.setAttribute('aria-pressed',String(current.id===id&&current.position===position));
   button.onclick=()=>{current.id=id;current.position=position;draw();};
   if(allowed&&current.id===id&&current.position===position){current.event=event(id,position);marker(button,'Capitalist',true);}
  }
  for(const button of zone.querySelectorAll('[data-proposal-immediate]')){button.setAttribute('aria-pressed',String((button.dataset.proposalImmediate==='true')===current.immediate));button.disabled=button.dataset.proposalImmediate==='true'?s.records.personal.Capitalist.values.influence<1:s.records.personal.Capitalist.values.billMarkers<1;button.onclick=()=>{current.immediate=button.dataset.proposalImmediate==='true';draw();};}
  root.TableInfo?.policyContext(s,current.id,current.position,zone.querySelector('.table-proposal-controls'));
  $('tableProposalCommit').disabled=!current.event;$('tableProposalStatus').textContent=current.event?`政策${current.id} · ${s.positions[current.id]} → ${current.position}${pending?.step==='second'?' · 2つ目':''}`:legalCount?'提議先の区画を選ぶ':'提議できる区画がありません';
 }
 $('tableProposalCancel').onclick=refresh;$('tableProposalCommit').onclick=()=>{if(draft===current&&current.event)commit(current.event);};draw();table.querySelector('.table-policies').scrollIntoView({block:'nearest'});table.querySelector('[data-table-policy]:not(:disabled)')?.focus({preventScroll:true});
}
function cubeRows(cubes,sides,neutral='不参加'){
 const group=side=>Object.entries(cubes||{}).map(([owner,n])=>(sides?.[owner]||'neutral')===side?Array.from({length:n},()=>`<span class="table-vote-cube" data-vote-owner="${owner}" aria-label="${names[owner]}の投票駒"></span>`).join(''):'').join('');
 return `<div class="table-vote-trays">${[['favor','賛成'],['against','反対'],['neutral',neutral]].map(([side,label])=>`<div class="table-vote-tray" data-vote-tray="${side}"><span>${label}</span><div>${group(side)}</div></div>`).join('')}</div>`;
}
function resultHtml(r){return `<div class="table-vote-outcome ${r.passed?'passed':'failed'}"><strong>政策${r.proposal.id} · ${r.passed?'可決':'否決'}</strong><span>賛成 ${r.totals.favor} ／ 反対 ${r.totals.against}</span>${Object.entries(r.vp||{}).map(([id,n])=>`<span>${names[id]} ＋${root.GameSymbols.icon('vp',n)}</span>`).join('')}</div>`;}
function render(s,table,commit,refresh){
 decorate(s,table);
 if(E.humanClass(s)==='Capitalist'&&s.phase==='player'&&s.pendingPlayerCard?.kind==='politics'){
  const p=s.pendingPlayerCard,effect=root.PlayerCards.effects[p.cardId];
  if(p.step==='second'&&supports(effect)){propose(s,p.uid,commit,refresh,{effect});return true;}
  if(p.step==='poll'){
   freeze();const box=document.createElement('section');box.className='table-voting';box.id='tablePolling';box.innerHTML=`<h3>世論調査 · 政策${p.proposal.id} → ${p.proposal.target}</h3>${cubeRows(p.drawn,{},'公開')}<div class="table-build-actions"><button id="tablePollDefer" class="quiet">投票せず袋へ戻す</button><button id="tablePollVote">この5個で投票する</button></div>`;$('tablePlayZone').replaceChildren(box);
   $('tablePollDefer').onclick=()=>commit({type:'playerCardContinue',plan:{immediate:false}});$('tablePollVote').onclick=()=>commit({type:'playerCardContinue',plan:{immediate:true}});return true;
  }
 }
 if(s.phase==='election'&&!s.voteReview&&['declare','influence'].includes(s.election.step)){
  document.body.classList.add('tabletop-election');const owner=E.humanClass(s),el=s.election,p=E.currentElection(s),zone=$('tablePlayZone');zone.classList.add('table-voting-zone');let side=null,spend=0,submitted=false;
  const box=document.createElement('section');box.className='table-voting';box.id='tableVoting';zone.replaceChildren(box);
  const fixed=p.proposer===owner?'favor':null;
  function draw(){
   const sides=el.step==='influence'?el.sides:Object.fromEntries(E.voters(s).map(id=>[id,id===owner?fixed||side:E.automaStance(s,p,id)])),available=s.records.personal[owner].values.influence,base=el.step==='influence'?E.voteTotals(s,el.sides,el.cubes):null;
   box.innerHTML=`${el.results?.length?resultHtml(el.results.at(-1)):''}<h3>政策${p.id} · ${p.from} → ${p.target}</h3>${root.TableInfo?.electionHtml(s)||''}<div class="table-vote-stances">${E.voters(s).map(id=>`<span data-vote-faction="${id}">${names[id]} ${sides[id]==='favor'?'賛成':sides[id]==='against'?'反対':'—'}</span>`).join('')}</div>${el.step==='declare'?`<div class="table-vote-bag" aria-label="未公開の投票袋">▧<small>${E.bagCount(s)}</small></div><div class="table-vote-choices"><button data-vote-side="favor" aria-pressed="${(fixed||side)==='favor'}">賛成</button><button data-vote-side="against" ${fixed?'disabled':''} aria-pressed="${!fixed&&side==='against'}">反対</button></div><button id="tableVoteReveal" ${side||fixed?'':'disabled'}>袋から5個を公開</button>`:`${root.VotePresentation.floor({cubes:el.cubes,sides:el.sides})}<p class="table-base-votes">賛成 ${base.favor} ／ 反対 ${base.against}</p>${root.TableInfo?.voteHtml(s,spend)||''}<div class="table-influence-head">${root.GameSymbols.icon('influence')} <label>使用する影響力<input id="tableInfluenceAmount" type="number" min="0" max="${available}" value="${spend}"></label><strong>残り ${available-spend}</strong><button id="tableInfluenceClear" class="quiet">戻す</button></div><div class="table-influence-pool">${Array.from({length:available},(_,i)=>`<button type="button" data-influence-count="${i+1}" aria-label="影響力${i+1}個を使う" aria-pressed="${i<spend}">${root.GameSymbols.icon('influence')}</button>`).join('')}</div><button id="tableVoteResolve">影響力${spend}個で結果を公開</button>`}`;
   root.TableInfo?.bindLocal(s,box);
   for(const button of box.querySelectorAll('[data-vote-side]'))button.onclick=()=>{side=button.dataset.voteSide;draw();};
   if($('tableVoteReveal'))$('tableVoteReveal').onclick=()=>{if(submitted)return;submitted=true;if(commit(E.soloDeclaration(s,{[owner]:fixed||side}))===false)submitted=false;};
   for(const button of box.querySelectorAll('[data-influence-count]'))button.onclick=()=>{const n=Number(button.dataset.influenceCount);spend=n<=spend?n-1:n;draw();};
   if($('tableInfluenceAmount')){const input=$('tableInfluenceAmount');input.oninput=()=>{const n=Number(input.value);spend=Number.isSafeInteger(n)?Math.max(0,Math.min(s.records.personal[owner].values.influence,n)):0;box.querySelector('.table-influence-head>strong').textContent='残り '+(s.records.personal[owner].values.influence-spend);for(const b of box.querySelectorAll('[data-influence-count]'))b.setAttribute('aria-pressed',String(Number(b.dataset.influenceCount)<=spend));const preview=box.querySelector('.intel-vote-preview');if(preview)preview.outerHTML=root.TableInfo.voteHtml(s,spend);$('tableVoteResolve').textContent='影響力'+spend+'個で結果を公開';};input.onchange=()=>{input.value=String(spend);};}

   if($('tableInfluenceClear'))$('tableInfluenceClear').onclick=()=>{spend=0;draw();};
   if($('tableVoteResolve'))$('tableVoteResolve').onclick=()=>{if(submitted)return;submitted=true;if(commit(E.soloResolution(s,{[owner]:spend}))===false)submitted=false;};
  }
  draw();return true;
 }
 const last=s.election?.results?.at(-1)||s.lastElection;
 if(last){const result=document.createElement('section');result.id='tableVoteResult';result.className='table-last-election';result.innerHTML=resultHtml(last)+`<div class="table-result-cubes">${Object.entries(last.cubes).map(([id,n])=>Array.from({length:n},()=>`<span class="table-vote-cube" data-vote-owner="${id}" aria-label="${names[id]}の投票駒"></span>`).join('')).join('')}</div>`;table.querySelector('.table-policies').after(result);}
 return false;
}
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&draft&&!document.querySelector('dialog[open]')){event.preventDefault();draft.cancel();}});
root.TablePolitics={supports,propose,render,reset};
})(globalThis);
