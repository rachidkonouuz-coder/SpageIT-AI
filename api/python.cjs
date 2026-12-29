const fs=require("node:fs");
const path=require("node:path");
const {spawn,spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,"..");
const requirements=["OPENROUTER_API_KEY","LANGFUSE_PUBLIC_KEY","LANGFUSE_SECRET_KEY","LANGFUSE_HOST","SPAGEIT_MODEL"];
const envPath=path.join(root,".env");
try{if(fs.existsSync(envPath))process.loadEnvFile(envPath)}catch{}
const python=process.env.SPAGEIT_PYTHON||(process.platform==="win32"?path.join(root,".venv","Scripts","python.exe"):path.join(root,".venv","bin","python"));
let probeCache;function availability(){
 if(process.env.SPAGEIT_PUBLIC==="1"||process.env.RAILWAY_ENVIRONMENT)return {configured:false,pythonReady:false,missing:[],ready:false,publicMode:true};
 const missing=requirements.filter(x=>!process.env[x]);
 const exists=fs.existsSync(python); if(exists&&!probeCache){const probe=spawnSync(python,["-c","import langgraph, langchain_openai, langfuse, dotenv, ulid"],{timeout:10000,windowsHide:true,stdio:"ignore"});probeCache=probe.status===0?"ok":"missing"} const pythonReady=exists&&probeCache==="ok"; return {configured:missing.length===0,pythonReady,missing,ready:missing.length===0&&pythonReady};
}
function csvValue(v){return '"'+String(v).replaceAll('"','""')+'"';}
function makeDataset(rows){
 const dir=fs.mkdtempSync(path.join(root,"outputs","analysis-"));
 const header=["transaction_id","sender_id","sender_iban","recipient_id","recipient_iban","amount","transaction_type","payment_method","timestamp","location","balance_after","description"];
 const allRows=rows.map((t,i)=>[t.id,t.account||("SYN-"+i),"SYNTH-"+(t.account||i),t.merchant,"SYNTH-MERCHANT-"+t.merchant,t.amount,t.channel,t.channel,`2026-01-15T${String(t.hour).padStart(2,"0")}:00:00Z`,"Synthetic City",Math.max(0,t.balanceBefore-t.amount),"Synthetic transaction"]);
 fs.writeFileSync(path.join(dir,"transactions.csv"),[header,...allRows].map(r=>r.map(csvValue).join(",")).join("\n"));
 const profiles=new Map();rows.forEach((t,i)=>{const account=t.account||i;if(!profiles.has(account))profiles.set(account,{iban:"SYNTH-"+account,first_name:"Sample",last_name:"User "+account,salary:t.baseline*12,residence:{city:"Synthetic City",lat:0,lng:0},description:`Typical transaction amount ${t.baseline}; usual payment attempts 1.`})});fs.writeFileSync(path.join(dir,"users.json"),JSON.stringify([...profiles.values()]));
 fs.writeFileSync(path.join(dir,"locations.json"),"[]");
 return dir;
}
async function analyzeWithPython(rows){
 if(!availability().ready)throw new Error("Python environment or credentials are missing.");
 fs.mkdirSync(path.join(root,"outputs"),{recursive:true});
 const dir=makeDataset(rows),resultPath=path.join(dir,"results.json");
 return new Promise((resolve,reject)=>{
  const child=spawn(python,[path.join(root,"api","bridge.py"),dir,resultPath],{cwd:root,env:{...process.env,PYTHONUTF8:"1"},windowsHide:true,stdio:"ignore"});
  const timer=setTimeout(()=>{child.kill();reject(new Error("LLM analysis exceeded the 90-second demo limit."));},90000);
  child.once("error",()=>{clearTimeout(timer);reject(new Error("Unable to launch Python engine."))});
  child.once("exit",code=>{clearTimeout(timer);if(code!==0)return reject(new Error("Python engine failed. Check dependencies and credentials."));try{const result=JSON.parse(fs.readFileSync(resultPath,"utf8"));resolve(result)}catch{reject(new Error("Engine returned an invalid result."))}});
 });
}
module.exports={availability,analyzeWithPython};




