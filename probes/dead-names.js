/* names a file of engine/ or ui/ defines (functions, consts, export keys) that no code outside a comment or a string ever reads: `private` = never
   named again in its own file; `export` = only the export list names it, and no other file of the page, the server or tools does (drills alone may).
   Run from the repo root: node <this>. A property read by a computed name (o[k]) cannot be seen: check each before it goes. */
const fs=require("fs"),cp=require("child_process"),path=require("path");const S=require(process.cwd()+"/tools/strip.js");
const L=(d,x=/\.js$/)=>fs.readdirSync(d).filter(f=>x.test(f)).map(f=>d+"/"+f);
const mine=[...L("engine"),...L("ui"),"ui/worker/ai.js"];
const others=["play.html","data/site.js",...cp.execSync("git ls-files server tools").toString().split("\n").filter(f=>/\.(js|ts)$/.test(f)&&fs.existsSync(f)&&!/dist\//.test(f))];
const T={};mine.forEach(f=>T[f]=S.js(fs.readFileSync(f,"utf8"),f));others.forEach(f=>T[f]=fs.readFileSync(f,"utf8").replace(/\/\*[\s\S]*?\*\//g,"").replace(/(^|\s)\/\/.*$/gm,""));
const tests=L("test").concat(L("test/helpers")).map(f=>[f,fs.readFileSync(f,"utf8")]);
const count=(t,k)=>(t.match(new RegExp("(?<![\\w$])"+k.replace(/\$/g,"\\$")+"(?![\\w$])","g"))||[]).length;
for(const f of mine){const t=T[f],names=new Set();
 for(const m of t.matchAll(/(?:^|[;{}\n])(?:async )?function ([\w$]+)\(/g))names.add(m[1]);
 for(const m of t.matchAll(/(?:^|[;{}\n])(?:const|let|var) ([\w$]+)=/g))names.add(m[1]);
 for(const m of t.matchAll(/(?:^|[;{}\n,])([\w$]+):(?:function|\(|[\w$]+=>)/g))names.add(m[1]);
 for(const k of names){const own=count(t,k);if(own===1){const o=Object.keys(T).filter(g=>g!==f&&count(T[g],k));const te=tests.filter(([,x])=>count(x,k)).length;if(!o.length)console.log("private",f,k,"tests "+te)}
  else if(own===2){const ret=t.lastIndexOf("return{")>=0?t.slice(t.lastIndexOf("return{")):"";const ex=count(ret,k);const o=Object.keys(T).filter(g=>g!==f&&count(T[g],k));const te=tests.filter(([,x])=>count(x,k)).map(x=>x[0].replace("test/",""));if(ex&&!o.length)console.log("export ",f,k,"tests: "+te.join(" "))}}}
