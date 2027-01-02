(function(root){
'use strict';
let active=null,locked=[];
function reset(){for(const [node,value]of locked)if(node.isConnected)node.disabled=value;locked=[];active=null;root.document?.body.classList.remove('tabletop-choosing','tabletop-proposing','tabletop-exporting','tabletop-trading','tabletop-dealing');root.document?.getElementById('soloTabletop')?.classList.remove('placing-company','targeting-company');}
function lock(){for(const node of root.document.querySelectorAll('#playerHand input,[data-table-market],[data-table-deal],#tableFree,#soloOpenBoard')){locked.push([node,node.disabled]);node.disabled=true;}}
function open(mode,cancel){root.ActionCardFace?.clearPreview();reset();for(const name of ['TablePlay','TablePolitics','TableExports','TableTrade','TableDeals'])root[name]?.reset();active={mode,cancel};if(mode!=='build')root.document.body.classList.add('tabletop-'+mode);lock();}
function header(s,uid,title){const card=uid?root.PlayerCards.card(root.WCA.humanClass(s),uid):null;return `<header class="table-export-heading">${card?`<div class="table-build-card playing-card">${root.ActionCardFace.face(card,uid)}</div>`:''}<h3>${String(title).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}</h3></header>`;}
function release(mode){if(active?.mode===mode)active=null;}
root.document?.addEventListener('keydown',event=>{if(event.key==='Escape'&&active&&!root.document.querySelector('dialog[open]')){event.preventDefault();const cancel=active.cancel;reset();cancel();}});
root.ActionWorkspace={open,lock,reset,release,header};
})(globalThis);
