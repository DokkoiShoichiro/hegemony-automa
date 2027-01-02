(function(root){
'use strict';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Layout: base-rulebook Component Anatomy p.4. Illustrations adapt user-provided
// company artwork; these are visual aids, not reproductions of action-card originals.
const rows=[
 ['endorse_political_campaign','cc_lobbying_firm','ballot','15¤ → ▣6'],
 ['business_expansion','cc_car_manufacturer','factory','企業 ×2'],
 ['global_branding','cc_fashion_company','globe','輸出 ＋ 贅沢品'],
 ['buy_private_island','cc_hotel','island','資本50¤ → ★7'],
 ['foreign_market_insight','cc_fish_farm','ship','輸出カード ×2'],
 ['global_food_crisis','cc_vegetable_farm','wheat','輸出 ＋ 食料'],
 ['health_crisis','cc_hospital','health','医療を国家へ販売'],
 ['fake_news','cc_publishing_house','news','公開6 → 除去≤4'],
 ['interest_groups','cc_tv_station','ballot','他階級3 → 自分3'],
 ['industrialization','cc_grain_farm_auto','factory','企業 ½費用'],
 ['tap_into_new_markets','cc_stadium','globe','▣2 ＋ 貿易提議'],
 ['trade_protectionism_lobby','cc_fast_food','bank','企業数 → ▣'],
 ['bid_rigging','cc_shopping_mall_pool','handshake','贅沢品を国家へ販売'],
 ['investment_opportunities','cc_medical_consortium','chart','設立 −10¤ / 探索'],
 ['foreign_partner','cc_dairy_farm_auto','handshake','商取引 → 輸出'],
 ['unemployment_initiative_program','cc_supermarket_pool','workers','雇用 → 5¤/人'],
 ['higher_education_program','cc_university','education','教育を国家へ販売'],
 ['technological_progress','cc_electronics_auto','gear','20¤ / 45¤ → ⚙'],
 ['foreign_recruitment','cc_vocational_school','plane','10¤ → 人材配置'],
 ['radical_reforms','cc_radio_station','document','2区画先にも提議'],
 ['offshore_companies','cc_pharmaceutical','bank','収入½ → 資本'],
 ['public_opinion_polling','cc_local_tv','news','提議 ＋ 公開5'],
 ['business_grants','cc_supermarket_init','coins','企業数 → 資金'],
 ['push_political_agenda','cc_college_pool','document','25¤ → 提議 ×2'],
 ['competitive_wages','cc_tech_institute','workers','L3 ＋ 人材移動'],
 ['exit_strategy','cc_shopping_mall_init','briefcase','企業売却 ×2'],
 ['taxed_enough_already','cc_clinic_pool','coins','▣2 ＋ 税制提議'],
 ['extra_shift','cc_fashion_company','clock','賃金 → 追加生産']
];
// Every base Capitalist card has an explicit visual identity, rather than a hash variant.
const visuals=Object.fromEntries(rows.map(([id,photo,glyph,cue])=>['cc_'+id,{photo:photo==='cc_local_tv'?'state_local_tv_init':photo,glyph,cue}]));
const workingVisuals=[
 ['affordable_housing','cc_hotel','bank','住宅支援'],['healthcare_benefits','cc_hospital','health','公共医療を購入'],['need_for_change','cc_lobbying_firm','document','法案 ×2'],['signing_bonus','cc_supermarket_init','workers','配置と雇用ボーナス'],['state_scholarship','cc_college_pool','education','公共教育を購入'],['cooperative_farm','mc_organic_farm','wheat','農業協同組合'],['labor_market_deregulation','cc_car_manufacturer','factory','労働者を再配置'],['highlight_social_issues','cc_tv_station','news','影響力を獲得'],['fake_news','cc_publishing_house','news','公開6 → 除去≤4'],['interest_groups','cc_radio_station','ballot','他階級3 → 自分3'],['immigration','cc_fish_farm','plane','移民'],['boost_domestic_tourism','cc_stadium','island','ぜいたく品を購入'],['workplace_accident','cc_pharmaceutical','health','労働災害'],['unemployment_benefits','cc_clinic_pool','coins','失業給付'],['workers_movement','cc_shopping_mall_init','workers','労働市場へ提議'],['healthcare_movement','cc_medical_consortium','health','医療へ提議'],['student_movement','cc_university','education','教育へ提議'],['proletarians_unite','cc_vocational_school','workers','労働者の団結'],['supplemental_income_program','cc_fast_food','coins','所得補助'],['immigration_reform','cc_dairy_farm_auto','plane','移民へ提議'],['radical_reforms','state_local_tv_init','document','2区画先にも提議'],['general_strike','cc_electronics_auto','workers','ゼネスト'],['public_opinion_polling','state_national_broadcaster','ballot','提議 ＋ 公開5'],['specialization','cc_tech_institute','education','技能を変更'],['public_sector_overtime','state_public_hospital_init','clock','公共企業の追加生産']
];for(const [id,photo,glyph,cue] of workingVisuals)visuals['wc_'+id]={photo,glyph,cue};
const middleVisuals=[["healthcare_benefits", "cc_hospital", "health", "公共医療を購入"], ["foreign_market_insight", "cc_fish_farm", "ship", "輸出カードを比較"], ["personal_consumption", "cc_shopping_mall_pool", "handshake", "商品・サービスを購入"], ["small_business_grant", "cc_supermarket_pool", "bank", "政府負担で設立"], ["labor_market_deregulation", "cc_car_manufacturer", "workers", "労働者を再配置"], ["health_crisis", "cc_clinic_pool", "health", "医療危機"], ["highlight_social_issues", "cc_tv_station", "news", "影響力を獲得"], ["fake_news", "cc_publishing_house", "news", "投票駒を操作"], ["interest_groups", "cc_radio_station", "ballot", "他階級3 → 自分3"], ["immigration", "cc_dairy_farm_auto", "plane", "移民"], ["growing_business", "cc_fast_food", "factory", "倉庫 ＋ 設立"], ["land_of_opportunity", "cc_supermarket_init", "workers", "熟練者と設立"], ["voice_of_middle_class_workers", "cc_shopping_mall_init", "ballot", "投票駒を追加"], ["new_theme_park", "cc_stadium", "island", "繁栄を上げる"], ["investment_opportunities", "cc_lobbying_firm", "chart", "企業へ投資"], ["unemployment_initiative_program", "cc_vocational_school", "workers", "雇用支援"], ["higher_education_program", "cc_university", "education", "高等教育"], ["supplemental_income_program", "cc_hotel", "coins", "所得補助"], ["immigration_reform", "cc_fashion_company", "plane", "移民へ提議"], ["public_opinion_polling", "state_national_broadcaster", "ballot", "提議 ＋ 公開5"], ["specialization", "cc_tech_institute", "education", "技能を変更"], ["public_sector_overtime", "state_public_hospital_init", "clock", "公共企業の追加生産"], ["export_subsidy", "cc_fish_farm", "globe", "輸出補助金"], ["import_subsidy", "cc_electronics_auto", "ship", "輸入補助金"], ["employment_subsidy", "cc_college_pool", "briefcase", "雇用補助金"], ["state_scholarship", "cc_university", "education", "公共教育を購入"]];for(const [id,photo,glyph,cue] of middleVisuals)visuals['mc_'+id]={photo,glyph,cue};
const paths={
 ballot:'M14 28h36v23H14z M11 28l9-8h24l9 8 M25 12l10-5 8 15-10 5z M24 35l6 6 11-12',
 factory:'M8 51V27l15-8v12l15-8v28 M38 51V13h10v38 M14 39h4m8 0h4m-16 7h4m8 0h4 M5 51h51',
 globe:'M32 7a25 25 0 1 0 0 50a25 25 0 1 0 0-50 M7 32h50 M32 7c-17 13-17 37 0 50c17-13 17-37 0-50 M13 17h38M13 47h38',
 island:'M7 50q25-17 50 0 M34 42l4-26 M38 18Q25 0 17 16q11-5 21 2q14-19 22-3q-12-3-22 3 M38 18q-17-5-17 9q10-10 17-9',
 ship:'M8 38h48l-8 13H18z M21 38V22h25v16 M31 22V9h5v13 M5 56q8-6 16 0q8-6 16 0q8-6 20 0',
 wheat:'M32 57V9 M32 23Q12 22 14 8Q29 8 32 23 M32 34Q10 33 12 19Q29 21 32 34 M32 45Q12 44 13 31Q30 33 32 45 M32 23Q52 22 50 8Q35 8 32 23 M32 34Q54 33 52 19Q35 21 32 34 M32 45Q52 44 51 31Q34 33 32 45',
 health:'M24 9h16v15h15v16H40v15H24V40H9V24h15z',
 news:'M9 12h40v40H9z M49 21h7v30q0 5-7 5H14 M16 21h25 M16 29h10v12H16z M31 29h10m-10 7h10M16 47h25',
 handshake:'M5 23l11-9 13 7h9l10-7 11 9-13 24-8 6-20-13z M17 21l-4 13 M38 21l-13 11 6 5 9-7 13 10 M25 44l8 8',
 gear:'M26 7h12l2 9 8-4 8 9-6 7 7 6-6 11-9-2-2 11H27l-3-9-8 3-8-9 6-8-7-6 6-11 9 2z M32 23a10 10 0 1 0 0 20a10 10 0 1 0 0-20',
 bank:'M6 22L32 7l26 15z M11 55h42 M14 47h36 M17 26v18m15-18v18m15-18v18',
 chart:'M9 10v45h48 M18 44V32h7v12m7 0V23h7v21m7 0V12h7v32 M15 23L45 8',
 workers:'M32 7a7 7 0 1 0 0 14a7 7 0 1 0 0-14 M22 31q10-12 20 0l5 13h-9v13H26V44h-9z M10 21a5 5 0 1 0 0 10a5 5 0 1 0 0-10 M3 48l3-11h9m39-16a5 5 0 1 0 0 10a5 5 0 1 0 0-10 M61 48l-3-11h-9',
 education:'M5 24L32 11l27 13-27 13z M15 30v15q17 13 34 0V30 M58 25v25',
 plane:'M5 33l22-7V9q5-7 10 0v17l22 7v7l-22-5v14l8 5v5l-13-3-13 3v-5l8-5V35L5 40z',
 document:'M15 6h24l11 12v40H15z M39 6v14h11 M22 29h21m-21 8h21m-21 8h13 M30 52l6-6',
 coins:'M8 42c0-6 20-6 20 0v10c0 6-20 6-20 0z M8 42c0 6 20 6 20 0 M35 30c0-6 20-6 20 0v22c0 6-20 6-20 0z M35 30c0 6 20 6 20 0 M35 40c0 6 20 6 20 0 M20 20l9-13 9 13 M29 7v22',
 briefcase:'M7 21h50v33H7z M23 21V11h18v10 M7 33q25 12 50 0 M27 32h10v11H27z',
 clock:'M32 7a25 25 0 1 0 0 50a25 25 0 1 0 0-50 M32 15v18l14 9'
};
function emblem(key){return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${paths[key]||paths.document}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;}
function cueHtml(text){return esc(text).replace(/¤/g,root.GameSymbols.icon('vardis')).replace(/★/g,root.GameSymbols.icon('vp')).replace(/▣/g,'<i class="action-ballot-cube" aria-label="投票キューブ"></i>');}
function face(card,uid){
 const v=visuals[card.id],role=card.id.startsWith('cc_')?'資本家':card.id.startsWith('wc_')?'労働者':card.id.startsWith('mc_')?'中産階級':'国家',art=v&&root.CompanyArt?.[v.photo],requirement=card.requirement||'',codes=requirement.match(/[1-7][ABC]/g)||[],effect=card.effect.split(/\s*正当性ボーナス：/)[0];
 return `<span class="action-card-face" data-action-card="${esc(card.id)}" data-action-role="${card.id.startsWith('wc_')?'Working':card.id.startsWith('mc_')?'Middle':'Capitalist'}"><span class="action-card-hero">${art?`<img class="action-card-photo" src="company-art/${esc(art)}" alt="" draggable="false" decoding="async">`:'<span class="action-card-photo-fallback"></span>'}<span class="action-card-shade"></span><span class="action-card-emblem">${emblem(v?.glyph||'document')}</span><span class="table-card-top"><span>${role}</span><small aria-label="同名カード ${esc(String(uid).split('#')[1]||1)}">${esc(String(uid).split('#')[1]||'')}</small></span></span><strong class="table-card-name">${esc(card.name)}</strong>${v?`<span class="action-card-cue">${cueHtml(v.cue)}</span>`:''}<span class="table-card-rule">${esc(effect)}</span>${requirement?`<span class="action-card-requirement" aria-label="使用条件 ${esc(requirement)}" title="${esc(requirement)}"><small>条件</small>${codes.length?codes.map(code=>`<b>${code}</b>`).join(''):esc(requirement)}</span>`:''}${card.bonus?`<span class="action-card-legitimacy" title="4人戦でのみ使用">正当性 ${esc(card.bonus.amount)} <small>4人戦</small></span>`:''}<span class="table-card-bottom"><span>◆ ${role}</span></span></span>`;
}
let releasePreview=()=>{};
function clearPreview(){releasePreview();releasePreview=()=>{};}
function bindPreview(s,stage){
 clearPreview();let preview=null,anchor=null,timer=null,touchMode=false,lastTap=null,lastPointer='',confirming=null,confirmTimer=null;const hand=stage.querySelector('#playerHand'),owner=root.WCA.humanClass(s);if(!hand)return;
 const hide=()=>{clearTimeout(timer);if(anchor){anchor.removeAttribute('aria-describedby');anchor=null;}preview?.remove();preview=null;touchMode=false;lastTap=null;};
 const later=()=>{if(touchMode)return;clearTimeout(timer);timer=setTimeout(hide,180);};
 const show=(label,touch=false)=>{if(!label||s.priceAdjustment||label.querySelector('input')?.disabled||root.ScenePlayback?.active||document.querySelector('dialog[open]'))return;const uid=label.querySelector('input')?.value,card=root.PlayerCards.card(owner,uid);if(!card)return;if(anchor===label&&preview&&touchMode===touch)return;hide();anchor=label;touchMode=touch;preview=document.createElement('aside');preview.id='actionCardPreview';preview.setAttribute('role','tooltip');preview.setAttribute('aria-label',card.name);preview.innerHTML=face(card,uid);if(touch){preview.dataset.input='touch';preview.setAttribute('role','dialog');preview.setAttribute('aria-modal','false');preview.insertAdjacentHTML('afterbegin','<button type="button" class="card-preview-close" aria-label="カードの拡大表示を閉じる">×</button>');preview.insertAdjacentHTML('beforeend','<small class="card-preview-hint">ダブルタップで選択</small>');preview.querySelector('.card-preview-close').onclick=event=>{event.preventDefault();event.stopPropagation();hide();};preview.addEventListener('scroll',()=>{lastTap=null;});preview.addEventListener('click',event=>{if(event.target.closest('.card-preview-close')||!isTouchClick(event))return;event.preventDefault();event.stopImmediatePropagation();tap(label,event);});}document.body.append(preview);label.setAttribute('aria-describedby','actionCardPreview');
  const r=label.getBoundingClientRect(),width=Math.min(280,innerWidth-24),clamp=(n,min,max)=>Math.max(min,Math.min(max,n));preview.style.width=width+'px';preview.style.maxHeight=Math.max(0,innerHeight-24)+'px';let height=preview.getBoundingClientRect().height,left=clamp(r.left+(r.width-width)/2,12,innerWidth-width-12),top;
  if(r.top-height-9>=12)top=r.top-height-9;
  else if(r.bottom+height+9<=innerHeight-12)top=r.bottom+9;
  else if(r.left-width-9>=12){left=r.left-width-9;top=clamp(r.top+(r.height-height)/2,12,innerHeight-height-12);}
  else if(r.right+width+9<=innerWidth-12){left=r.right+9;top=clamp(r.top+(r.height-height)/2,12,innerHeight-height-12);}
  else{const above=Math.max(0,r.top-21),below=Math.max(0,innerHeight-r.bottom-21),up=above>=below;preview.style.maxHeight=(up?above:below)+'px';height=preview.getBoundingClientRect().height;top=up?r.top-height-9:r.bottom+9;}
  preview.style.left=left+'px';preview.style.top=top+'px';preview.onpointerenter=()=>clearTimeout(timer);preview.onpointerleave=later;};
 const isTouchClick=event=>event.pointerType?event.pointerType==='touch':event.detail>0&&(lastPointer==='touch'||matchMedia('(hover:none) and (pointer:coarse)').matches);
 const tap=(label,event)=>{if(!label.isConnected||label.querySelector('input')?.disabled||s.priceAdjustment||root.ScenePlayback?.active||document.querySelector('dialog[open]')){hide();return;}const now=event.timeStamp,previous=lastTap,double=previous?.label===label&&now-previous.time<=400&&Math.hypot(event.clientX-previous.x,event.clientY-previous.y)<=32;
  if(double){hide();confirming=label;clearTimeout(confirmTimer);confirmTimer=setTimeout(()=>{confirming=null;},0);label.click();return;}
  show(label,true);if(anchor===label)lastTap={label,time:now,x:event.clientX,y:event.clientY};
 };
 const enter=e=>{if(e.pointerType==='touch'||!matchMedia('(hover:hover)').matches||touchMode)return;show(e.currentTarget);};
 const focus=e=>{if(lastPointer==='touch')return;const label=e.target.closest('.hand-choice');if(label&&hand.contains(label))show(label);else if(!preview?.contains(e.target))hide();};
 const down=e=>{lastPointer=e.pointerType;if(preview?.contains(e.target)||e.pointerType==='touch'&&hand.contains(e.target))return;hide();};
 const key=e=>{lastPointer='keyboard';if(e.key==='Escape')hide();};
 const click=e=>{const label=e.target.closest('.hand-choice');if(!label||confirming===label)return;if(!isTouchClick(e)){hide();return;}e.preventDefault();e.stopImmediatePropagation();if(label.querySelector('input')?.disabled){hide();return;}tap(label,e);};
 const labels=[...hand.querySelectorAll('.hand-choice')];for(const label of labels){label.addEventListener('pointerenter',enter);label.addEventListener('pointerleave',later);label.addEventListener('dragstart',hide);}
 document.addEventListener('focusin',focus);document.addEventListener('pointerdown',down,true);document.addEventListener('keydown',key);hand.addEventListener('scroll',hide,true);hand.addEventListener('click',click,true);addEventListener('resize',hide);
 releasePreview=()=>{hide();clearTimeout(confirmTimer);for(const label of labels){label.removeEventListener('pointerenter',enter);label.removeEventListener('pointerleave',later);label.removeEventListener('dragstart',hide);}document.removeEventListener('focusin',focus);document.removeEventListener('pointerdown',down,true);document.removeEventListener('keydown',key);hand.removeEventListener('scroll',hide,true);hand.removeEventListener('click',click,true);removeEventListener('resize',hide);};
}
root.ActionCardFace={visuals,face,bindPreview,clearPreview};

})(globalThis);
