const R="/home/user/dawnblade-ai/";const env=require(R+"tools/reports.js").pageEnv();env.DawnUISession=require(R+"ui/session.js");const RV=require(R+"ui/review.js"),J=env.DawnJudge,SP=env.DawnSparring;
const [hero,foe,seed,rate]=process.argv.slice(2);let x=+seed*7919+1;const rnd=()=>(x=(x*1103515245+12345)&0x7fffffff)/0x7fffffff;
let g=env.DawnUISession.deal({hero,foe,seed,first:0,askPitch:false,board:null},env).state;const actions=[];
for(let n=0;!g.over&&n<3000;n++){const s=J.waitingOn(g);if(s==null)break;let a=null;if(s===0&&!J.pendingOf(g)&&rnd()<+rate){const m=(J.moves(g,0)||[]).filter(z=>z.t!=="concede");a=m[Math.floor(rnd()*m.length)];}
 a=a||SP.act(g,s,{});let o=J.reduce(g,a,s);if(o.error){a=SP.act(g,s,{});o=J.reduce(g,a,s);}if(o.error)break;actions.push({s,a});g=o.state;}
const rec={hero,foe,seed,first:0,askPitch:false,board:null,actions};
RV.scan(rec,env,{ask:z=>SP.explain(z,0,{search:true})}).done.then(r=>{for(const d of r.diffs)if(d.cost)console.log([d.cost.gap.toFixed(1),d.cost.over||"-",d.cost.at,JSON.stringify(d.cost.d)].join(" "));
 console.log("PICK",hero,JSON.stringify(g.over),r.moments,r.diffs.length,RV.pick(r.diffs,3).map(t=>"T"+t.turn+":"+t.cost.toFixed(1)+"/"+(t.top.cost?t.top.cost.gap.toFixed(1)+(t.top.cost.over||""):"null")).join(" "));});
