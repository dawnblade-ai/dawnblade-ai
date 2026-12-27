












(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root,require("../engine/clock.js"));
else root.DawnUIThink=factory(root,null);
})(typeof self !=="undefined"?self:this,function(root,C){

var EDGES=[2,5,15,30,45,75],KINDS=["turn","block","other"];
var bucket=function(s){var i=0;while(i < EDGES.length&&s >=EDGES[i])i++;return i;};

function watch(s,env,now){
env=env||root;now=now||function(){return Date.now();};
var K=C||env.DawnClock,clock=null,began=now(),hid=false,any=false,out={s:0,long:null,away:0};
KINDS.forEach(function(k){out[k]=EDGES.map(function(){return 0;}).concat(0);});
if(!K||!s||!s.onStep)return{read:function(){return null;}};
var d=env.document;
if(d&&d.addEventListener)d.addEventListener("visibilitychange",function(){if(d.hidden)hid=true;});

var skip=!!s.networked;
s.onStep(function(e){
if(e.action&&e.action.t==="back"){clock=K.openClock(e.next);began=now();hid=false;return;}
if(!clock)clock=K.openClock(e.prev);
var was=clock.now;
clock=K.step(clock,[e.seat,e.action],e.next);
if(clock.now&&was&&clock.now.id===was.id)return;
var t=now(),sec=Math.max(0,Math.floor((t - began) / 1000));
if(was&&was.seat===s.seat&&!skip){
any=true;
if(hid)out.away++;
else{out[was.kind][bucket(sec)]++;out.s +=sec;if(!out.long||sec > out.long[0])out.long=[sec,e.prev.turn|0,was.kind];}
}
began=t;hid=!!(d&&d.hidden);skip=false;
});
return{read:function(){return any?JSON.parse(JSON.stringify(out)):null;}};
}
return{watch:watch,EDGES:EDGES};
});
