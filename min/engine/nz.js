















(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnNZ=factory();
})(typeof self !=="undefined"?self:this,function(){

const H=3600000,D=24 * H;
const dowOf=ms=> new Date(ms).getUTCDay();

function offset(ms){
const y=new Date(ms).getUTCFullYear();
const sep30=Date.UTC(y,8,30),apr1=Date.UTC(y,3,1);
const on=sep30 - dowOf(sep30)* D - 10 * H,off=apr1 +(7 - dowOf(apr1))% 7 * D - 10 * H;
return ms >=on||ms < off?13:12;
}
function clockAt(ms){
const x=new Date(ms + offset(ms)* H);
return{y:x.getUTCFullYear(),m:x.getUTCMonth(),d:x.getUTCDate(),dow:x.getUTCDay(),h:x.getUTCHours(),min:x.getUTCMinutes()};
}
function day(ms){return new Date(ms + offset(ms)* H).toISOString().slice(0,10);}
function at(y,m,d,h){
const wall=Date.UTC(y,m,d,h||0),t=wall - 13 * H;
return offset(t)===13?t:wall - 12 * H;
}
function midnight(ms){const p=clockAt(ms);return at(p.y,p.m,p.d + 1,0);}

return{offset,day,clockAt,at,midnight};
});
