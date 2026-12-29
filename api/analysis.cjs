function scoreTransaction(t){
 const features=[];
 const add=(points,text)=>features.push({points,text});
 const ratio=t.amount/Math.max(t.baseline,1);
 if(ratio>=10)add(32,`Amount is ${ratio.toFixed(1)}× the usual sample amount (+32)`);
 else if(ratio>=4)add(24,`Amount is ${ratio.toFixed(1)}× the usual sample amount (+24)`);
 else if(ratio>=2)add(12,`Amount is ${ratio.toFixed(1)}× the usual sample amount (+12)`);
 if(t.newRecipient)add(19,"Previously unseen counterparty (+19)");
 if(t.newDevice)add(19,"New device in sample account history (+19)");
 if(t.attempts>=3)add(17,`${t.attempts} payment attempts in the sample window (+17)`);
 if(t.hour<6||t.hour>=23)add(11,"Transaction outside usual hours (+11)");
 if(t.amount/Math.max(t.balanceBefore,1)>=.5)add(18,"Sample balance would fall by at least half (+18)");
 const risk=Math.min(100,features.reduce((sum,f)=>sum+f.points,0));
 return {...t,risk,status:risk>=60?"Review":risk>=30?"Pending":"Cleared",signals:features.length?features.map(x=>x.text):["No configured anomaly rules triggered."],features,source:"Local rules"};
}
function analyze(records){return records.map(scoreTransaction);}
function summarize(rows){
 const count=rows.length,high=rows.filter(x=>x.risk>=60).length,medium=rows.filter(x=>x.risk>=30&&x.risk<60).length;
 return {count,flagged:rows.filter(x=>["Review","Escalated"].includes(x.status)).length,volume:rows.filter(x=>["Review","Escalated"].includes(x.status)).reduce((s,x)=>s+x.amount,0),high,medium,low:count-high-medium,index:count?Math.round(rows.reduce((s,x)=>s+x.risk,0)/count):0};
}
module.exports={scoreTransaction,analyze,summarize};
