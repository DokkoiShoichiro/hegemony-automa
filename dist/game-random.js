(function(root){
'use strict';
// Game randomness only. A saved game and action position address the same stream.
let active=null;
const validSeed=seed=>Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff;
function hash(text){let n=2166136261;for(let i=0;i<text.length;i++){n^=text.charCodeAt(i);n=Math.imul(n,16777619);}return n>>>0;}
function seedFor(state){
 if(state.random!==undefined){if(state.random?.version!==1||!validSeed(state.random.seed))throw Error('抽選の保存状態が不正です');return state.random.seed;}
 // Legacy saves have a stable setup entry even when an old undo snapshot has no seed.
 const first=state.log?.find(x=>x.type==='setup')||state.log?.[0];return hash('legacy:'+JSON.stringify(first||{version:state.version}));
}
function forState(state,purpose){
 let n=hash('v1:'+seedFor(state)+':'+(state.log?.length||0)+':'+purpose);
 return ()=>{n=(n+0x6d2b79f5)>>>0;let x=n;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)/4294967296;};
}
function withState(state,purpose,work){const previous=active;active=forState(state,purpose);try{return work();}finally{active=previous;}}
function next(){return active?active():Math.random();}
const api={seedFor,forState,withState,next,validSeed,freshSeed:()=>Math.floor(Math.random()*4294967296)>>>0};
root.GameRandom=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
