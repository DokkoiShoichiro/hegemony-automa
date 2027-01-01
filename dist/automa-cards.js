(function(root){
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),S=root.GameSymbols;
const owners={Working:'労働者',Capitalist:'資本家',Middle:'中産階級'},policies=['財政','労働市場','税制','医療','教育','外国貿易','移民'];
const actions={AW:'労働者の割り当て',BGS:'商品・サービスの購入',PB:'法案の提議',STR:'ストライキ',DEM:'デモ',BC:'企業の設立',SC:'企業の売却',SFM:'海外市場への販売',LOB:'陳情',SA:'特殊アクション',PRESSURE:'政治的圧力'};
const paths={
 AW:'<circle cx="22" cy="13" r="7"/><path d="M12 24h20l8 18-8 4-5-10v20H17V36l-5 10-8-4Z"/><path d="M43 17h14m-5-5 5 5-5 5M43 47h14m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="4"/>',
 BGS:'<path d="M10 23h45l-6 31H16Z" fill="none" stroke="currentColor" stroke-width="4"/><path d="m21 24 7-16m17 16L38 8M22 31v15m10-15v15m10-15v15" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
 PB:'<path d="m25 7 21 21-9 9-21-21ZM41 4l8 8-5 5-8-8ZM13 24l8 8-5 5-8-8ZM31 31l5 5-18 19-6-6Z"/><path d="M32 54h26v6H32Z"/>',
 STR:'<path d="M19 58V44L9 31c-4-6 4-11 8-5l6 7V14c0-8 10-8 10 0v13-17c0-7 10-7 10 0v17-13c0-7 10-7 10 0v17-9c0-7 10-7 10 0v19L51 58Z"/>',
 BC:'<path d="M6 26 23 16v10l16-10v11h20v31H6ZM42 5h10v18H42Z"/><path d="M14 35h5v8h-5Zm12 0h5v8h-5Zm12 0h5v8h-5Zm12 0h5v8h-5ZM15 49h12v9H15Zm23 0h12v9H38Z" fill="#263036"/>',
 SC:'<path d="M6 23 22 13v10l15-10v10h20v20H6Z"/><path d="M15 30h6v8h-6Zm13 0h6v8h-6Zm13 0h6v8h-6Z" fill="#263036"/><path d="M32 44v16m-8-8 8 8 8-8" fill="none" stroke="currentColor" stroke-width="4"/>',
 SFM:'<path d="M5 30h32v22H5Z"/><path d="M5 30 21 20l16 10M21 31v21" fill="none" stroke="#263036" stroke-width="3"/><path d="M34 14h23m-8-8 8 8-8 8M44 36h15v16H44Z" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="13" cy="57" r="4"/><circle cx="48" cy="57" r="4"/>',
 LOB:'<path d="M60 20c0 10-11 17-24 17l-12 8 2-11c-9-5-12-14-6-21 14-15 40-8 40 7Z"/><circle cx="13" cy="41" r="7"/><path d="M2 62V53c0-9 22-9 22 0v9Z"/>',
 SA:'<path d="m38 3-24 34h16l-5 25 26-35H35Z"/>',
 DEM:'<path d="M10 8h45v29H10ZM17 37h5v24h-5Zm26 0h5v24h-5Z"/><path d="M18 19h29m-29 9h22" fill="none" stroke="#263036" stroke-width="4"/>'
};
let dialog=null,opener=null;
function catalog(owner){return ({Working:root.WCAJudge,Capitalist:root.CCAJudge,Middle:root.MCAJudge})[owner]?.CARD_DATA;}
function definition(owner,number,override){const registered=catalog(owner)?.[String(number)];return registered||override?{...registered,...override,bonus:override?.bonus||registered?.bonus||'',number:String(number)}:null;}
function source(owner,number){return `<details class="ai-card-source"><summary>出典</summary><p>形式：提供されたAIカードの図<br>内容：登録済みの${esc(owners[owner]||owner)}AIカード一覧</p>${owner==='Capitalist'&&String(number)==='15'?'<p>参考図の政策は移民・税制、食料の販売額は15ですが、登録値は外国貿易・税制、販売額10です。表示は現在のゲーム内の登録値を使用しています。</p>':''}</details>`;}
function actionIcon(id){return `<svg viewBox="0 0 66 66" aria-hidden="true" focusable="false">${paths[id]||paths.SA}</svg>`;}
function face(owner,number,{card=null,action=null}={}){
 const d=definition(owner,number,card);if(!d)return '';const order=d.order||[],bonus=d.extraCheck||d.bonus||'なし',special=d.special||'カード固有処理は未登録です。',dense=Math.max(bonus.length,special.length)>65;
 return `<article class="automa-card-face" data-ai-owner="${esc(owner)}" data-ai-number="${esc(number)}" data-ai-density="${dense?'dense':'normal'}" role="group" aria-label="${esc(owners[owner]||owner)} AIカード #${esc(number)}"><div class="ai-card-actions" aria-label="チェック順">${order.map((id,i)=>`<span class="ai-card-action${id===action?' selected':''}" data-ai-action="${esc(id)}" role="img" aria-label="${i+1}番目：${esc(actions[id]||id)}${id===action?'・実行した行動':''}" title="${esc(actions[id]||id)}">${actionIcon(id)}</span>`).join('')}</div><div class="ai-card-policies" aria-label="提議する政策">${[0,1].map(i=>{const id=d.policies?.[i];return `<span data-ai-policy="${esc(id||'')}" ${id?`aria-label="政策${esc(id)} ${esc(policies[Number(id)-1]||id)}"`:'aria-label="政策の指定なし"'}>${id?esc(policies[Number(id)-1]||id):''}</span>`;}).join('')}</div><section class="ai-card-bonus" aria-label="${d.extraCheck?'追加チェック':'最初のアクションのボーナス'}">${d.extraCheck?'<small>追加チェック</small>':''}<p>${S.text(bonus)}</p>${d.bonusLegitimacy?`<span class="ai-card-legitimacy">${S.icon('legitimacy')}</span>`:''}</section><section class="ai-card-special${action==='SA'?' selected':''}" aria-label="特殊アクション"><h4>特殊アクション</h4><p>${S.text(special)}</p>${d.specialLegitimacy?`<span class="ai-card-legitimacy">${S.icon('legitimacy')}</span>`:''}</section><footer class="ai-card-footer"><span class="ai-card-influence" role="img" aria-label="影響力記号 ${Number(d.influenceIcons||0)}個">${Array.from({length:Math.min(6,Number(d.influenceIcons||0))},()=>S.icon('influence')).join('')}</span><span class="ai-card-number">${esc(number)}</span></footer></article>`;
}
function latest(s){
 const owner=s.automaClass||'Working';if(s.card?.number)return {owner,number:String(s.card.number),card:s.card};
 if(root.WCA?.isSolo(s)){const turn=root.AutomaReport?.turns(s).at(-1);if(turn?.card)return {owner:s.automaClass,number:String(turn.card),action:turn.action?.event?.plan?.action||null};}
 for(let i=(s.log?.length||0)-1;i>=0;i--){const entry=s.log[i];if(entry.type==='setup')break;if(['start','drawCard'].includes(entry.type)){const number=entry.automaReport?.card||entry.note?.match(/AIカード\s*#(\d+)/)?.[1];if(number)return {owner:entry.automaReport?.owner||owner,number:String(number)};}}
 return null;
}
function close(){if(!dialog)return;dialog.close();dialog.remove();dialog=null;if(opener?.isConnected)opener.focus({preventScroll:true});opener=null;}
function open(owner,number,options={}){
 root.ScenePlayback?.finish();if(document.querySelector('#voteReviewDialog[open]'))return;
 close();const html=face(owner,number,options);if(!html)return;opener=document.activeElement;dialog=document.createElement('dialog');dialog.id='automaCardDialog';dialog.setAttribute('aria-label',`${owners[owner]||owner} AIカード #${number}`);dialog.innerHTML=`<header><span>${esc(owners[owner]||owner)} · AIカード #${esc(number)}</span><button type="button" aria-label="閉じる">×</button></header><div class="ai-card-dialog-body">${html}<details class="ai-card-key"><summary>アイコンの意味</summary>${(definition(owner,number,options.card)?.order||[]).map((id,i)=>`<div>${actionIcon(id)}<span>${i+1} · ${esc(actions[id]||id)}</span></div>`).join('')}<p>中央：最初のアクションのボーナス<br>下段：他の行動ができないときの特殊アクション<br>左下：投票の影響力記号</p></details>${source(owner,number)}</div>`;document.body.append(dialog);dialog.querySelector('header button').onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();close();});dialog.showModal();dialog.querySelector('header button').focus({preventScroll:true});
}
function render(s){
 document.getElementById('tableAutomaCard')?.remove();document.getElementById('soloAiCard')?.remove();if(!root.WCA?.isSolo(s))return;const item=latest(s);if(!item||!face(item.owner,item.number,item))return;
 const openCard=()=>open(item.owner,item.number,item),button=document.createElement('button');button.id='tableAutomaCard';button.type='button';button.setAttribute('aria-label',`${owners[item.owner]} AIカード #${item.number}を拡大`);button.innerHTML=face(item.owner,item.number,item);button.onclick=openCard;document.querySelector('#soloTabletop .table-middle')?.append(button);
 const quick=document.createElement('button');quick.id='soloAiCard';quick.type='button';quick.setAttribute('aria-label',`引いたAIカード #${item.number}を見る`);quick.innerHTML=`<svg viewBox="0 0 24 30" aria-hidden="true"><rect x="2" y="1" width="20" height="28" rx="2"/><path d="M6 7h12M6 12h12M6 17h12"/></svg><span>${esc(item.number)}</span>`;quick.onclick=openCard;document.getElementById('soloStageToolbar')?.prepend(quick);
}
root.AutomaCards={catalog,definition,face,latest,render,open,close,actions,policies};
})(globalThis);
