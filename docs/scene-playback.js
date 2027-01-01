(function(root){
'use strict';
const M=root.SceneMotionModel,S=root.GameSymbols,$=id=>document.getElementById(id),esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const names={Working:'労働者',Capitalist:'資本家',State:'公共',Foreign:'海外市場',Supply:'サプライ',Production:'生産',System:'ラウンド'},moneyKeys=['cash','revenue','capital'];
let active=null,serial=0;
const copy=x=>JSON.parse(JSON.stringify(x)),ownerValue=(view,owner,key)=>Number(view.records.personal[owner]?.values?.[key]||0);
function geometry(){const out={};for(const el of document.querySelectorAll('[data-table-company],[data-table-market],[data-table-deal],.hand-choice')){const key=el.dataset.tableCompany||el.dataset.tableMarket||(el.dataset.tableDeal!==undefined?'deal:'+el.dataset.tableDeal:el.querySelector('input')?.value);const r=el.getBoundingClientRect();if(r.width&&r.height)out[key]={x:r.x+r.width/2,y:r.y+r.height/2,width:r.width,height:r.height};}return out;}
function rect(el){if(!el)return null;const r=el.getBoundingClientRect();if(r.width<1||r.height<1||r.bottom<54||r.top>innerHeight-54||r.right<0||r.left>innerWidth)return null;return {x:Math.max(18,Math.min(innerWidth-18,r.x+r.width/2)),y:Math.max(65,Math.min(innerHeight-65,r.y+r.height/2)),width:r.width,height:r.height};}
const find=(selector,key,value)=>[...document.querySelectorAll(selector)].find(n=>n.dataset[key]===value);
function bank(run,owner){return run.wallets[owner]??M.wallet(run.view,owner);}
function actorHtml(run,owner){
 const v=run.view,w=v.records.personal[owner]?.values||{},external=!w||!v.records.personal[owner],level=owner==='Working'?Number(w.prosperity||0):Number(w.wealth||0),max=owner==='Working'?10:Math.max(1,root.WCARecords.wealthThresholds.length);
 return `<section class="scene-actor ${run.receiving===owner?'scene-receiving':''}" data-motion-owner="${esc(owner)}"><header><span>${esc(names[owner]||owner)}</span><b data-motion-wallet="${esc(owner)}">${external?S.icon('vardis'):S.money(bank(run,owner))}</b></header><div class="scene-actor-goods">${M.goods.filter(key=>owner==='Foreign'?['food','luxury'].includes(key):owner==='State'?['health','education','influence'].includes(key)||M.value(v,owner,key)>0:true).map(key=>`<div data-motion-goods="${esc(owner+'.'+key)}">${S.icon(key)}<b>${external?'∞':M.value(v,owner,key)+(owner==='Capitalist'&&['food','luxury'].includes(key)?M.value(v,owner,key,'freeTrade'):0)}</b><span class="scene-pile" data-goods="${key}">${root.TableExports.cubes(key,external?3:Math.min(5,M.value(v,owner,key)))}</span></div>`).join('')}</div>${owner==='State'?`<footer class="scene-state-footer"><span>国庫</span><span>貸付金 ${w.loans||0}</span></footer>`:!external?`<footer><span class="scene-actor-pool" data-motion-pool="${owner}">${owner==='Working'?root.CompanyCards.meeple('Working','Gray',false):'貸付金'}<b>${owner==='Working'?Object.values(v.records.common.unemployed.Working).reduce((n,x)=>n+Number(x||0),0):w.loans||0}</b></span><span class="scene-track" data-motion-progress="${owner}"><i style="--progress:${Math.min(100,level/max*100)}%"></i><b>${owner==='Working'?'繁栄':'富'} ${level}</b></span><span data-motion-score="${owner}">${S.icon('vp',w.vp||0)}</span></footer>`:''}</section>`;
}
function actors(run,owners){
 if(run.closed)return;
 run.owners=[...new Set(owners.filter(Boolean))].sort((a,b)=>['Capitalist','State','Foreign','Supply','Working'].indexOf(a)-['Capitalist','State','Foreign','Supply','Working'].indexOf(b));if(!run.owners.length)run.owners=['Working'];if(run.owners.length>2)run.owners=run.owners.slice(0,2);
 run.actors.innerHTML=run.owners.map(owner=>actorHtml(run,owner)).join('');run.actors.classList.toggle('one-actor',run.owners.length===1);
}
function updateActors(run){actors(run,run.owners);}
function companyElement(id){return find('#soloTabletop [data-table-company]','tableCompany',id);}
function makeGhosts(run){for(const frame of run.frames)for(const id of frame.removedCompanies){if(companyElement(id))continue;const def=root.PlayerCards.companyDefinition(frame.before.records,id),el=document.createElement('article');el.className='table-company scene-ghost-company';el.dataset.tableCompany=id;el.innerHTML=root.CompanyCards.face(frame.before,def,{owned:true,eager:true});document.querySelector('#soloTabletop .table-enterprises')?.append(el);run.ghosts.push(el);}}
function paint(run,view,{cards=true,force=false}={}){
 if(run.closed&&!force||!run.stage.isConnected)return;
 const round=run.stage.querySelector('.solo-stage-round');if(round)round.innerHTML=`${view.round}<small>/5</small><span> · ${view.turn}/5手番</span>`;
 for(const node of run.stage.querySelectorAll('[data-solo-pocket]')){const key=node.dataset.soloPocket,n=ownerValue(view,'Capitalist',key);node.innerHTML=moneyKeys.includes(key)?S.money(n):String(n);}
 for(const node of run.stage.querySelectorAll('[data-scene-value]')){const [owner,key]=node.dataset.sceneValue.split('.'),n=ownerValue(view,owner,key);node.innerHTML=moneyKeys.includes(key)?S.money(n):key==='vp'?S.icon('vp',n):String(n);}
 for(const owner of ['Capitalist','Working']){const node=run.stage.querySelector(owner==='Capitalist'?'.capital-score':'.working-score');if(node)node.innerHTML=(owner==='Capitalist'?'資本家 ':'')+S.icon('vp',ownerValue(view,owner,'vp'))+(owner==='Working'?' 労働者':'');}
 for(const node of run.stage.querySelectorAll('[data-scene-public]'))node.textContent=String(M.value(view,'State',node.dataset.scenePublic));
 for(const pile of run.stage.querySelectorAll('[data-table-stock][data-export-storage]')){const key=pile.dataset.tableStock,n=M.value(view,'Capitalist',key,pile.dataset.exportStorage);const b=pile.querySelector('.table-stock-name>b');if(b)b.textContent=String(n);const cubes=pile.querySelector('.table-stock-pieces');if(cubes)cubes.innerHTML=root.TableExports.cubes(key,n);}
 for(const track of run.stage.querySelectorAll('[data-policy-track]'))for(const button of track.querySelectorAll('[data-table-position]'))button.classList.toggle('policy-token',button.dataset.tablePosition===view.positions[track.dataset.policyTrack]);
 if(cards)for(const tile of run.stage.querySelectorAll('[data-table-company]')){const id=tile.dataset.tableCompany,c=view.records.companies[id],face=tile.querySelector('.company-card-face');tile.classList.toggle('scene-future-card',!c||c.status!=='built');if(c?.status==='built'&&face){const def=root.PlayerCards.companyDefinition(view.records,id);const template=document.createElement('template');template.innerHTML=root.CompanyCards.face(view,def,{owned:true,live:true,eager:true});const oldImage=face.querySelector('.company-photo img'),newImage=template.content.querySelector('.company-photo img');if(oldImage&&newImage&&oldImage.getAttribute('src')===newImage.getAttribute('src'))newImage.replaceWith(oldImage);face.replaceWith(template.content);tile.classList.toggle('stopped',c.operating!=='yes');tile.classList.toggle('operating',c.operating==='yes');}}
 const pool=run.stage.querySelector('#tableWorkerPool');if(pool&&!pool.querySelector('button'))pool.innerHTML=Object.entries(view.records.common.unemployed.Working).map(([skill,n])=>`<span>${root.CompanyCards.meeple('Working',skill,false)}<b>${n}</b></span>`).join('');
}
function point(run,endpoint){
 if(endpoint.id){const company=companyElement(endpoint.id);if(company){const slots=company.querySelectorAll('.company-worker-slot');const found=rect(endpoint.index===undefined?company:slots[endpoint.index])||rect(company);if(found)return found;}}
 const owner=endpoint.owner==='Production'?'Supply':endpoint.owner;
 if(endpoint.resource==='pool')return rect(run.actors.querySelector(`[data-motion-pool="${owner}"]`))||rect(run.actors.querySelector(`[data-motion-owner="${owner}"]`));
 if(endpoint.resource==='prosperity')return rect(run.actors.querySelector(`[data-motion-progress="${owner}"]`));
 if(endpoint.resource){const node=run.actors.querySelector(`[data-motion-goods="${owner+'.'+endpoint.resource}"]`);return rect(node)||rect(run.actors.querySelector(`[data-motion-owner="${owner}"]`));}
 return rect(run.actors.querySelector(`[data-motion-wallet="${owner}"]`))||rect(run.actors.querySelector(`[data-motion-owner="${owner}"]`));
}
function sleep(run,ms){return new Promise(resolve=>{if(run.closed)return resolve();const id=setTimeout(()=>{run.timers.delete(id);resolve();},ms);run.timers.set(id,resolve);});}
async function animate(run,node,keyframes,options){if(run.closed)return;if(run.reduced){keyframes=[{opacity:.35},{opacity:1}];options={...options,duration:Math.min(150,options.duration)};}const animation=node.animate(keyframes,options);run.animations.add(animation);try{await animation.finished;}catch{}finally{run.animations.delete(animation);}}
function pulse(run,node){if(!node||run.closed)return;animate(run,node,[{filter:'brightness(1)',transform:'scale(1)'},{filter:'brightness(1.5)',transform:'scale(1.07)'},{filter:'brightness(1)',transform:'scale(1)'}],{duration:run.reduced?120:360});}
function modifyGoods(run,point,amount){if(!M.owners.includes(point.owner)||!point.resource||point.resource==='prosperity')return;const r=run.view.records;let key=point.resource;if(point.owner==='Capitalist'&&point.storage==='freeTrade')key=key==='food'?'freeTradeFood':'freeTradeLuxury';const values=point.owner==='State'&&['health','education','influence'].includes(key)?r.common.values:r.personal[point.owner].values;values[key]=Math.max(0,Number(values[key]||0)+amount);}
function modifyMoney(run,owner,amount){if(M.owners.includes(owner)){run.wallets[owner]=bank(run,owner)+amount;if(owner!=='Capitalist')run.view.records.personal[owner].values.cash=run.wallets[owner];}}
async function flight(run,flow,{worker=null,kind=flow.kind}={}){
 if(run.closed||!flow.quantity)return;
 const from=point(run,flow.from),to=point(run,flow.to);if(!from||!to)return;
 const token=document.createElement('span');token.className='scene-transfer scene-transfer-'+kind;token.dataset.motionKind=kind;token.dataset.motionFrom=flow.from.owner;token.dataset.motionTo=flow.to.owner;token.dataset.motionQuantity=String(flow.quantity);
 token.innerHTML=worker?root.CompanyCards.meeple('Working',worker.skill,false)+(flow.quantity>1?'<b>×'+flow.quantity+'</b>':''):kind==='money'?`<i></i><i></i><b>${S.money(flow.quantity)}</b>`:`<span class="scene-cargo" data-goods="${flow.resource||flow.from.resource}">${root.TableExports.cubes(flow.resource||flow.from.resource,Math.min(4,flow.quantity))}</span><b>×${flow.quantity}</b>`;
 token.style.left=from.x+'px';token.style.top=from.y+'px';run.layer.append(token);
 run.receiving=flow.to.owner;
 const targetNode=flow.to.id?companyElement(flow.to.id):run.actors.querySelector(`[data-motion-owner="${flow.to.owner}"]`);targetNode?.classList.add('scene-receiving');
 if(kind==='money')modifyMoney(run,flow.from.owner,-flow.quantity);else if(!worker)modifyGoods(run,flow.from,-flow.quantity);updateActors(run);
 const dx=to.x-from.x,dy=to.y-from.y,duration=run.reduced?120:520;
 await animate(run,token,run.reduced?[{opacity:0},{opacity:1,offset:.3},{opacity:0}]:[{transform:'translate(-50%,-50%) scale(.8) rotate(-8deg)',opacity:0},{transform:`translate(calc(-50% + ${dx*.48}px),calc(-50% + ${dy*.48-32}px)) scale(1.12) rotate(4deg)`,opacity:1,offset:.5},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.82) rotate(0deg)`,opacity:1}],{duration,easing:'cubic-bezier(.2,.65,.3,1)',fill:'forwards'});
 token.remove();targetNode?.classList.remove('scene-receiving');if(run.closed)return;
 run.receiving=null;
 if(kind==='money')modifyMoney(run,flow.to.owner,flow.quantity);else if(!worker)modifyGoods(run,flow.to,flow.quantity);updateActors(run);paint(run,run.view,{cards:false});pulse(run,flow.to.id?companyElement(flow.to.id):run.actors.querySelector(`[data-motion-owner="${flow.to.owner}"]`));
}
function spotlight(run,id){const el=companyElement(id);if(!el)return;el.scrollIntoView({block:'center',inline:'nearest',behavior:'auto'});el.classList.add('scene-spotlight');run.spots.add(el);}
async function card(run,step,frame){
 const token=document.createElement('div');token.className='scene-card-reveal';
 if(step.kind==='ai-card'){token.classList.add('scene-ai-card');token.innerHTML=`<span>HEGEMONY</span><b>労働者</b>${root.CompanyCards.meeple('Working','Gray',false)}<strong>#${esc(step.number)}</strong>`;}
 else if(step.kind==='hand-card'){token.classList.add('playing-card');token.innerHTML=root.Tabletop.cardFace(root.PlayerCards.card('Capitalist',step.uid),step.uid);}
 else{const d=root.PlayerCards.companyDefinition(frame.after.records,step.id),empty=copy(frame.after);empty.records.companies[step.id].slots.forEach(x=>{x.owner='empty';x.committed=false;});empty.records.companies[step.id].operating='no';token.innerHTML=root.CompanyCards.face(empty,d,{owned:true,eager:true});spotlight(run,step.id);}
 run.layer.append(token);const board=rect($('soloStageBoard')),to=step.id?rect(companyElement(step.id)):board,from=run.geometry[step.id||step.uid]||{x:board.x-40,y:board.y+45};token.style.left=from.x+'px';token.style.top=from.y+'px';
 const dx=(to?.x||board.x)-from.x,dy=(to?.y||board.y)-from.y;
 await animate(run,token,run.reduced?[{opacity:0},{opacity:1},{opacity:0}]:[{transform:'translate(-50%,-50%) rotateY(90deg) rotate(-8deg) scale(.5)',opacity:0},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotateY(0deg) rotate(2deg) scale(1)`,opacity:1,offset:.55},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotateY(0deg) rotate(0deg) scale(.85)`,opacity:0}],{duration:run.reduced?150:700,easing:'ease-out',fill:'forwards'});token.remove();
 if(step.id){const c=copy(frame.after.records.companies[step.id]);c.slots=c.slots.map(x=>({owner:'empty',skill:x.skill,committed:false}));c.operating=c.slots.length?'no':'yes';run.view.records.companies[step.id]=c;paint(run,run.view);}
}
async function perform(run,step,frame){
 run.stage.dataset.sceneStep=step.kind;run.status.textContent=step.label||frame.title;run.progress.style.setProperty('--step',String((run.done+1)/run.total*100)+'%');
 if(['ai-card','hand-card','company-card'].includes(step.kind)){actors(run,[frame.actor]);return card(run,step,frame);}
 if(step.kind==='exchange'){
  actors(run,[step.from.owner,step.to.owner]);await flight(run,{...step,kind:'goods'});
  for(const payment of step.payments){if(run.closed)break;actors(run,[payment.from.owner,payment.to.owner]);await flight(run,{...payment,kind:'money'});}return;
 }
 if(step.kind==='money'||step.kind==='goods'||step.kind==='use'){
  actors(run,[step.from.owner==='Production'?'Supply':step.from.owner,step.to.owner]);if(step.from.id)spotlight(run,step.from.id);return flight(run,step.kind==='use'?{...step,kind:'goods'}:step);
 }
 if(step.kind==='worker'){
  actors(run,['Working']);if(step.to.id)spotlight(run,step.to.id);else if(step.from.id)spotlight(run,step.from.id);
  if(!step.from.id&&step.from.resource==='pool'){const pool=run.view.records.common.unemployed.Working;pool[step.slot.skill]=Math.max(0,pool[step.slot.skill]-1);updateActors(run);}
  await flight(run,{...step,kind:'worker'},{worker:step.slot,kind:'worker'});if(run.closed)return;
  if(step.from.id){const old=run.view.records.companies[step.from.id]?.slots[step.from.index];if(old)Object.assign(old,{owner:'empty',committed:false});}
  if(step.to.id)run.view.records.companies[step.to.id].slots[step.to.index]={...step.slot};else if(step.to.resource==='pool')run.view.records.common.unemployed.Working[step.slot.skill]++;updateActors(run);
  paint(run,run.view);const target=step.to.id?companyElement(step.to.id)?.querySelectorAll('.company-worker-slot')[step.to.index]:null;pulse(run,target);return;
 }
 if(step.kind==='skill'){actors(run,['Working']);if(step.id)spotlight(run,step.id);const token=document.createElement('div');token.className='scene-skill-piece';token.innerHTML=root.CompanyCards.meeple('Working',step.before.skill,step.before.committed);run.actors.append(token);await animate(run,token,[{transform:'scale(.8) rotateY(0deg)'},{transform:'scale(1.3) rotateY(90deg)'}],{duration:run.reduced?80:230,fill:'forwards'});token.innerHTML=root.CompanyCards.meeple('Working',step.after.skill,step.after.committed);await animate(run,token,[{transform:'scale(1.3) rotateY(90deg)'},{transform:'scale(1) rotateY(0deg)'}],{duration:run.reduced?80:230,fill:'forwards'});token.remove();if(step.id)run.view.records.companies[step.id].slots[step.index]={...step.after};else run.view.records.common.unemployed.Working={...frame.after.records.common.unemployed.Working};paint(run,run.view);updateActors(run);return;}
 if(step.kind==='posture'){spotlight(run,step.id);run.view.records.companies[step.id].slots[step.index]={...step.after};paint(run,run.view);pulse(run,companyElement(step.id)?.querySelectorAll('.company-worker-slot')[step.index]);return sleep(run,run.reduced?50:180);}
 if(step.kind==='benefit'){
  if(step.population>0&&step.owner==='Working'){actors(run,['Supply','Working']);await flight(run,{kind:'worker',from:{owner:'Supply',resource:'pool'},to:{owner:'Working',resource:'pool'},quantity:step.population},{worker:{skill:'Gray'},kind:'worker'});run.view.records.common.unemployed.Working={...frame.after.records.common.unemployed.Working};}
  actors(run,[step.owner]);const old=run.actors.firstElementChild;const w=run.view.records.personal[step.owner]?.values;if(w)for(const key of ['vp','prosperity','wealth','workerCount','population'])if(frame.after.records.personal[step.owner]?.values[key]!==undefined)w[key]=frame.after.records.personal[step.owner].values[key];
  const track=old?.querySelector('.scene-track i'),next=step.owner==='Working'?ownerValue(frame.after,step.owner,'prosperity')/10:ownerValue(frame.after,step.owner,'wealth')/Math.max(1,root.WCARecords.wealthThresholds.length);
  if(track)track.style.setProperty('--progress',Math.min(100,next*100)+'%');
  const burst=document.createElement('div');burst.className='scene-benefit-burst';burst.innerHTML=(step.votes?S.icon('vp',(step.votes>0?'＋':'')+step.votes):'')+(step.population>0?root.CompanyCards.meeple('Working','Gray',false)+' ＋'+step.population:'');run.actors.append(burst);pulse(run,old);await sleep(run,run.reduced?80:430);burst.remove();updateActors(run);paint(run,run.view,{cards:false});return;
 }
 if(step.kind==='wage'){actors(run,['Capitalist']);spotlight(run,step.id);const company=companyElement(step.id),from=rect(company?.querySelector(`[data-company-wage="${step.from}"]`)),to=rect(company?.querySelector(`[data-company-wage="${step.to}"]`));if(from&&to){const cube=document.createElement('i');cube.className='scene-policy-cube';cube.style.background=({L1:'#087ba7',L2:'#f7c82e',L3:'#d92748'})[step.to];cube.style.left=from.x+'px';cube.style.top=from.y+'px';run.layer.append(cube);await animate(run,cube,[{transform:'translate(-50%,-50%) scale(1.2)'},{transform:`translate(calc(-50% + ${to.x-from.x}px),calc(-50% + ${to.y-from.y}px)) scale(.65)`}],{duration:run.reduced?100:360,fill:'forwards'});cube.remove();}run.view.records.companies[step.id].wage=step.to;paint(run,run.view);return;}
 if(step.kind==='policy'||step.kind==='proposal'){
  actors(run,[step.owner||'Working']);const id=String(step.id),target=[...run.stage.querySelectorAll('[data-table-policy]')].find(n=>n.dataset.tablePolicy===id&&n.dataset.tablePosition===(step.to||step.target));const from=step.kind==='policy'?[...run.stage.querySelectorAll('[data-table-policy]')].find(n=>n.dataset.tablePolicy===id&&n.dataset.tablePosition===step.from):run.actors.firstElementChild;
  const a=rect(from),b=rect(target);if(a&&b){const cube=document.createElement('i');cube.className='scene-policy-cube';cube.textContent=step.kind==='proposal'?'▰':'';cube.style.left=a.x+'px';cube.style.top=a.y+'px';run.layer.append(cube);await animate(run,cube,[{transform:'translate(-50%,-50%)'},{transform:`translate(calc(-50% + ${b.x-a.x}px),calc(-50% + ${b.y-a.y}px))`}],{duration:run.reduced?100:420,fill:'forwards'});cube.remove();pulse(run,target);}if(step.kind==='policy'){run.view.positions[id]=step.to;paint(run,run.view,{cards:false});}return;
 }
 if(step.kind==='strike'||step.kind==='company-sell'){spotlight(run,step.id);const el=companyElement(step.id);if(el){if(step.kind==='strike'){const badge=document.createElement('b');badge.className='scene-strike-token';badge.textContent='✊';el.append(badge);await animate(run,badge,[{transform:'translateY(-55px) scale(1.5)',opacity:0},{transform:'translateY(0) scale(1)',opacity:1}],{duration:run.reduced?100:400});badge.remove();}else{await animate(run,el,[{opacity:1,transform:'scale(1)'},{opacity:0,transform:'translateY(60px) rotate(15deg) scale(.7)'}],{duration:run.reduced?100:400});if(!run.closed)el.classList.add('scene-future-card');}}return;}
 if(['votes','reveal-votes','union','demonstration'].includes(step.kind)){actors(run,[step.owner||'Working']);const token=document.createElement('div');token.className='scene-table-tokens';token.innerHTML=step.kind==='reveal-votes'?Object.entries(step.cubes).flatMap(([owner,n])=>Array.from({length:n},()=>`<i class="scene-vote-cube" data-owner="${owner}"></i>`)).join(''):step.kind==='votes'?Array.from({length:Math.min(5,step.quantity)},()=>`<i class="scene-vote-cube" data-owner="${step.owner}"></i>`).join(''):`<b class="scene-round-token">${step.kind==='union'?'⚒':'✊'}</b>`;run.actors.append(token);await animate(run,token,[{opacity:0,transform:'translateY(-30px) scale(.7)'},{opacity:1,transform:'translateY(0) scale(1)'}],{duration:run.reduced?100:430,fill:'forwards'});await sleep(run,run.reduced?40:120);token.remove();}
}
function end(run,{restore=true}={}){
 if(run.closed)return;run.closed=true;for(const animation of run.animations)animation.cancel();for(const [id,resolve] of run.timers){clearTimeout(id);resolve();}run.timers.clear();
 if(restore&&run.stage.isConnected)paint(run,run.final,{force:true});
 for(const node of run.stage.querySelectorAll('.scene-strike-token'))node.remove();for(const node of run.ghosts)node.remove();for(const node of run.spots)node.classList.remove('scene-spotlight','scene-receiving');for(const node of run.stage.querySelectorAll('.scene-future-card'))node.classList.remove('scene-future-card');
 for(const [node,inert] of run.locked)node.inert=inert;
 if(restore)for(const node of run.dialogs)if(node.isConnected&&!node.open&&!document.querySelector('dialog[open]'))node.showModal();
 delete run.stage.dataset.scenePlaying;delete run.stage.dataset.sceneStep;run.stage.removeAttribute('aria-busy');run.layer.remove();run.actors.remove();run.bar.remove();if(active===run)active=null;run.resolve();
}
function cancel(options){if(active)end(active,options);}
function mode(){return document.body.dataset.soloMotion||'normal';}
function play(transitions,{geometry:oldGeometry={}}={}){
 cancel({restore:false});const stage=$('soloStage');if(!stage||mode()==='instant'||document.hidden)return Promise.resolve();
 let frames;try{frames=M.plan(transitions);}catch{return Promise.resolve();}if(!frames.length)return Promise.resolve();let resolve;const finished=new Promise(r=>resolve=r),run={id:++serial,stage,frames,final:transitions.at(-1).after,view:copy(frames[0].before),wallets:{},geometry:oldGeometry,owners:[],animations:new Set(),timers:new Map(),ghosts:[],spots:new Set(),locked:[],dialogs:[],closed:false,reduced:mode()==='reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches,done:0,total:frames.reduce((n,f)=>n+f.steps.length,0),resolve};
 active=run;run.layer=document.createElement('div');run.layer.id='sceneTransferLayer';run.layer.setAttribute('aria-hidden','true');run.actors=document.createElement('div');run.actors.id='sceneActorMats';run.actors.setAttribute('aria-hidden','true');run.bar=document.createElement('div');run.bar.id='scenePlaybackBar';run.bar.innerHTML='<span class="scene-playback-actor"></span><strong role="status" aria-live="polite"></strong><span class="scene-playback-progress"><i></i></span><button type="button" aria-label="演出をスキップ">▶▶</button>';run.status=run.bar.querySelector('strong');run.progress=run.bar.querySelector('.scene-playback-progress i');run.bar.querySelector('button').onclick=()=>end(run);
 stage.append(run.layer,run.actors,run.bar);stage.dataset.scenePlaying='true';stage.setAttribute('aria-busy','true');for(const id of ['soloStageBoard','soloStageHand','soloStageRail','soloStageConfirm']){const node=$(id);if(node){run.locked.push([node,node.inert]);node.inert=true;}}
 for(const node of document.querySelectorAll('dialog[open]')){run.dialogs.push(node);node.close();}
 makeGhosts(run);paint(run,run.view);actors(run,['Working']);
 (async()=>{for(const frame of frames){if(run.closed)break;run.view=copy(frame.before);run.wallets={};run.bar.querySelector('.scene-playback-actor').textContent=names[frame.actor]||'';paint(run,run.view);for(const step of frame.steps){if(run.closed)break;await perform(run,step,frame);run.done++;await sleep(run,run.reduced?20:75);}if(!run.closed){run.view=copy(frame.after);run.wallets={};paint(run,run.view);updateActors(run);await sleep(run,run.reduced?40:130);}}end(run);})().catch(()=>end(run));
 return finished;
}
addEventListener('resize',()=>cancel());document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});document.addEventListener('keydown',event=>{if(active&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();cancel();}},true);
root.ScenePlayback={play,cancel,finish:()=>cancel(),geometry,get active(){return !!active;}};
})(globalThis);
