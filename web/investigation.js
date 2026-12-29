let scenarioPresets={}, previewTimer, previewVersion=0, graphHits=[];
const scenarioFields={amount:"scenarioAmount",baseline:"scenarioBaseline",balanceBefore:"scenarioBalance",attempts:"scenarioAttempts",hour:"scenarioHour"};
function collectScenario(){
 const result={preset:$("presetSelect").value,account:$("scenarioAccount").value,newRecipient:$("scenarioRecipient").checked,newDevice:$("scenarioDevice").checked};
 for(const [key,id] of Object.entries(scenarioFields)){const value=$(id).value;result[key]=value===""?null:Number(value);}
 return result;
}
function featureMarkup(features){
 if(!features?.length)return '<p>No configured anomaly signals triggered.</p>';
 return features.map(f=>`<div class="feature-item"><div><span>${f.text.replace(/\s*\(\+\d+\)$/,"")}</span><b>+${f.points} points</b></div><div class="feature-track"><i style="width:${f.points}%"></i></div></div>`).join("");
}
function setPreset(){
 const p=scenarioPresets[$("presetSelect").value];if(!p)return;
 for(const [key,id] of Object.entries(scenarioFields))$(id).value=p[key];
 $("scenarioAccount").value=p.account;$("scenarioRecipient").checked=p.newRecipient;$("scenarioDevice").checked=p.newDevice;updateRangeLabels();previewScenario();
}
function updateRangeLabels(){$("attemptLabel").textContent=$("scenarioAttempts").value;$("hourLabel").textContent=$("scenarioHour").value.padStart(2,"0")+":00";}
async function previewScenario(){
 const version=++previewVersion;$("scenarioError").textContent="";
 try{
  const {result}=await request("/api/scenario/preview",collectScenario());if(version!==previewVersion)return;
  const r=result.risk,c=color(r);
  $("previewScore").textContent=r;$("previewRing").style.background=`conic-gradient(${c} 0 ${r}%,#27384d ${r}% 100%)`;
  $("previewLevel").textContent=r>=60?"High risk · review recommended":r>=30?"Medium risk · review if needed":"Low risk · no triggered high-risk pattern";
  $("previewLevel").style.color=c;$("previewFeatures").innerHTML=featureMarkup(result.features);
  const raw=result.features.reduce((sum,f)=>sum+f.points,0);
  if(raw>100)$("previewFeatures").innerHTML+='<p class="form-note">Raw points '+raw+' · capped at 100.</p>';
  $("addScenario").disabled=false;
 }catch(err){if(version===previewVersion){$("scenarioError").textContent=err.message;$("addScenario").disabled=true}}
}
async function initLab(){
 try{const data=await request("/api/scenarios");scenarioPresets=data.presets;setPreset();}catch(e){$("scenarioError").textContent=e.message;}
}
function schedulePreview(){updateRangeLabels();clearTimeout(previewTimer);previewTimer=setTimeout(previewScenario,180);}
$("presetSelect").onchange=setPreset;
Object.values(scenarioFields).concat(["scenarioAccount","scenarioRecipient","scenarioDevice"]).forEach(id=>$(id).addEventListener("input",schedulePreview));
$("previewScenario").onclick=previewScenario;
$("addScenario").onclick=async()=>{
 $("addScenario").disabled=true;
 try{
  const state=await request("/api/scenario",collectScenario());applyState(state);const tx=state.rows.find(t=>t.id===state.addedId);notify(state.addedId+" added to synthetic dataset. Risk score "+tx.risk+"/100.");navigate("graph");$("graphAccount").value=tx.account;drawNetwork();openTransaction(tx.id);
 }catch(e){$("scenarioError").textContent=e.message}finally{$("addScenario").disabled=false;}
};
$("graphAccount").onchange=drawNetwork;
function drawNetwork(){
 const selected=$("graphAccount").value,all=transactions.filter(t=>t.account===selected),rows=all.slice(0,12);
 $("graphStats").innerHTML=`<div class="graph-stat"><span>Transactions</span><b>${all.length}</b></div><div class="graph-stat"><span>Connected merchants</span><b>${new Set(all.map(t=>t.merchant)).size}</b></div><div class="graph-stat"><span>Open cases</span><b>${all.filter(t=>["Review","Escalated"].includes(t.status)).length}</b></div>`;
 $("graphCases").innerHTML=all.map(t=>`<button class="graph-case" data-id="${t.id}"><span><b>${t.id} · ${t.merchant}</b><small>${money(t.amount)} · ${t.channel}</small></span><b class="${level(t.risk)}">${t.risk}/100 ↗</b></button>`).join("")||'<p class="empty">No transactions for this account.</p>';
 const canvas=$("networkCanvas"),w=canvas.getBoundingClientRect().width;if(!w)return;
 const h=Math.max(275,rows.length*70+75),dpi=window.devicePixelRatio||1;canvas.style.height=h+"px";canvas.width=w*dpi;canvas.height=h*dpi;const ctx=canvas.getContext("2d");ctx.scale(dpi,dpi);graphHits=[];
 const txX=w*.47, accountX=w*.17,merchantX=w*.80;
 ctx.fillStyle="#0c1421";ctx.fillRect(0,0,w,h);
 ctx.fillStyle="#25364c";for(let x=10;x<w;x+=19)for(let y=10;y<h;y+=19)ctx.fillRect(x,y,1.1,1.1);
 ctx.font="600 10px Segoe UI";ctx.textAlign="center";ctx.fillStyle="#8b9eb5";ctx.fillText("SOURCE ACCOUNT",accountX,26);ctx.fillText("TRANSACTIONS",txX,26);ctx.fillText("COUNTERPARTIES",merchantX,26);
 const center=h/2;
 const hex=r=>r>=60?"#ff7482":r>=30?"#fbb95f":"#44e1c0";
 function curve(ax,ay,bx,by,c){ctx.beginPath();ctx.moveTo(ax,ay);ctx.bezierCurveTo(ax+(bx-ax)*.5,ay,ax+(bx-ax)*.5,by,bx,by);ctx.strokeStyle=c;ctx.lineWidth=1.5;ctx.stroke();}
 function box(x,y,bw,bh,stroke,fill){ctx.beginPath();ctx.roundRect(x-bw/2,y-bh/2,bw,bh,9);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=1.3;ctx.stroke();}
 function label(text,x,y,fill,size=12){ctx.fillStyle=fill;ctx.font="600 "+size+"px Segoe UI";ctx.textAlign="center";ctx.fillText(text,x,y)}
 const ys=rows.map((_,i)=>48+(i+.5)*(h-65)/rows.length);
 rows.forEach((t,i)=>{const yy=ys[i];curve(accountX+64,center,txX-55,yy,hex(t.risk)+"88");curve(txX+55,yy,merchantX-70,yy,hex(t.risk)+"88");});
 box(accountX,center,128,69,"#369d93","#15383d");label("◈",accountX,center-9,"#44e1c0",22);label(selected,accountX,center+13,"#e9f5ff",12);label("Synthetic",accountX,center+27,"#8d9db3",10);
 rows.forEach((t,i)=>{const yy=ys[i],c=hex(t.risk);box(txX,yy,110,48,c+"99","#18263a");label(t.id,txX,yy-4,"#eef5ff",11);label("Risk "+t.risk+" / 100",txX,yy+13,c,10);box(merchantX,yy,140,48,"#31445c","#142133");label(t.merchant.length>19?t.merchant.slice(0,17)+"…":t.merchant,merchantX,yy-4,"#e9f5ff",10);label(money(t.amount),merchantX,yy+13,"#9badc3",10);graphHits.push({x:txX-55,y:yy-24,w:110,h:48,id:t.id});});
 if(all.length>12)label("Showing 12 of "+all.length+" relationships; all are listed below.",w/2,h-6,"#8d9db3",10);
}
$("networkCanvas").addEventListener("click",e=>{const r=e.currentTarget.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top,hit=graphHits.find(n=>x>=n.x&&x<=n.x+n.w&&y>=n.y&&y<=n.y+n.h);if(hit)openTransaction(hit.id);});
window.addEventListener("resize",()=>{if(currentView==="graph")drawNetwork();});
initLab();
