const R="/home/user/dawnblade-ai/";const fs=require("fs"),path=require("path"),{spawn}=require("child_process");
const dir="/tmp/dawnblade-art";fs.mkdirSync(dir,{recursive:true});
const urls=[...new Set((fs.readFileSync(R+"data/pool.js","utf8")+fs.readFileSync(R+"ui/data.js","utf8")+fs.readFileSync(R+"ui/art.js","utf8")).match(/https:\/\/legendstory-production-s3-public[^"'\\ )]+\.(?:png|webp|jpg)/g)||[])];
let i=0,bad=0;const next=()=>{if(i>=urls.length)return Promise.resolve();const u=urls[i++],f=path.join(dir,Buffer.from(u).toString("hex").slice(-80)+".img");if(fs.existsSync(f))return next();return new Promise(r=>{const c=spawn("curl",["-sS","--fail","-m","30","-o",f,u]);c.on("close",k=>{if(k){bad++;try{fs.unlinkSync(f)}catch(e){}}r();});}).then(next);};
Promise.all(Array.from({length:24},next)).then(()=>console.log("urls",urls.length,"bad",bad,fs.readdirSync(dir).length));
