/* node silent.js [root]: V4's census. 17 heroes in a ring of self-played games; for every step, which PUBLIC state changed, and did the page's story (beatsFor, seat 0) say or show it?
   Prints per change: times seen · times the step had no beat but draw/turn ("silent") · an example. Approximate on purpose: it finds what to look at, a still decides */
const R=process.argv[2]||"/home/user/dawnblade-ai/";const G=require(R+"test/helpers/uigames.js"),AV=require(R+"ui/announce-view.js");
const H="kayo iyslander viserai dash bravo azalea dorinthea fai enigma arakni blaze boltyn briar gravy lyath viseraibw prism".split(" ").filter(k=>G.DATA.HEROES.some(h=>h.k===k));
const T={};const hit=(k,st,ds,ex)=>{const t=T[k]=T[k]||{n:0,silent:0,kinds:{},ex:""};t.n++;const vis=ds.filter(d=>!["draw","turn"].includes(d.kind));if(!vis.length){t.silent++;if(!t.ex)t.ex=ex;}vis.forEach(d=>t.kinds[d.kind]=(t.kinds[d.kind]||0)+1);};
const by=l=>new Map((l||[]).filter(c=>c&&c.uid!=null).map(c=>[c.uid,c]));
H.forEach((a,i)=>{const b=H[(i+5)%H.length];if(a===b)return;const g=G.play(a,b,"sil"+i,i%2);
for(const st of g.steps){let ds;try{ds=AV.beatsFor(st,0,{names:g.names});}catch(e){continue;}
 for(const s of [0,1]){const p=st.prev.sides[s],n=st.next.sides[s];const w=a+"/"+b+" ";
  if(!!p.marked!==!!n.marked)hit(n.marked?"marked on":"marked off",st,ds,w);
  if((p.intimidated||[]).length<(n.intimidated||[]).length)hit("a card intimidated",st,ds,w);
  if((p.intimidated||[]).length>(n.intimidated||[]).length)hit("intimidated cards return",st,ds,w);
  if(n.hp>p.hp)hit("life gained",st,ds,w);
  if((n.res|0)>(p.res|0)&&(n.pitch||[]).length<=(p.pitch||[]).length)hit("resources without a pitch",st,ds,w);
  if((n.ap|0)>(p.ap|0)&&st.prev.turnPlayer===st.next.turnPlayer)hit("an action point gained",st,ds,w);
  for(const [z,name] of [["board","permanent"],["gear","equipment"],["allies","ally"]]){const P=by(p[z]),N=by(n[z]);
   for(const [u,c] of N)if(!P.has(u))hit(name+" arrives",st,ds,w+(c.name||(c.card&&c.card.name)||c.n));
   for(const [u,c] of P){const m=N.get(u);if(!m){hit(name+" leaves",st,ds,w+(c.name||(c.card&&c.card.name)||c.n));continue;}
    if(!!c._frozenBy!==!!m._frozenBy||!!c.frozen!==!!m.frozen)hit(name+" frozen/thawed",st,ds,w+(c.name||(c.card&&c.card.name)||c.n));
    if(!!c.tapped!==!!m.tapped||!!c.used!==!!m.used)hit(name+(m.tapped||m.used?" taps/is used":" untaps"),st,ds,w+(c.name||(c.card&&c.card.name)||c.n));
    for(const k of ["counters","ctr","verse","steam","defCtr","curDef","life","hp","plus"])if(JSON.stringify(c[k])!==JSON.stringify(m[k]))hit(name+" "+k+" changes",st,ds,w+(c.name||(c.card&&c.card.name)||c.n));}}
  const fz=x=>x&&x.arsenal&&x.arsenal._frozenBy!=null;if(!!fz(p)!==!!fz(n))hit("arsenal frozen/thawed",st,ds,w);
  if((n.banish||n.banished||[]).length>(p.banish||p.banished||[]).length)hit("a card banished",st,ds,w);
  if((n.hand||[]).length<(p.hand||[]).length&&(n.grave||[]).length>(p.grave||[]).length&&!ds.some(d=>["play","pitch","block","hit","ko","tell"].includes(d.kind)))hit("a card discarded",st,ds,w);
 }}});
Object.entries(T).sort((x,y)=>y[1].silent-x[1].silent).forEach(([k,t])=>console.log(k.padEnd(30),String(t.n).padStart(5),"silent",String(t.silent).padStart(4),"|",Object.entries(t.kinds).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x.join(" ")).join(", "),"|",t.ex));
