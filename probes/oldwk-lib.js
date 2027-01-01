/* an old engine over WebDriver, the real page over http with the CDNs answered from PAGE_DEPS */
const http=require("http"),fs=require("fs"),path=require("path"),cp=require("child_process");
const ROOT=process.env.R||"/home/user/dawnblade-ai";
const {makeAnswer,depsDir}=require(ROOT+"/tools/page.js");
const TYPES={html:"text/html",js:"text/javascript",css:"text/css",svg:"image/svg+xml",png:"image/png",webp:"image/webp",json:"application/json",webmanifest:"application/json"};
const answer=makeAnswer(depsDir());
function site(edit){return new Promise(res=>{const s=http.createServer((q,r)=>{
  const u=decodeURIComponent(q.url);
  if(u.startsWith("/x/")){const a=answer("https://"+u.slice(3),/\.(png|webp|jpg)/.test(u)?"image":"");let b=a.body;if(/css|javascript/.test(a.contentType||""))b=Buffer.from(String(b).replace(/https:\/\/(fonts\.gstatic\.com|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com)\//g,"/x/$1/"));r.writeHead(a.status||200,{"content-type":a.contentType||"text/plain","access-control-allow-origin":"*"});return r.end(b);}
  const p=u.split("?")[0],f=path.join(ROOT,p);if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end();}
  let b=fs.readFileSync(f);const t=TYPES[f.split(".").pop()]||"application/octet-stream";
  if(/html|javascript/.test(t)){b=String(b).replace(/https:\/\/(fonts\.gstatic\.com|unpkg\.com|cdn\.jsdelivr\.net|fonts\.googleapis\.com)\//g,"/x/$1/").replace(/https:\/\/legendstory-production-s3-public\.s3\.amazonaws\.com\//g,"/x/legendstory-production-s3-public.s3.amazonaws.com/");if(edit)b=edit(p,b);b=Buffer.from(b);}
  r.writeHead(200,{"content-type":t});r.end(b);}).listen(0,"127.0.0.1",()=>res(s));});}
const DIR=process.env.OLD_WEBKIT||"/tmp/claude-0/s/806195266006/scratchpad/oldwk/webkit-1724/minibrowser-wpe";
async function open(){
  const port=await new Promise(r=>{const s=require("net").createServer().listen(0,"127.0.0.1",()=>{const p=s.address().port;s.close(()=>r(p));});});
  const drv=cp.spawn(DIR+"/WPEWebDriver",["--port="+port,"--host=127.0.0.1"],{stdio:"ignore"});
  const B="http://127.0.0.1:"+port;
  const q=async(m,p,b)=>{const r=await fetch(B+p,{method:m,headers:{"content-type":"application/json"},body:b?JSON.stringify(b):undefined});const j=await r.json();if(j.value&&j.value.error)throw new Error(JSON.stringify(j.value).slice(0,500));return j.value;};
  let s;for(let i=0;;i++){try{s=await q("POST","/session",{capabilities:{alwaysMatch:{"wpe:browserOptions":{binary:DIR+"/MiniBrowser",args:["--headless","--automation"]}}}});break;}catch(e){if(i>20)throw e;await new Promise(r=>setTimeout(r,250));}}
  const id=s.sessionId,S=`/session/${id}`;
  const X={go:u=>q("POST",S+"/url",{url:u}),
    run:(f,...args)=>q("POST",S+"/execute/sync",{script:typeof f==="string"?f:"return ("+f+").apply(null,arguments)",args}),
    until:async(f,ms,...a)=>{for(const end=Date.now()+(ms||15000);;){const v=await X.run(f,...a);if(v)return v;if(Date.now()>end)throw new Error("never: "+f);await new Promise(r=>setTimeout(r,100));}},
    see:(b,ms)=>X.until(b=>!!document.querySelector('[data-b="'+b+'"]'),ms,b),
    tap:b=>X.run(b=>{const e=document.querySelector('[data-b="'+b+'"]');if(!e)throw new Error("no "+b);e.click();return true;},b),
    text:sel=>X.run(s=>{const e=document.querySelector(s||"body");return e?e.innerText:null;},sel),
    bs:()=>X.run(()=>[...document.querySelectorAll("[data-b]")].map(e=>e.getAttribute("data-b")).join(" ")),
    shot:async f=>fs.writeFileSync(f,Buffer.from(await q("GET",S+"/screenshot"),"base64")),
    wait:ms=>new Promise(r=>setTimeout(r,ms)),
    close:async()=>{try{await q("DELETE",S);}catch(e){}drv.kill();}};
  return X;}
/* errors are caught from the first byte on */
const EARS='<script>window.__errs=[];addEventListener("error",function(e){__errs.push((e.message||(e.target&&(e.target.src||e.target.href)))+" @"+(e.filename||"").replace(/.*\\/min/,"min")+":"+e.lineno)},true);addEventListener("unhandledrejection",function(e){__errs.push("rejected: "+(e.reason&&e.reason.message||e.reason))});</script>';
module.exports={site,open,EARS,ROOT};
