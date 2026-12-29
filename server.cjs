const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const {createSession}=require("./api/routes.cjs");
const root=path.resolve(__dirname,"web");
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8"};
const sessions=new Map(), ttl=30*60*1000, maxSessions=250;
const hosted=process.env.SPAGEIT_PUBLIC==="1"||Boolean(process.env.RAILWAY_ENVIRONMENT);
function sessionFor(req,res){
 const now=Date.now();
 for(const [session,record] of sessions)if(now-record.touched>ttl)sessions.delete(session);
 const match=(req.headers.cookie||"").match(/(?:^|;\s*)spageit_session=([a-f0-9]{48})(?:;|$)/);
 let id=match?.[1],record=id&&sessions.get(id);
 if(!record){
  if(sessions.size>=maxSessions)sessions.delete(sessions.keys().next().value);
  id=crypto.randomBytes(24).toString("hex");
  record={api:createSession(),touched:now};sessions.set(id,record);
  res.setHeader("Set-Cookie",`spageit_session=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=1800${hosted?"; Secure":""}`);
 }
 record.touched=now;
 return record.api;
}
function json(res,status,content){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(content));}
const server=http.createServer((req,res)=>{
 res.setHeader("X-Content-Type-Options","nosniff");
 res.setHeader("Referrer-Policy","same-origin");
 res.setHeader("X-Frame-Options","DENY");
 res.setHeader("Content-Security-Policy","default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'");
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname)}catch{return json(res,400,{error:"Invalid request"})}
 if(pathname==="/health")return json(res,200,{status:"ok",mode:hosted?"public-demo":"local"});
 if(pathname.startsWith("/api/")){
  if(req.method==="POST"){
   const origin=req.headers.origin;
   if(origin){try{if(new URL(origin).host!==req.headers.host)return json(res,403,{error:"Cross-origin request rejected."})}catch{return json(res,403,{error:"Invalid origin."})}}
  }
  return sessionFor(req,res).handle(req,res,pathname).catch(()=>{if(!res.headersSent)json(res,500,{error:"Server error"})});
 }
 if(!["GET","HEAD"].includes(req.method))return json(res,405,{error:"Method not allowed"});
 if(pathname==="/")pathname="/index.html";
 const file=path.resolve(root,"."+pathname);
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end("Not found")}
 res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream","Cache-Control":"no-cache"});
 if(req.method==="HEAD")return res.end();
 fs.createReadStream(file).pipe(res);
});
const port=Number(process.env.PORT||4173);
server.listen(port,hosted?"0.0.0.0":"127.0.0.1",()=>console.log("SpageIT AI ready on port "+port+" ("+(hosted?"public demo":"local")+")"));
