
































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnRNG=factory();
})(typeof self!=="undefined"?self:this,function(){





function step(s){
s=(s + 0x6D2B79F5)|0;
let t=Math.imul(s ^(s >>> 15),1|s);
t=(t + Math.imul(t ^(t >>> 7),61|t))^ t;
return{s,v:((t ^(t >>> 14))>>> 0) / 4294967296};
}




function seedFrom(x){
if(typeof x==="number"&&isFinite(x))return x >>> 0;
const str=String(x==null?"":x);
let h=0x811c9dc5;
for(let i=0;i < str.length;i++){
h ^=str.charCodeAt(i);
h=Math.imul(h,0x01000193);
}
return h >>> 0;
}



function make(seed){
const sd=seedFrom(seed==null?Date.now():seed);
return{seed:sd,s:sd,n:0};
}


function restore(o){
if(!o||typeof o !=="object")return make(0);
const sd=seedFrom(o.seed==null?0:o.seed);
return{seed:sd,s:(o.s==null?sd:o.s|0),n:o.n|0};
}


function next(rng){
const r=rng||make(0);
const{s,v}=step(r.s|0);
return{rng:{seed:r.seed,s,n:(r.n|0)+ 1},v};
}




function int(rng,max){
const{rng:r2,v}=next(rng);
const m=Math.floor(max);
return{rng:r2,v:m > 0?Math.floor(v * m):0};
}


function roll(rng,sides){
const{rng:r2,v}=int(rng,sides);
return{rng:r2,v:v + 1};
}



function pick(rng,arr){
const list=arr||[];
const{rng:r2,v:i}=int(rng,list.length);
return{rng:r2,i:list.length?i:-1,v:list.length?list[i]:undefined};
}



function shuffle(rng,arr){
const x=(arr||[]).slice();
let r=rng;
for(let i=x.length - 1;i > 0;i--){
const out=int(r,i + 1);
r=out.rng;
const j=out.v;
const t=x[i];x[i]=x[j];x[j]=t;
}
return{rng:r,arr:x};
}

return{step,seedFrom,make,restore,next,int,roll,pick,shuffle};
});
