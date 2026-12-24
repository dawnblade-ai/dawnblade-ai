const S=require("/home/user/dawnblade-ai/tools/strip.js"),A=require("acorn"),fs=require("fs"),z=require("zlib"),R="/home/user/dawnblade-ai/";
const files=[...fs.readdirSync(R+"engine").map(f=>"engine/"+f),...fs.readdirSync(R+"ui").map(f=>"ui/"+f),"ui/worker/ai.js"].filter(f=>/\.(js|css)$/.test(f));
let a=0,b=0,t0=Date.now(),bad=0;
const T=s=>[...A.tokenizer(s,{ecmaVersion:"latest",sourceType:"script",locations:true})].map(t=>t.type.label+"|"+(t.value&&t.value.pattern!==undefined?t.value.pattern+"/"+t.value.flags:t.value)+"|"+t.loc.start.line);
for(const f of files){const s=fs.readFileSync(R+f,"utf8");let o;try{o=S.light(f,s)}catch(e){console.log(e.message);bad++;continue}
a+=z.gzipSync(s).length;b+=z.gzipSync(o).length;
if(/js$/.test(f)){const x=T(s),y=T(o);const i=x.findIndex((v,k)=>v!==y[k]);if(i>=0||x.length!==y.length){bad++;console.log("DIFF",f,i,x[i],y[i])}
 // ast eq
 const J=t=>JSON.stringify(A.parse(t,{ecmaVersion:"latest"}),(k,v)=>k==="start"||k==="end"?undefined:typeof v==="bigint"?String(v):v);if(J(s)!==J(o)){bad++;console.log("AST",f)}}
else if(s.split("\n").length<o.split("\n").length)console.log("lines",f)}
console.log(files.length,a,b,"bad",bad,Date.now()-t0,"ms incl. acorn");
