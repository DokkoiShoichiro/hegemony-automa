(function(root){
'use strict';
const S=root.GameSymbols,options=new WeakMap(),observers=new WeakMap();
const excluded='script,style,noscript,template,textarea,input,svg,.game-symbol,pre,code,[contenteditable],[data-currency-raw]';
function fragment(text,document){const template=document.createElement('template');template.innerHTML=S.currencyText(text);return template.content;}
function currencySelect(select){
 let hasCurrency=false;
 for(const option of select.options){
  const previous=options.get(option),text=option.hasAttribute('label')?option.label:option.textContent,raw=previous&&text===previous.display?previous.raw:text;
  if(!S.hasCurrency(raw)){if(previous&&option.getAttribute('aria-label')===previous.spoken)option.removeAttribute('aria-label');options.delete(option);continue;}
  const content=fragment(raw,select.ownerDocument),icons=[...content.querySelectorAll('[data-game-symbol=vardis]')];
  if(!icons.length)continue;
  hasCurrency=true;
  const spoken=content.cloneNode(true);for(const icon of spoken.querySelectorAll('[data-game-symbol=vardis]'))icon.replaceWith(S.names.vardis);
  for(const icon of icons)icon.remove();
  const display=content.textContent;
  // An option without an explicit value uses its text as its submitted value.
  // Preserve that value before removing the visual unit from its label.
  if(!option.hasAttribute('value'))option.value=option.value;
  if(!option.hasAttribute('aria-label')||previous&&option.getAttribute('aria-label')===previous.spoken){if(option.getAttribute('aria-label')!==spoken.textContent)option.setAttribute('aria-label',spoken.textContent);}
  if(option.textContent!==display)option.textContent=display;
  if(option.hasAttribute('label')&&option.label!==display)option.label=display;
  options.set(option,{raw,display,spoken:spoken.textContent});
 }
 select.classList.toggle('currency-select-control',hasCurrency);
}
function decorate(container){
 if(!container)return;
 const element=container.nodeType===1?container:container.parentElement;
 if(element?.closest(excluded))return;
 const document=container.ownerDocument||container,selects=new Set(container.querySelectorAll?.('select')||[]),select=element?.closest('select');if(select)selects.add(select);
 for(const node of selects)if(!node.closest(excluded))currencySelect(node);
 const nodes=[];
 if(container.nodeType===3)nodes.push(container);
 else{const walk=document.createTreeWalker(container,root.NodeFilter.SHOW_TEXT);while(walk.nextNode())nodes.push(walk.currentNode);}
 for(const node of nodes){
  if(!node.parentElement||node.parentElement.closest(excluded+',option,select'))continue;
  if(!S.hasCurrency(node.nodeValue))continue;
  const content=fragment(node.nodeValue,document);
  if(content.querySelector('[data-game-symbol=vardis]'))node.replaceWith(content);
 }
}
function observe(container){
 if(observers.has(container))return observers.get(container);
 const document=container.ownerDocument;
 // Native option menus cannot contain SVG. Give the select the same shared
 // glyph, leaving option values, focus, keyboard selection and handlers intact.
 const template=document.createElement('template');template.innerHTML=S.icon('vardis');const svg=template.content.querySelector('svg');svg.setAttribute('xmlns','http://www.w3.org/2000/svg');svg.setAttribute('color','#ffca78');
 document.documentElement.style.setProperty('--vardis-select-icon',`url("data:image/svg+xml,${encodeURIComponent(svg.outerHTML)}")`);
 decorate(container);
 const observer=new root.MutationObserver(records=>{
  const changed=new Set();
  for(const record of records){
   if(record.type==='characterData')changed.add(record.target);
   else{const select=record.target.nodeType===1?record.target.closest('select'):record.target.parentElement?.closest('select');if(select)changed.add(select);for(const node of record.addedNodes)changed.add(node);}
  }
  for(const node of changed)if(container.contains(node))decorate(node);
 });
 observer.observe(container,{subtree:true,childList:true,characterData:true});
 const disconnect=()=>{observer.disconnect();observers.delete(container);};observers.set(container,disconnect);return disconnect;
}
root.CurrencyUi={decorate,observe};
})(globalThis);
