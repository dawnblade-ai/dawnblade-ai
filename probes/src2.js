/* node src2.js : 34 games, every hero on each side: losses with no source, or a source no line of the step names */
const R=process.env.ROOT||"/home/user/dawnblade-ai/";const U=require(R+"test/helpers/uigames.js"),A=require(R+"engine/announce.js");
const H="kayo iyslander viserai dash bravo azalea dorinthea fai enigma arakni blaze boltyn briar gravy lyath viserai_bw prism".split(" ");
let tot=0;const ex={};const put=(k,t)=>{const x=ex[k]=ex[k]||{n:0,t:[]};x.n++;if(x.t.length<5)x.t.push(t);};
const pt=+process.argv[2]||0;
H.forEach((h,i)=>{if(i%4!==pt)return;for(const d of [5,8]){let g;try{g=U.play(h,H[(i+d)%17],"s"+i+d,i%2);}catch(e){console.log(h,e.message);continue;}
 for(const st of g.steps)for(const m of A.marks(st)){if(m.delta>=0)continue;tot++;const ls=A.newShared(st.prev,st.next,0);const d=ls.filter(t=>/damage|lose|life|\{h\}/i.test(t)).join(" / ").slice(0,300);
  if(!m.source)put("none",(st.action||{}).t+" "+m.delta+" "+d);else if(/ \+ /.test(m.source))put("two",m.delta+" "+m.source+" | "+d);else if(!ls.some(t=>t.includes(m.source)&&/damage|lose/.test(t)))put("unsaid",m.delta+" "+m.source+" | "+d);}}});
console.log("losses",tot);for(const k in ex)console.log(k,ex[k].n,"\n  "+ex[k].t.join("\n  "));
