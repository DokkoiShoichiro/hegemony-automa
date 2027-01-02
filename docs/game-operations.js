(function(root){
'use strict';
const check=(ok,message)=>{if(!ok)throw Error(message);};
// Mutate only the caller's draft. Account order and borrowing are explicit rules.
function pay(values,amount,{accounts=['cash'],borrow=false,borrowAccount=accounts[0],error='支払い資金が足りません'}={}){
 amount=Number(amount);check(Number.isSafeInteger(amount)&&amount>=0,'支払額が不正です');
 for(const key of accounts)check(Number.isSafeInteger(values[key])&&values[key]>=0,'支払い元の'+key+'が未確認です');
 check(accounts.length>0&&new Set(accounts).size===accounts.length&&(!borrow||accounts.includes(borrowAccount)),'支払い口座の指定が不正です');
 const total=()=>accounts.reduce((n,key)=>n+values[key],0);
 if(borrow){check(Number.isSafeInteger(values.loans)&&values.loans>=0,'貸付金が未確認です');while(total()<amount){values[borrowAccount]+=50;values.loans++;}}
 check(total()>=amount,error);let due=amount;for(const key of accounts){const n=Math.min(values[key],due);values[key]-=n;due-=n;}
}
function ship(records,owner,resource,quantity,revenue,{vp=owner==='Middle'?1:0}={}){
 const v=records.personal[owner].values,key=owner==='Capitalist'?'revenue':'cash',freeKey=owner==='Capitalist'&&['food','luxury'].includes(resource)?'freeTrade'+resource[0].toUpperCase()+resource.slice(1):null,free=freeKey?v[freeKey]:0;
 check(['food','luxury','health','education'].includes(resource),'輸出する商品が不正です');
 check(Number.isSafeInteger(v[resource])&&v[resource]>=0&&Number.isSafeInteger(free)&&free>=0,'輸出する在庫を確認してください');
 check(Number.isSafeInteger(quantity)&&quantity>0&&v[resource]+free>=quantity,owner==='Middle'?'販売用倉庫の輸出在庫が足りません':'輸出する在庫が足りません');
 check(Number.isSafeInteger(revenue)&&revenue>=0&&Number.isSafeInteger(v[key])&&v[key]>=0,'輸出収入が不正です');
 const used=Math.min(free,quantity);if(freeKey)v[freeKey]-=used;v[resource]-=quantity-used;v[key]+=revenue;if(vp)v.vp+=vp;
}
function exportCounts(records,owner,counts,max=1){
 const offers=records.trade.exportCard.offers;check(Array.isArray(counts)&&counts.length===offers.length,'輸出取引の回数を選んでください');let transactions=0;
 for(let i=0;i<counts.length;i++){const n=counts[i];check(Number.isSafeInteger(n)&&n>=0,'輸出回数は0以上の整数です');check(n<=max,'各輸出取引は最大'+max+'回です');if(!n)continue;const o=offers[i];ship(records,owner,o.resource,o.quantity*n,o.revenue*n,{vp:owner==='Middle'?n:0});transactions+=n;}
 check(transactions>0,'輸出取引を1つ以上選んでください');return transactions;
}
root.GameOperations={pay,ship,exportCounts};
})(globalThis);
