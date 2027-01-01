(function(root){
'use strict';
const S=root.GameSymbols,esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),names={Working:'労働者',Capitalist:'資本家',Middle:'中産階級',State:'国家'};
let dialog=null;
const policy=p=>root.AutomaReport.policies[Number(p.id)-1]||'政策'+p.id;
function heading(p,number=1,count=1){return `<div class="ballot-heading"><small>法案 ${number} / ${count} · 提議：${esc(names[p.proposer]||p.proposer)}${p.proposer==='Capitalist'?'（あなた）':''}</small><h3>${esc(policy(p))} <b>${esc(p.from)} → ${esc(p.target)}</b></h3></div>`;}
function cube(owner,shown=true){return `<i class="ballot-cube ${shown?'revealed':''}" data-ballot-owner="${esc(owner)}" aria-label="${esc(names[owner])}の投票駒"></i>`;}
function baseTotals(data){const totals={favor:0,against:0};for(const [owner,n] of Object.entries(data.cubes||{}))if(data.sides?.[owner] in totals)totals[data.sides[owner]]+=n;return totals;}
function floor(data,{shown=true,final=false}={}){
 const totals=final?data.totals:shown?baseTotals(data):{favor:0,against:0};
 const side=key=>`<section class="ballot-side" data-ballot-side="${key}"><header>${key==='favor'?'賛成':'反対'}<strong data-ballot-total="${key}">${totals[key]}</strong></header><div class="ballot-factions">${Object.entries(data.sides||{}).filter(([,side])=>side===key).map(([owner])=>`<span class="ballot-faction" data-ballot-owner="${owner}">${esc(names[owner])}</span>`).join('')}</div><div class="ballot-cubes">${Object.entries(data.cubes||{}).filter(([owner])=>data.sides?.[owner]===key).map(([owner,n])=>Array.from({length:n},()=>cube(owner,shown)).join('')).join('')}</div><div class="ballot-influence" data-ballot-influence="${key}">${final?Object.entries(data.spends||{}).filter(([owner,n])=>n>0&&data.sides?.[owner]===key).map(([owner,n])=>`<span data-ballot-owner="${owner}">${esc(names[owner])} ${S.icon('influence')}×${n}</span>`).join(''):''}</div></section>`;
 const neutral=Object.entries(data.cubes||{}).filter(([owner])=>!['favor','against'].includes(data.sides?.[owner]));
 return `<div class="ballot-floor">${side('favor')}${side('against')}</div>${neutral.some(([,n])=>n>0)?`<div class="ballot-neutral"><span>不参加</span>${neutral.map(([owner,n])=>Array.from({length:n},()=>cube(owner,shown)).join('')).join('')}</div>`:''}`;
}
function verdict(r){return `<div class="ballot-verdict ${r.passed?'passed':'failed'}" data-ballot-verdict>${r.passed?'可決':'否決'}${r.passed&&r.totals.favor===r.totals.against?'<small>同数のため可決</small>':''}</div>`;}
function result(r,{number=1,count=1}={}){return `${heading(r.proposal,number,count)}${verdict(r)}${floor(r,{final:true})}<p class="ballot-policy-result">${esc(policy(r.proposal))} ${r.passed?`${esc(r.proposal.from)} → <b>${esc(r.proposal.target)}</b> に変更`:`<b>${esc(r.proposal.from)}</b> を維持`}</p>${Object.keys(r.vp||{}).length?`<div class="ballot-awards">${Object.entries(r.vp).map(([owner,n])=>`<span>${esc(names[owner])} ${S.icon('vp','＋'+n)}</span>`).join('')}</div>`:''}<details class="ballot-breakdown"><summary>投票の内訳</summary>${Object.entries(r.sides||{}).map(([owner,side])=>`<div><span>${esc(names[owner])} · ${side==='favor'?'賛成':'反対'}</span><span>投票駒 ${r.cubes[owner]||0} ＋ ${S.icon('influence')} ${r.spends[owner]||0}</span>${r.coinResults?.[owner]?.attempts?`<small>影響力判定 ${r.coinResults[owner].successes} / ${r.coinResults[owner].attempts}</small>`:''}</div>`).join('')}</details>`;}
function close(){if(dialog){dialog.close();dialog.remove();dialog=null;}}
function review(s,commit){
 close();if(!root.WCA.isSolo(s)||!s.voteReview)return;const v=s.voteReview;
 for(const node of document.querySelectorAll('dialog[open]'))node.close();
 dialog=document.createElement('dialog');dialog.id='voteReviewDialog';dialog.setAttribute('aria-label','法案結果の確認');dialog.innerHTML=`<header class="ballot-review-top"><span>法案結果</span><button type="button" id="voteReviewUndo" aria-label="投票を取り消す">↶</button></header><div class="ballot-review-body">${result(v.result,v)}</div><footer><button type="button" id="voteReviewContinue" autofocus>${v.number<v.count?'確認して次の法案へ':'結果を確認して続ける'}</button></footer>`;document.body.append(dialog);dialog.addEventListener('cancel',e=>e.preventDefault());dialog.querySelector('#voteReviewUndo').disabled=document.getElementById('undo').disabled;dialog.querySelector('#voteReviewUndo').onclick=()=>document.getElementById('undo').click();let submitted=false;dialog.querySelector('#voteReviewContinue').onclick=()=>{if(submitted)return;submitted=true;if(commit({type:'electionContinue'})===false)submitted=false;};dialog.showModal();dialog.querySelector('#voteReviewContinue').focus({preventScroll:true});
}
root.VotePresentation={names,heading,cube,floor,verdict,result,baseTotals,policy,review,close};
})(globalThis);
