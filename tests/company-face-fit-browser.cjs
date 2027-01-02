const {chromium}=require(process.argv[2]||'playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch({headless:true,executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 const p=await b.newPage({viewport:{width:1280,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto('http://127.0.0.1:4173');await p.locator('#setupWelcomeLater').click();await p.evaluate(()=>{state=E.reduce(E.initial(),{type:'setup',players:3,automaClass:'ThreeCapitalist',playMode:'solo',confirmed:true,managePlayerCards:true,randomSeed:82,middleSkill:'Blue',immigrationDeck:Object.keys(E.IMMIGRATION_CARD_DATA)});state.phase='player';history=[];render();persist();});
 const stable=await p.evaluate(()=>localStorage.getItem('wca-assistant-v4'));
 for(const viewport of [1280,390]){await p.setViewportSize({width:viewport,height:900});for(const width of [104,112,118,126,180,300])for(const posture of ['market','standing','lying']){
  const issues=await p.evaluate(({width,posture})=>{
   document.getElementById('faceFitAudit')?.remove();const host=document.createElement('section');host.id='faceFitAudit';host.className='table-market';host.style.cssText='position:fixed;inset:0;z-index:9999;background:#222;overflow:auto';host.innerHTML='<div style="display:flex;flex-wrap:wrap;gap:12px;padding:10px"></div>';document.getElementById('soloStage').append(host);
   const s=E.copy(state),defs=HegemonyCompanyDefinitions(s.records);
   for(const d of defs){const owned=posture!=='market';if(owned){const c=s.records.companies[d.id];c.status='built';c.operating='yes';c.wage='L2';c.slots=d.workers.map(req=>({owner:req.type==='MiddleClass'?'Middle':'Working',skill:req.color||'Gray',committed:posture==='lying'}));}const card=document.createElement('button');card.style.cssText=`width:${width}px;flex:none`;card.innerHTML=CompanyCards.face(s,d,{owned,eager:true});host.firstElementChild.append(card);}
   const failures=[],box=n=>n.getBoundingClientRect(),inside=(a,b)=>a.left>=b.left-.6&&a.right<=b.right+.6&&a.top>=b.top-.6&&a.bottom<=b.bottom+.6;
   for(const card of host.querySelectorAll('.company-card-face')){
    const id=card.dataset.companyFace,wage=card.querySelector('.company-wage-track'),wr=box(wage),cells=[...wage.querySelectorAll('[data-company-wage]')],panel=box(card.querySelector('.company-card-panel'));
    for(const cell of cells){if(!inside(box(cell),wr))failures.push([id,'wage frame outside row']);for(const child of cell.querySelectorAll(':scope>i,:scope>b,:scope>.game-symbol'))if(!inside(box(child),box(cell)))failures.push([id,'wage contents outside frame']);if(cell.scrollWidth>cell.clientWidth+1)failures.push([id,'wage overflow']);}
    if(cells.length){const rs=cells.map(box);if(Math.max(...rs.map(r=>r.top))-Math.min(...rs.map(r=>r.top))>.5||Math.max(...rs.map(r=>r.width))-Math.min(...rs.map(r=>r.width))>.5)failures.push([id,'unaligned wages']);}
    const labels=[...card.querySelectorAll('.company-worker-position>small')];for(let i=0;i<labels.length;i++){if(box(labels[i]).bottom>wr.top+.5)failures.push([id,'skill/wage overlap']);if(i&&box(labels[i]).left<box(labels[i-1]).right-.5)failures.push([id,'overlapping skill labels']);}
    const slots=[...card.querySelectorAll('.company-worker-slot')];for(let i=0;i<slots.length;i++){if(!inside(box(slots[i]),panel))failures.push([id,'slot outside worker panel']);if(i&&box(slots[i]).left<box(slots[i-1]).right-.5)failures.push([id,'overlapping slots']);}
    for(const svg of card.querySelectorAll('.company-person>svg')){const path=svg.querySelector('path'),m=path.getScreenCTM(),sx=Math.hypot(m.a,m.b),sy=Math.hypot(m.c,m.d);if(Math.abs(sx-sy)>.001)failures.push([id,'distorted silhouette']);if(box(path).width<5||box(path).height<8)failures.push([id,'unreadably small silhouette']);}
    if(card.querySelector('.company-wage-track small'))failures.push([id,'legacy level label']);
   }
   return failures;
  },{width,posture});assert.deepEqual(issues,[],JSON.stringify({viewport,width,posture,issues}));
  if(viewport===1280&&width===112&&posture==='market'){const cards=p.locator('#faceFitAudit [data-company-face=cc_publishing_house],#faceFitAudit [data-company-face=cc_fashion_company],#faceFitAudit [data-company-face=mc_doctors_office_init]');for(let i=0;i<await cards.count();i++){const n=cards.nth(i);await n.locator('img').evaluate(img=>img.decode());await n.screenshot({path:`/workspace/scratch/company-fit-${await n.getAttribute('data-company-face')}.png`});}}
 }
 }
 await p.evaluate(()=>document.getElementById('faceFitAudit')?.remove());assert.equal(await p.evaluate(()=>localStorage.getItem('wca-assistant-v4')),stable);assert.deepEqual(errors,[]);
 console.log('PASS every company, 104/112/118/126/180/300px, desktop/mobile, market/standing/lying: natural silhouette proportions, separated slots, aligned and contained wage frames/contents, no skill/wage overlap or save changes');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1});
