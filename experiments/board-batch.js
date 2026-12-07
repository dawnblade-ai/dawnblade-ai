// usage: node runab.js <list.json> <logdir> [jobs]; list = [[hero, cutArray, extraArgs[]]...]; run from the worktree
const cp=require("child_process"),fs=require("fs"),path=require("path");
const list=JSON.parse(fs.readFileSync(process.argv[2],"utf8")),dir=process.argv[3],J=+(process.argv[4]||4);
let i=0,live=0;
function next(){ if(i>=list.length){ if(!live) fs.writeFileSync(path.join(dir,"ALL.done"),"1"); return; }
  const k=i++,[h,cut,extra]=list[k]; live++;
  const out=fs.openSync(path.join(dir,`ab-${h}-${k}.log`),"w");
  const p=cp.spawn("node",["tools/board-ab.js",h,JSON.stringify(cut),...extra],{stdio:["ignore",out,out]});
  p.on("exit",()=>{live--;next();}); }
for(let j=0;j<J;j++) next();
