(function(root){
'use strict';
const $=id=>document.getElementById(id),mobile=()=>innerWidth<900;
let scene=null,observed=null,resize=null,queued=false,recordsOpen=false,lastStamp=null,positions={},footer=null,poolHome=null,selection='',mode='',focus='board',menu=null,menuLifted=[];
const panelViews={log:{button:'soloLogToggle',region:'gameLogRecent',label:'ログ'},hand:{button:'soloHandToggle',region:'playerHand',label:'手札'},reference:{button:'soloReferenceToggle',region:'soloReferenceContent',label:'国庫・貿易'}};
let panels={log:true,hand:true,reference:false};try{const saved=JSON.parse(localStorage.getItem('wca-solo-panels')||'null');for(const key of Object.keys(panelViews))if(typeof saved?.[key]==='boolean')panels[key]=saved[key];}catch{}
function syncPanels(){
 if(!scene)return;for(const [key,view]of Object.entries(panelViews)){const open=key==='reference'&&!mobile()||panels[key],button=$(view.button),region=$(view.region);scene.node.dataset[key+'Collapsed']=String(!open);if(region)region.hidden=!open;if(button){const label=view.label+(key==='hand'&&button.dataset.count?' '+button.dataset.count:'');button.textContent=label+' '+(open?'▾':'▸');button.setAttribute('aria-expanded',String(open));button.setAttribute('aria-label',view.label+'を'+(open?'収納':'再展開'));if(key==='reference')button.hidden=!mobile();}}
}
function togglePanel(key){if(!Object.hasOwn(panelViews,key))return;panels[key]=!panels[key];try{localStorage.setItem('wca-solo-panels',JSON.stringify(panels));}catch{}syncPanels();schedule();root.ScenePlayback?.layout();}
const restore=([node,marker])=>{if(marker.isConnected)marker.replaceWith(node);};
function move(node,to,list){if(!node)return;const marker=document.createComment('game scene home');node.before(marker);list.push([node,marker]);to.append(node);}
function closeMenu(){if(!menu)return;for(const item of menuLifted)restore(item);menuLifted=[];menu.close();menu.remove();menu=null;$('soloStageMenu')?.focus({preventScroll:true});}
function close(){
 root.ActionCardFace?.clearPreview();root.TableInfo?.close();closeMenu();observed?.disconnect();observed=null;if(resize)removeEventListener('resize',resize);resize=null;queued=false;
 if(!scene)return;
 positions=capture();if(poolHome){restore(poolHome);poolHome=null;}if(footer){restore(footer);footer=null;}
 for(const item of scene.lifted)restore(item);
 const undo=$('undo');if(undo&&scene.undo){undo.innerHTML=scene.undo.html;if(scene.undo.aria===null)undo.removeAttribute('aria-label');else undo.setAttribute('aria-label',scene.undo.aria);}
 scene.node.remove();scene=null;document.body.classList.remove('solo-stage','solo-records-open');
}
function capture(){const out={};for(const area of document.querySelectorAll('[data-table-stock][data-export-storage],[data-table-export-stock][data-export-storage]')){const r=rect(area);if(r.width&&r.height)out[area.dataset.exportStorage+':'+(area.dataset.tableStock||area.dataset.tableExportStock)]=r;}for(const [key,id] of [['play','tablePlayZone'],['market','tableDealCards'],['money','soloDock']])if($(id))out[key]=rect($(id));return out;}
function rect(node){const r=node.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height};}
function setFocus(value){if(scene&&focus!==value)$('soloStageBoard').scrollTop=0;focus=value;if(!scene)return;scene.node.dataset.focus=value;for(const b of scene.node.querySelectorAll('[data-stage-focus]'))b.setAttribute('aria-pressed',String(b.dataset.stageFocus===value));}
function syncFooter(table){
 let actions=table.querySelector('.table-build-actions');
 if(!actions){const button=table.querySelector('#tableVoteResolve,#tableVoteReveal,#tableBuildCancel');if(button){actions=document.createElement('div');actions.className='table-build-actions';button.before(actions);actions.append(button);}}
 if(actions){if(footer){footer[0].remove();footer[1].remove();footer=null;}const marker=document.createComment('scene action footer');actions.before(marker);footer=[actions,marker];$('soloStageConfirm').replaceChildren(actions);}
 const active=!!footer&&footer[1].isConnected;$('soloStageConfirm').hidden=!active;if($('soloTurnActions'))$('soloTurnActions').hidden=active;
 if(!active&&footer){footer[0].remove();footer=null;}
}
function layout(){
 queued=false;if(!scene||recordsOpen)return;const table=$('soloTabletop'),body=document.body;if(!table)return;
 const building=table.classList.contains('placing-company'),proposing=body.classList.contains('tabletop-proposing'),company=table.classList.contains('targeting-company')||body.classList.contains('tabletop-choosing')&&!!table.querySelector('.table-company-eligible'),center=['tabletop-election','tabletop-dealing','tabletop-exporting','tabletop-trading','tabletop-choosing'].some(c=>body.classList.contains(c))||!!table.querySelector('#tablePolling,.table-policy-prices,.working-food-choice,.middle-preparation-choice');
 const next=building?'build':proposing?'policy':company?'companies':center?'action':'idle';
 const reference=scene.node.querySelector('.scene-board-reference'),referenceHeight=!mobile()||scene.node.dataset.referenceCollapsed==='true'?reference?.offsetHeight||0:0,focusHeight=mobile()&&['build','policy','companies'].includes(next)?40:0;$('soloStageBoard').style.scrollPaddingTop=(referenceHeight+focusHeight+(mobile()?0:8))+'px';
 if(mode!==next){mode=next;scene.node.dataset.mode=mode;setFocus(['build','policy','companies'].includes(mode)?'board':'action');selection='';$('soloStageBoard').scrollTop=0;}
 const chosen=[...table.querySelectorAll('.table-company[aria-pressed=true],[data-table-market][aria-pressed=true],[data-table-policy][aria-pressed=true]:not(:disabled)')].map(n=>n.dataset.tableCompany||n.dataset.tableMarket||n.dataset.tablePolicy+':'+n.dataset.tablePosition).join('|');
 if(chosen!==selection){selection=chosen;const ready=table.querySelector('[data-staff-0],[data-wage-level],.table-draft-company')||[...document.querySelectorAll('#tableChoiceCommit,#tableTargetCommit,#tableProposalCommit')].some(b=>!b.disabled);if(chosen&&ready)setFocus('action');else if(!chosen&&['build','policy','companies'].includes(mode))setFocus('board');}
 if(building&&mobile()&&!poolHome){const pool=table.querySelector('.table-pool');if(pool){const marker=document.createComment('mobile worker source');pool.before(marker);poolHome=[pool,marker];$('tablePlayZone').append(pool);}}
 else if((!building||!mobile())&&poolHome){restore(poolHome);poolHome=null;}
 syncFooter(table);const targets=['build','policy','companies'].includes(mode);$('soloStageFocus').hidden=!mobile()||!targets;
 const compact=mode!=='idle';scene.node.classList.toggle('stage-acting',compact);scene.node.classList.toggle('stage-targets',targets);
 if(mobile()&&targets&&focus==='board'&&footer)scene.node.dataset.focus='board';
}
function schedule(){if(queued||!scene)return;queued=true;queueMicrotask(layout);}
function openMenu(){
 root.ScenePlayback?.finish();
 if(menu||!scene)return;menu=document.createElement('dialog');menu.id='soloSceneMenu';menu.setAttribute('aria-label','ゲームメニュー');menu.innerHTML='<button type="button" class="scene-menu-close" aria-label="閉じる">×</button><h2>HEGEMONY</h2><div class="scene-menu-buttons"><button data-scene-menu="board">盤面・政策</button><button data-scene-menu="automa">オートマの手番</button><button data-scene-menu="history">履歴</button><button data-scene-menu="display">表示設定</button><button data-scene-menu="save">保存・読込</button><button data-scene-menu="records">記録・補正</button><button data-scene-menu="new">新しいゲーム</button></div><div id="sceneMenuContent"></div>';document.body.append(menu);menu.querySelector('.scene-menu-close').onclick=closeMenu;menu.addEventListener('cancel',e=>{e.preventDefault();closeMenu();});
 for(const b of menu.querySelectorAll('[data-scene-menu]'))b.onclick=()=>{
  for(const item of menuLifted)restore(item);menuLifted=[];const content=$('sceneMenuContent');content.replaceChildren();
  const kind=b.dataset.sceneMenu;
  if(kind==='board'){closeMenu();$('soloOpenBoard')?.onclick?.();}
  else if(kind==='new'){closeMenu();$('newGame')?.click();}
  else if(kind==='records'){closeMenu();recordsOpen=true;document.body.classList.add('solo-records-open');$('tab-policy')?.click();$('soloStageBack').hidden=false;$('soloStageBack').focus({preventScroll:true});}
  else if(kind==='automa'){closeMenu();root.AutomaReportUi?.open();}
  else if(kind==='history'){const list=$('history')?.cloneNode(true);if(list){list.removeAttribute('id');content.append(list);}else content.textContent='履歴はありません';}
  else if(kind==='display'){const section=$('soloDisplaySettings');move(section,content,menuLifted);if(section?.querySelector('details'))section.querySelector('details').open=true;}
  else if(kind==='save'){content.innerHTML='<div class="scene-menu-buttons"><button id="sceneExport">JSONを保存</button><button id="sceneImport">JSONを読み込む</button></div>';$('sceneExport').onclick=()=>$('export').click();$('sceneImport').onclick=()=>$('import').click();}
 };
 menu.showModal();menu.querySelector('.scene-menu-close').focus();
}
function render(s,before){
 if(!root.WCA.isSolo(s)){recordsOpen=false;lastStamp=null;return;}
 const table=$('soloTabletop'),hand=$('playerHand'),dock=$('soloDock');if(!table||!hand||!dock)return;
 const node=document.createElement('section');node.id='soloStage';node.dataset.player=root.WCA.humanClass(s);node.setAttribute('aria-label','ヘゲモニーのゲーム画面');node.classList.toggle('stage-demonstration',!!s.records.common.tokens?.demonstration);node.dataset.mode='idle';node.dataset.focus='board';
 node.innerHTML=`<header class="solo-stage-top"><span class="solo-stage-brand">HEGEMONY <small>SOLO</small></span><span class="solo-stage-round" aria-label="ラウンド${s.round} 手番${s.turn}">${s.round}<small>/5</small><span> · ${s.turn}/5手番</span></span><div id="soloStageToolbar"></div><button type="button" id="soloStageMenu" aria-label="ゲームメニュー">☰</button></header><nav id="soloStageFocus" aria-label="選択する場所" hidden><button type="button" data-stage-focus="board" aria-controls="soloTabletop">盤面</button><button type="button" data-stage-focus="action" aria-controls="tablePlayZone">選択内容</button></nav><div id="soloStageBoard" class="solo-stage-board" role="region" aria-label="盤面"></div><aside id="soloStageRail"><div id="soloStageResources"></div><div id="soloStageFeedback" aria-live="polite"></div></aside><div id="soloStageHand" class="solo-stage-hand" aria-label="手札"><button type="button" id="soloHandToggle" aria-controls="playerHand" aria-expanded="true"></button></div><section id="soloTurnActions" aria-label="手番の操作"><div class="solo-action-heading"><span id="soloMainActionStatus"></span><span>手番の操作</span></div></section><div id="soloStageConfirm" hidden></div><button type="button" id="soloStageBack" hidden>ゲームに戻る</button><div id="soloStageMotion" aria-hidden="true"></div>`;
 scene={node,lifted:[],undo:null};document.body.append(node);document.body.classList.add('solo-stage');mode='';selection='';
 const undo=$('undo');if(undo){scene.undo={html:undo.innerHTML,aria:undo.getAttribute('aria-label')};undo.textContent='↶';undo.setAttribute('aria-label','ひとつ戻す');undo.title='ひとつ戻す';}
 move(document.querySelector('.toolbar'),$('soloStageToolbar'),scene.lifted);move(table,$('soloStageBoard'),scene.lifted);move(hand,$('soloStageHand'),scene.lifted);move(dock,$('soloStageResources'),scene.lifted);move($('error'),node,scene.lifted);
 if($('soloResume')){const issue=document.createElement('div');issue.id='soloStageIssue';issue.setAttribute('role','status');const text=document.createElement('p');text.textContent=$('soloProgress').querySelector('p')?.textContent||'自動進行を確認してください';issue.append(text);node.append(issue);move($('soloResume'),issue,scene.lifted);}
 const feedback=$('tableActionReceipt')||$('tableDealReceipt')||$('tableExportReceipt')||$('tableVoteResult');if(feedback)move(feedback,$('soloStageFeedback'),scene.lifted);
 table.addEventListener('click',event=>{if(!event.target.closest('.table-company-eligible,[data-table-market]:not(:disabled),[data-table-policy]:not(:disabled)'))return;queueMicrotask(()=>{if(!scene)return;const ready=table.querySelector('[data-staff-0],[data-wage-level],.table-draft-company')||[...document.querySelectorAll('#tableChoiceCommit,#tableTargetCommit,#tableProposalCommit')].some(b=>!b.disabled);if(ready)setFocus('action');});});
 $('soloStageMenu').onclick=openMenu;for(const b of node.querySelectorAll('[data-stage-focus]'))b.onclick=()=>setFocus(b.dataset.stageFocus);
 $('soloStageBack').onclick=()=>{recordsOpen=false;document.body.classList.remove('solo-records-open');$('soloStageBack').hidden=true;$('tab-turn')?.click();schedule();$('soloStageMenu').focus({preventScroll:true});};
 if(recordsOpen){document.body.classList.add('solo-records-open');$('soloStageBack').hidden=false;}
 const actions=document.querySelector('.solo-dock-actions');move(actions,$('soloTurnActions'),scene.lifted);const activeTurn=s.phase==='player',used=s.playerFreeAction,repeat=used?.action==='SWAP',blocked=!!s.pendingPlayerCard||!!s.priceAdjustment||!!s.voteReview,status=!activeTurn?'手番外':blocked?'選択待ち':repeat?'入れ替え継続可':used?'使用済み':'使用可能 · 1回';$('soloMainActionStatus').textContent=!activeTurn?'手番外':s.pendingPlayerCard?'効果の選択中':s.playerCards.used?'メイン完了':'メイン未実行';
 if($('tableFree')){const b=$('tableFree');b.classList.remove('quiet');b.dataset.freeState=!activeTurn||blocked?'waiting':repeat?'repeat':used?'used':'ready';b.innerHTML='<span class="solo-free-symbol" aria-hidden="true">✦</span><span><b>フリーアクション</b><small>'+status+'</small></span>';b.disabled=b.disabled||!activeTurn||blocked||!!used&&!repeat;}
 if($('playerEnd')){const end=$('playerEnd');end.disabled=end.disabled||!s.playerCards.used||!!s.pendingPlayerCard;end.innerHTML='<strong>手番終了</strong><small>'+(s.playerCards.used?'メイン完了':'メイン未実行')+'</small>';}
 root.ActionCardFace?.bindPreview(s,node);if(s.records.common.tokens?.demonstration){const badge=document.createElement('span');badge.className='scene-demo-badge';badge.innerHTML=root.CompanyCards.unrestToken('demonstration')+'<span class="visually-hidden">デモ発生中</span>';badge.setAttribute('role','status');node.querySelector('.solo-stage-top').append(badge);}
 root.TableInfo?.render(s,node,table);const reference=document.createElement('div');reference.className='scene-board-reference';reference.innerHTML='<button type="button" id="soloReferenceToggle" aria-controls="soloReferenceContent" aria-expanded="false" hidden>国庫・貿易 ▸</button><div id="soloReferenceContent" class="scene-board-reference-content"></div>';$('soloStageBoard').prepend(reference);$('soloReferenceToggle').onclick=()=>togglePanel('reference');move(table.querySelector('.table-state-supply'),$('soloReferenceContent'),scene.lifted);const trades=document.createElement('div');trades.className='scene-trade-reference';trades.setAttribute('aria-label','輸出と商取引');$('soloReferenceContent').append(trades);move(table.querySelector('.table-export-mini'),trades,scene.lifted);if(!document.body.classList.contains('tabletop-dealing'))move(table.querySelector('#tableDealCards'),trades,scene.lifted);$('soloHandToggle').dataset.count=String(s.playerCards.classes[root.WCA.humanClass(s)].hand.length);$('soloHandToggle').onclick=()=>togglePanel('hand');syncPanels();
 if(s.phase==='finished')finalScene(s);
 observed=new MutationObserver(schedule);observed.observe(table,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-pressed','disabled','hidden']});observed.observe(document.body,{attributes:true,attributeFilter:['class']});resize=()=>{syncPanels();schedule();};addEventListener('resize',resize);layout();
 const stamp=value=>value?.log.at(-1)?.at+'|'+value?.log.length,nextStamp=stamp(s);if(lastStamp!==null&&stamp(before)===lastStamp&&before?.log.length<s.log.length){const rendered=scene;requestAnimationFrame(()=>{if(scene===rendered)animate(s,before);});}lastStamp=nextStamp;
}
function finalScene(s){
 scene.node.classList.add('stage-finished');const box=document.createElement('section');box.id='soloFinalScene';box.setAttribute('aria-label','ゲームの結果');box.innerHTML='<span class="scene-final-label">GAME OVER</span><h2></h2>';
 box.querySelector('h2').textContent=$('flow').querySelector('h2')?.textContent||'ゲーム終了';const scores=$('flow').querySelector('.final-score-grid');if(scores)box.append(scores.cloneNode(true));const next=document.createElement('button');next.textContent='新しいゲーム';next.onclick=()=>$('newGame')?.click();box.append(next);$('soloStageBoard').append(box);
 const fallback=scene.node.querySelector('.solo-dock-actions>button:last-child');if(fallback&&!fallback.id){fallback.textContent='結果を見る';fallback.onclick=()=>{box.tabIndex=-1;box.focus({preventScroll:true});};}
}
function animate(s,before){
 if(root.ScenePlayback)return;
 if(!scene||recordsOpen||document.body.dataset.soloMotion==='instant'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const table=$('soloTabletop'),b=before.records,a=s.records;if(!b||!a)return;
 for(const tile of table.querySelectorAll('[data-table-company]')){const id=tile.dataset.tableCompany,old=b.companies[id],next=a.companies[id];if(!old||JSON.stringify(old)===JSON.stringify(next))continue;tile.classList.add('stage-changed');for(let i=0;i<next.slots.length;i++)if(JSON.stringify(next.slots[i])!==JSON.stringify(old.slots[i]))tile.querySelectorAll('.table-worker')[i]?.classList.add('stage-worker-arrived');}
 for(const id of Object.keys(s.positions))if(before.positions[id]!==s.positions[id]){const token=table.querySelector(`[data-policy-track="${id}"] .policy-token`);if(token){token.style.setProperty('--stage-policy-shift',(before.positions[id].charCodeAt(0)-s.positions[id].charCodeAt(0))*24+'px');token.classList.add('stage-policy-arrived');}}
 const bv=b.personal.Capitalist.values,av=a.personal.Capitalist.values,manual=s.log.slice(before.log.length).find(l=>!l.event?.automatic),exported=manual?.type==='playerExport',purchased=manual?.type==='playerPurchase',trade=manual?.type==='playerCardEffect'&&s.lastPlayerCard?.tradeEffect?.type==='foreignPartner';
 for(const area of table.querySelectorAll('[data-table-stock][data-export-storage]')){const key=area.dataset.tableStock,storage=area.dataset.exportStorage,field=storage==='regular'?key:key==='food'?'freeTradeFood':'freeTradeLuxury',difference=av[field]-bv[field];if(!difference)continue;area.classList.add('stage-resource-changed');const destination=rect(area),old=positions[storage+':'+key]||destination;
  if(exported&&difference<0)fly(key,old,rect($('tablePlayZone')),Math.abs(difference));else if((purchased||trade)&&difference>0)fly(key,positions.market||positions.play||destination,destination,difference);
  else if(difference<0&&a.personal.Working.values[key]>b.personal.Working.values[key])fly(key,old,rect(table.querySelector('.working-score')),Math.min(-difference,a.personal.Working.values[key]-b.personal.Working.values[key]));
  else if(difference>0&&s.log.slice(before.log.length).some(l=>l.type==='productionProduce') ){const producer=[...table.querySelectorAll('[data-table-company]')].find(n=>root.PlayerCards.companyDefinition(s.records,n.dataset.tableCompany)?.production.resource===key&&n.dataset.owner==='Capitalist');if(producer)fly(key,rect(producer),destination,difference);}
 }
 const money=av.revenue-bv.revenue;if(money&&$('soloDock')){$('soloDock').querySelector('[data-solo-pocket=revenue]')?.classList.add('stage-resource-changed');}
}
function fly(key,from,to,quantity){
 if(!scene||!from||!to||from.width===0||to.width===0)return;const layer=$('soloStageMotion');for(let i=0;i<Math.min(4,quantity);i++){const cube=document.createElement('span');cube.className='stage-flying-goods';cube.innerHTML=root.GameSymbols.token(key);cube.dataset.goods=key;cube.style.left=from.x+i*3+'px';cube.style.top=from.y-i*3+'px';cube.style.setProperty('--flight-x',to.x-from.x+'px');cube.style.setProperty('--flight-y',to.y-from.y+'px');cube.style.animationDelay=i*35+'ms';cube.addEventListener('animationend',()=>cube.remove());layer.append(cube);} }
root.TableStage={close,render,togglePanel,syncPanels};
})(globalThis);
