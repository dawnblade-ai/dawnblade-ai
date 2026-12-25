













(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnUISettle=factory();
})(typeof self !=="undefined"?self:this,function(){

function line(x){
const{srv,seat,L,fault,emit}=x,GRACE_MS=x.graceMs||20000;
let pinning=false,verifying=false,verified=false,dead=false,recT=null,clmT=null;
const seedC=()=> seat===0?x.lob().seedC:undefined;


function pin(k,then){
if(pinning||dead)return;
pinning=true;
srv.commit(k.msg.c,seedC(),k.msg.pk).then(r=>{
if(dead)return;
if(!r.ok)return fault(k.msg.pk?"The server would not take this seat's deck commitment (" + r.refused + ") — leave and look for another game."
:"This browser cannot sign a ranked game. Open Dawnblade in Safari or Chrome and look for another game.");
then();
},e=>{if(!dead)fault("Could not reach the server to commit this seat's deck — leave and look for another game.");});
}

function verify(then){
if(verifying||verified||dead)return;
const lob=x.lob();
const same=c=> !!c&&c.seedC===lob.seedC&&[0,1].every(i=> c.deckCs[i]===lob.deckCs[i]&&!!c.pks&&c.pks[i]===lob.pks[i]);

if(same(srv.lean().commits)){verified=true;return then();}
verifying=true;
srv.commit(lob.deckCs[seat],seedC(),lob.pks[seat]).then(r=>{
verifying=false;
if(dead)return;
if(r.ok&&same(srv.lean().commits)){verified=true;return then();}
fault("The other phone showed this table a deck the server never saw — this ranked game cannot be played. Leave and look for another.");
},e=>{verifying=false;if(!dead)fault("Could not reach the server to check the other player's deck — leave and look for another game.");});
}


function record(rec,tries){
if(dead)return;
tries=tries||0;
srv.submit(rec).then(r=>{
if(dead)return;
if(r.ok&&r.waiting){
const left=Number.isFinite(r.wait)?Math.max(0,r.wait):120000,soon=[2000,4000,8000][tries];
recT=setTimeout(()=>{recT=null;record(rec,tries + 1);},soon !=null&&soon < left?soon:left + 500);
return emit({t:"record",state:"waiting"});
}
emit(r.ok?{t:"record",state:r.disputed?"disputed":"settled"}:{t:"record",state:"refused",why:r.refused});
},e=>{if(!dead)emit({t:"record",state:"failed",why:(e&&e.why)||"unavailable"});});
}


function link(st){
const lob=x.lob(),sess=x.sess();
if(!srv.claim||!lob||!lob.lean||!sess||x.over()||dead)return;
if(st==="connected"){if(clmT){clearTimeout(clmT);clmT=null;}return;}
const g=sess.state();
if((st==="closed"||st==="error")&&!clmT&&!(g&&g.over))clmT=setTimeout(()=>{clmT=null;if(!x.up())claim();},GRACE_MS);
}


function claim(){
const sess=x.sess();
if(dead||!srv.claim||!sess)return;
const g=sess.state();
if(x.up()&&!(g&&g.over))return;
let half=null;
try{half=L.leanRecord(x.lob(),sess.log(),{half:seat,deckSeed:x.deckSeed(),match:x.match(),over:g&&g.over,turns:g&&g.turn,proof:sess.proof()});}catch(e){half=null;}
if(!half)return;
srv.claim(half,g&&Number.isInteger(g.turn)?g.turn:0).then(r=>{
if(dead)return;
if(r.ok&&r.waiting){
if(clmT)clearTimeout(clmT);
clmT=setTimeout(()=>{clmT=null;claim();},Math.max(0,Number.isFinite(r.wait)?r.wait:120000)+ 500);
return emit({t:"record",state:"waiting",claim:true,wait:r.wait});
}
emit(r.ok?{t:"record",state:r.disputed?"disputed":"settled",claim:true}:{t:"record",state:"refused",why:r.refused,claim:true});
},e=>{if(!dead)emit({t:"record",state:"failed",why:(e&&e.why)||"unavailable",claim:true});});
}
return{pin,verify,verified:()=> verified,record,link,claim,
stop(){dead=true;if(recT){clearTimeout(recT);recT=null;}if(clmT){clearTimeout(clmT);clmT=null;}}};
}
return{line};
});
