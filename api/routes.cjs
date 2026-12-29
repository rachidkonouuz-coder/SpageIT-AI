const {records}=require("./demo.cjs");
const {scenario,preview,presets}=require("./scenarios.cjs");
const {analyze,summarize}=require("./analysis.cjs");
const python=require("./python.cjs");
function createSession(){
let batch=structuredClone(records),rows=analyze(batch),running=false,lastMode="local",events=[],sequence=2482;
function event(text){events.unshift({at:new Date().toISOString().slice(11,19),text});events=events.slice(0,30);}
event("Local rule engine ready. Synthetic dataset loaded.");
function snapshot(){return {rows,summary:summarize(rows),events,mode:lastMode,live:python.availability(),running};}
function send(res,status,data){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(data));}
async function body(req){let content="";for await(const val of req){content+=val;if(content.length>2048)throw new Error("Request too large");}return content?JSON.parse(content):{};}
async function handle(req,res,pathname){
 if(pathname==="/api/state"&&req.method==="GET")return send(res,200,snapshot());
 if(pathname==="/api/analyze"&&req.method==="POST"){
  if(running)return send(res,409,{error:"An analysis is already running."});
  let input;try{input=await body(req)}catch{return send(res,400,{error:"Invalid request."})}
  const mode=input.mode;
  if(!["local","llm"].includes(mode))return send(res,400,{error:"Unknown analysis mode."});
  if(mode==="llm"&&!python.availability().ready)return send(res,503,{error:"Python environment or API credentials are missing."});
  running=true;
  try{
   event("Data intake: validated "+batch.length+" synthetic transactions.");
   const next=analyze(batch);
   event("Local risk rules calculated scores and evidence.");
   if(mode==="llm"){
    event("LangGraph investigation started on synthetic data.");
    const result=await python.analyzeWithPython(batch);
    const ids=new Set(result.flagged);
    for(const t of next){t.llmFlagged=ids.has(t.id);if(t.llmFlagged){t.status="Review";t.signals.push("LangGraph flagged this record for human review.")}}
    event("LangGraph completed with "+ids.size+" flags. Session "+result.session+".");
   }
   for(const t of next){const prev=rows.find(r=>r.id===t.id);if(prev?.manualReview)t.status=prev.status,t.manualReview=true;}
   rows=next;lastMode=mode;event("Case queue updated. Human review required for open flags.");
   running=false;return send(res,200,snapshot());
  }catch(err){event("Analysis failed; previous results retained.");running=false;return send(res,502,{error:err.message});}
 }
 if(pathname==="/api/scenarios"&&req.method==="GET")return send(res,200,{presets});
 if(pathname==="/api/scenario/preview"&&req.method==="POST"){
  try{return send(res,200,{result:preview(await body(req))});}catch(err){return send(res,400,{error:err.message});}
 }
 if(pathname==="/api/scenario"&&req.method==="POST"){
  if(running)return send(res,409,{error:"Analysis in progress."});
  if(batch.length>=50)return send(res,409,{error:"Demo limit reached; reset sample data before adding more."});
  try{
   const input=await body(req),id="TX-"+String(sequence).padStart(5,"0"),record=scenario(input,id),result=preview(input);
   sequence++;batch.unshift(record);rows.unshift({...result,id});lastMode="local";
   event(id+" created in the scenario lab; local risk score "+result.risk+".");
   return send(res,200,{...snapshot(),addedId:id});
  }catch(err){return send(res,400,{error:err.message});}
 }
 if(pathname==="/api/review"&&req.method==="POST"){
  let input;try{input=await body(req)}catch{return send(res,400,{error:"Invalid request."})}
  const row=rows.find(r=>r.id===input.id);
  if(!row||!["Cleared","Escalated"].includes(input.status))return send(res,400,{error:"Invalid review."});
  row.status=input.status;row.manualReview=true;event(row.id+" marked "+row.status.toLowerCase()+" by demo analyst.");return send(res,200,snapshot());
 }
 if(pathname==="/api/reset"&&req.method==="POST"){
  if(running)return send(res,409,{error:"Analysis in progress."});
  batch=structuredClone(records);rows=analyze(batch);sequence=2482;lastMode="local";events=[];event("Synthetic dataset restored.");return send(res,200,snapshot());
 }
 return send(res,404,{error:"Endpoint not found."});
}
return {handle,snapshot};
}
module.exports={...createSession(),createSession};


