/* exports of engine/ and ui/ that nothing in play.html's own files, the server or tools reads (tests alone do) */
const fs=require("fs"),cp=require("child_process");const L=(d,x=/\.js$/)=>fs.readdirSync(d).filter(f=>x.test(f)).map(f=>d+"/"+f);
const app=[...L("engine"),...L("ui"),"play.html","data/site.js",...cp.execSync("git ls-files server tools").toString().split("\n").filter(f=>/\.(js|ts)$/.test(f)&&fs.existsSync(f))].filter((f,i,a)=>a.indexOf(f)===i&&!/dist\//.test(f));
const T={};app.forEach(f=>T[f]=fs.readFileSync(f,"utf8").replace(/\/\*[\s\S]*?\*\//g,""));
let out=[];for(const f of [...L("engine")]){let m;try{m=require(process.cwd()+"/"+f)}catch(e){continue}
 for(const k of Object.keys(m)){const re=new RegExp("\\b"+k.replace(/\$/g,"\\$")+"\\b","g");const own=(T[f].match(re)||[]).length;const others=app.filter(g=>g!==f&&re.test((re.lastIndex=0,T[g])));if(!others.length&&own<=2)out.push(f+":"+k+" own "+own);}}
console.log(out.length,"\n"+out.join("\n"));
