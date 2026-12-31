(function(root){
'use strict';
const FORMAT='wca-log-prefix-v1',DEFAULT_LIMIT=1500000;
function parse(raw){
 const data=JSON.parse(raw);if(data?.format!==FORMAT)return data;
 if(!Array.isArray(data.state?.log)||!Array.isArray(data.history))throw Error('保存された履歴が不正です');
 const history=data.history.map(snapshot=>{
  if(Array.isArray(snapshot?.log))return snapshot;
  const marker=snapshot?.log,count=marker?.currentPrefix;
  if(!marker||Object.keys(marker).length!==1||!Number.isSafeInteger(count)||count<0||count>data.state.log.length)throw Error('保存された履歴の参照が不正です');
  return {...snapshot,log:JSON.parse(JSON.stringify(data.state.log.slice(0,count)))};
 });
 return {state:data.state,history};
}
function stringify(data,{compactAt=DEFAULT_LIMIT}={}){
 const plain=JSON.stringify(data);if(plain.length<compactAt||!Array.isArray(data.state?.log)||!Array.isArray(data.history))return plain;
 const master=data.state.log.map(entry=>JSON.stringify(entry));
 const history=data.history.map(snapshot=>{
  const log=snapshot.log;if(!Array.isArray(log)||log.length>master.length||!log.every((entry,index)=>JSON.stringify(entry)===master[index]))return snapshot;
  return {...snapshot,log:{currentPrefix:log.length}};
 });
 const packed=JSON.stringify({format:FORMAT,state:data.state,history});return packed.length<plain.length?packed:plain;
}
root.SaveCodec={parse,stringify};
})(globalThis);
