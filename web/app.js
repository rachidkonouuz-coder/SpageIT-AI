const $=id=>document.getElementById(id);
const views={
  overview:["Overview","Intelligence overview","Monitor transaction risk and review AI-assisted detection in one place."],
  transactions:["Transactions","Transaction ledger","Inspect each synthetic transaction and review its individual risk signals."],
  alerts:["Risk alerts","Risk alert center","Prioritize suspicious transactions and document manual review decisions."],
  agents:["AI agents","Agent workspace","Explore the detection pipeline and follow the latest server analysis."],
  lab:["Scenario lab","Fraud scenario lab","Build and test synthetic transactions; see exactly why each score changes."],
  graph:["Network graph","Investigation network","Follow transactions from synthetic accounts to counterparties."],
  reports:["Reports","Review reports","Export a transparent record of sample transactions and analyst decisions."],
  settings:["Settings","Workspace settings","Manage the demonstration environment and integration status."]
};
let transactions=[], currentView="overview", activeId=null, running=false, serviceReady=false;
let logs=[{at:"14:42:01",text:"Demo environment ready. Live AI engine is not connected."}];
const money=v=>v.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2});
function level(r){return r>=60?"high":r>=30?"medium":"low";}
function color(r){return r>=60?"var(--red)":r>=30?"var(--amber)":"var(--teal)";}
function row(t){return `<tr data-id="${t.id}" tabindex="0" aria-label="Inspect ${t.id}"><td><b>${t.id}</b><small>${t.time}</small></td><td><b>${t.merchant}</b><small>${t.channel}</small></td><td><b>${money(t.amount)}</b></td><td><span class="riskbar ${level(t.risk)}"><span class="riskbar-track"><i style="width:${t.risk}%;background:${color(t.risk)}"></i></span><b>${t.risk}</b></span></td><td><span class="status-chip status-${t.status}">● ${t.status}</span></td><td>›</td></tr>`;}
function filtered(){
  const q=$("filterInput").value.trim().toLowerCase(),risk=$("riskFilter").value,status=$("statusFilter").value;
  return transactions.filter(t=>(!q||[t.id,t.merchant,t.channel].some(v=>v.toLowerCase().includes(q)))&&(risk==="all"||level(t.risk)===risk)&&(status==="all"||t.status===status));
}
function renderTables(){
  $("recentRows").innerHTML=transactions.slice(0,5).map(row).join("");
  const list=filtered();$("allRows").innerHTML=list.length?list.map(row).join(""):'<tr><td colspan="6" class="empty">No matching transactions.</td></tr>';
  $("resultCount").textContent=list.length+" of "+transactions.length+" demo records";
}
function renderAlerts(){
  const queue=transactions.filter(t=>t.status==="Review"||t.status==="Escalated").sort((a,b)=>b.risk-a.risk);
  $("alertBadge").textContent=queue.length;
  $("priorityList").innerHTML=queue.slice(0,2).map(t=>`<div class="priority-item" data-id="${t.id}" tabindex="0"><span class="priority-icon">⚑</span><span><b>${t.merchant}</b><small>${t.id} · ${money(t.amount)}</small></span><span class="risk-number">${t.risk}/100</span></div>`).join("")||'<div class="empty">No open cases.</div>';
  $("alertsList").innerHTML=queue.map(t=>`<article class="panel alert-card"><div class="alert-top"><span class="status-chip status-${t.status}">${t.status}</span><span class="${level(t.risk)}">Risk ${t.risk}/100</span></div><h2>${t.merchant}</h2><p>${t.id} · ${money(t.amount)}</p><div class="detail">${t.signals[0]}</div><button class="small-button" data-id="${t.id}">Inspect case ↗</button></article>`).join("")||'<article class="panel"><h2>No open review cases</h2><p>All sample alerts have been reviewed.</p></article>';
}
function renderAgents(){
  $("agentCards").innerHTML=simulatedAgents.map(a=>`<article class="panel agent-card"><span class="node-icon">${a.icon}</span><h2>${a.name}</h2><span class="demo-pill">Local workflow</span><p>${a.role}</p><p>${a.detail}</p></article>`).join("");
  $("activityLog").innerHTML=logs.map(l=>`<div class="log-line"><time>${l.at}</time><span>${l.text}</span></div>`).join("");
}
function render(){renderTables();renderAlerts();renderAgents();if(currentView==="graph"&&typeof drawNetwork==="function")drawNetwork()}
function navigate(view){
  if(!views[view])return;currentView=view;
  document.querySelectorAll(".view").forEach(el=>el.classList.toggle("active-view",el.id===view));
  document.querySelectorAll(".nav").forEach(el=>el.classList.toggle("active",el.dataset.view===view));
  const v=views[view];$("crumb").textContent=v[0];$("pageTitle").textContent=v[1];$("pageDesc").textContent=v[2];
  $("sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"instant"});if(view==="overview")requestAnimationFrame(()=>drawRisk(+$("range").value));if(view==="graph"&&typeof drawNetwork==="function")requestAnimationFrame(drawNetwork);
}
function notify(message){$("notice").textContent=message;$("notice").hidden=false;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$("notice").hidden=true,6500)}
function openTransaction(id){
  const t=transactions.find(x=>x.id===id);if(!t)return;activeId=id;
  $("drawerId").textContent=t.id;$("drawerBody").innerHTML=`<span class="demo-pill">Synthetic sample</span><div class="drawer-amount">${money(t.amount)}</div><p>${t.merchant}</p><div class="drawer-section"><div class="drawer-field"><span>Account</span><b>${t.account||"Synthetic"}</b></div><div class="drawer-field"><span>Channel</span><b>${t.channel}</b></div><div class="drawer-field"><span>Time</span><b>${t.time}</b></div><div class="drawer-field"><span>Risk score</span><b class="${level(t.risk)}">${t.risk}/100</b></div><div class="drawer-field"><span>Review status</span><b>${t.status}</b></div></div><div class="drawer-section"><h2>Risk signals</h2>${t.signals.map(s=>`<div class="signal">• ${s}</div>`).join("")}<p style="margin-top:13px;font-size:12px">Signals are calculated from synthetic sample data; this does not establish actual fraud.</p></div><div class="drawer-section"><div class="feature-box"><h3>Risk point breakdown</h3><div class="feature-list">${typeof featureMarkup==="function"?featureMarkup(t.features):""}</div></div></div>`;
  $("drawerActions").innerHTML='<div class="drawer-actions"><button class="small-button" id="clearCase">Mark cleared</button><button class="primary" id="escalateCase">Escalate review</button></div>';
  $("clearCase").onclick=()=>updateCase("Cleared");$("escalateCase").onclick=()=>updateCase("Escalated");
  $("overlay").hidden=false;$("closeDrawer").focus();
}
function closeDrawer(){$("overlay").hidden=true;activeId=null;}
async function updateCase(status){const id=activeId;if(!id)return;try{applyState(await request("/api/review",{id,status}));openTransaction(id);notify("Sample review updated: "+id);}catch(e){notify(e.message)}}
function log(text){logs.unshift({at:new Date().toLocaleTimeString("en-GB"),text});renderAgents();}
async function request(url,payload){
 const response=await fetch(url,payload===undefined?{}:{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
 const data=await response.json();if(!response.ok)throw new Error(data.error||"Service request failed.");return data;
}
function applyState(state){
 transactions=state.rows;logs=state.events;serviceReady=true;
 const m=state.summary;
 $("totalMetric").textContent=m.count.toLocaleString();
 $("flaggedMetric").textContent=m.flagged;
 $("volumeMetric").textContent=money(m.volume);
 $("coverageMetric").textContent=m.high;
 $("riskScore").textContent=m.index;
 const pct=n=>m.count?Math.round(n/m.count*100):0;
 const low=pct(m.low),medium=pct(m.medium),high=pct(m.high);
 $("lowPct").textContent=low+"%";$("mediumPct").textContent=medium+"%";$("highPct").textContent=high+"%";
 document.querySelector(".donut").style.background=`conic-gradient(var(--teal) 0 ${low}%,var(--amber) ${low}% ${low+medium}%,var(--red) ${low+medium}% 100%)`;
 $("connectionText").textContent="Local rules connected";
 $("logMode").textContent=state.mode==="llm"?"LangGraph + rules":"Local rules";
 $("analysisMode").options[1].disabled=!state.live.ready;
 $("integrationStatus").textContent=state.live.ready?"Python and provider configuration detected.":"LangGraph unavailable: install Python dependencies and configure OpenRouter, Langfuse and a model.";
 $("pipelineStatus").textContent="Backend ready · synthetic data";
 render();
}
async function connect(){
 try{applyState(await request("/api/state"));}catch(e){$("connectionText").textContent="Service unavailable";$("integrationStatus").textContent="Backend unavailable.";notify("Backend unavailable. Restart the local server.");}
}
async function simulate(){
 if(running)return;
 const mode=$("analysisMode").value;
 if(mode==="llm"&&!window.confirm("Send synthetic sample transactions to the configured OpenRouter and Langfuse providers? API usage may incur charges."))return;
 running=true;$("runBtn").disabled=true;$("runBtn").textContent="Analyzing…";
 const nodes=[...document.querySelectorAll(".node")];nodes.forEach(n=>n.classList.add("active"));
 $("pipelineStatus").textContent="Analysis request in progress";
 try{
  const state=await request("/api/analyze",{mode});applyState(state);
  $("pipelineStatus").textContent="Analysis complete";
  notify(mode==="llm"?"LangGraph analysis and local rules completed.":"Local risk analysis completed using synthetic records.");
  navigate("agents");
 }catch(e){notify(e.message);await connect();}
 finally{nodes.forEach(n=>n.classList.remove("active"));running=false;$("runBtn").disabled=false;$("runBtn").textContent="▶   Run detection";}
}
function exportCSV(){
  const cols=["id","merchant","channel","amount","risk","status"], csv=[cols.join(","),...transactions.map(t=>cols.map(c=>'"'+String(t[c]).replaceAll('"','""')+'"').join(","))].join("\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv"})),a=document.createElement("a");a.href=url;a.download="spageit-demo-transactions.csv";a.click();URL.revokeObjectURL(url);notify("Synthetic transaction report exported.");
}
document.addEventListener("click",e=>{
  const nav=e.target.closest("[data-view]");if(nav)navigate(nav.dataset.view);
  const go=e.target.closest("[data-go]");if(go)navigate(go.dataset.go);
  const tx=e.target.closest("[data-id]");if(tx)openTransaction(tx.dataset.id);
});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeDrawer();if(e.key==="Enter"&&e.target.matches("[data-id]"))openTransaction(e.target.dataset.id);if(e.ctrlKey&&e.key.toLowerCase()==="k"){e.preventDefault();navigate("transactions");$("filterInput").focus()}});
$("searchBtn").onclick=()=>{navigate("transactions");$("filterInput").focus()};$("notifications").onclick=()=>navigate("alerts");$("profileBtn").onclick=()=>navigate("settings");$("menuBtn").onclick=()=>$("sidebar").classList.toggle("open");$("closeDrawer").onclick=closeDrawer;$("overlay").onclick=e=>{if(e.target===$("overlay"))closeDrawer()};
$("runBtn").onclick=simulate;$("exportBtn").onclick=exportCSV;$("reportExport").onclick=exportCSV;
$("resetBtn").onclick=async()=>{try{applyState(await request("/api/reset",{}));notify("Sample data restored.");}catch(e){notify(e.message)}};
["filterInput","riskFilter","statusFilter"].forEach(id=>$(id).addEventListener("input",renderTables));
$("range").onchange=()=>{const d=+$("range").value;$("trendTotal").textContent=({7:12480,14:24860,30:55214})[d].toLocaleString();drawRisk(d)};
window.addEventListener("resize",()=>{if(currentView==="overview")drawRisk(+$("range").value)});
render();drawRisk();connect();
document.querySelector(".brand").addEventListener("click",e=>{e.preventDefault();navigate("overview")});



