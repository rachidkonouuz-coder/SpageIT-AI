const {test}=require("node:test");
const assert=require("node:assert/strict");
const {scoreTransaction,analyze,summarize}=require("../api/analysis.cjs");
const {records}=require("../api/demo.cjs");
const routes=require("../api/routes.cjs");
const {Readable}=require("node:stream");
function call(method,url,body){
 const req=Readable.from(body===undefined?[]:[JSON.stringify(body)]);req.method=method;
 return new Promise((resolve,reject)=>{let status;const res={writeHead:s=>{status=s},end:x=>resolve({status,body:JSON.parse(x)})};routes.handle(req,res,url).catch(reject);});
}
test("normal transaction produces no signal",()=>assert.equal(scoreTransaction(records[2]).risk,0));
test("high anomaly is scored and flagged",()=>{const result=scoreTransaction(records[0]);assert.equal(result.risk,100);assert.equal(result.status,"Review");assert.ok(result.signals.length>=5)});
test("all scores within range and summary consistent",()=>{const rows=analyze(records);assert.ok(rows.every(r=>r.risk>=0&&r.risk<=100));const s=summarize(rows);assert.equal(s.low+s.medium+s.high,s.count);assert.equal(s.count,8)});
test("state returns sample records and provider availability",async()=>{const r=await call("GET","/api/state");assert.equal(r.status,200);assert.equal(r.body.rows.length,8);assert.equal(typeof r.body.live.ready,"boolean")});
test("local run, analyst review, reset sync",async()=>{const r=await call("POST","/api/analyze",{mode:"local"});assert.equal(r.status,200);assert.equal(r.body.mode,"local");const id=records[0].id;const rev=await call("POST","/api/review",{id,status:"Cleared"});assert.equal(rev.body.rows[0].status,"Cleared");const again=await call("POST","/api/analyze",{mode:"local"});assert.equal(again.body.rows[0].status,"Cleared");const reset=await call("POST","/api/reset",{});assert.equal(reset.body.rows[0].status,"Review")});
test("reject invalid mode and review requests",async()=>{assert.equal((await call("POST","/api/analyze",{mode:"invalid"})).status,400);assert.equal((await call("POST","/api/review",{id:"bad",status:"Cleared"})).status,400)});
const {presets}=require("../api/scenarios.cjs");
test("scenario preview adds no record; submission changes the dataset and graph account",async()=>{
 await call("POST","/api/reset",{});
 const input={...presets.large,preset:"large"};
 const result=await call("POST","/api/scenario/preview",input);
 assert.equal(result.status,200);assert.ok(result.body.result.risk>=60);
 assert.equal((await call("GET","/api/state")).body.rows.length,8);
 const added=await call("POST","/api/scenario",input);
 assert.equal(added.status,200);assert.equal(added.body.rows.length,9);
 assert.equal(added.body.rows[0].id,added.body.addedId);assert.equal(added.body.rows[0].account,"ACC-1002");
 const rerun=await call("POST","/api/analyze",{mode:"local"});assert.equal(rerun.body.rows.length,9);
 await call("POST","/api/reset",{});
});
test("scenario input rejects invalid numeric, type and account data",async()=>{
 const input={...presets.everyday,preset:"everyday"};
 assert.equal((await call("POST","/api/scenario/preview",{...input,amount:-1})).status,400);
 assert.equal((await call("POST","/api/scenario/preview",{...input,newDevice:"yes"})).status,400);
 assert.equal((await call("POST","/api/scenario",{...input,account:"real-account"})).status,400);
});
test("independent session creates isolated state",async()=>{
 const a=routes.createSession(),b=routes.createSession();
 const req=Readable.from([JSON.stringify({id:"TX-02481",status:"Cleared"})]);req.method="POST";
 await a.handle(req,{writeHead(){},end(){}}, "/api/review");
 assert.equal(a.snapshot().rows[0].status,"Cleared");
 assert.equal(b.snapshot().rows[0].status,"Review");
});
