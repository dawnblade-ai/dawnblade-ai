

































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnHouse=factory();
})(typeof self !=="undefined"?self:this,function(){

const HEAD_MAX=10,BAN_MAX=64,HERO_RE= /^[a-z0-9]{1,32}$/;

const VALUES={
life:[0,10,30,40],headTo:[1,0],rope:["normal","off","slow","fast"],match:[15,0,10,25],
rounds:[1,3],next:["any","loser","same"],open:[false,true],back:[false,true],
boards:[true,false],first:["throw","host","guest","random"],heroes:["own","same","random","draft"]
};
const KEYS=["life","head","headTo","rope","match","boards","first","heroes","ban","rounds","next","open","back"];
const STANDARD=Object.freeze({life:0,head:0,headTo:1,rope:"normal",match:15,boards:true,first:"throw",heroes:"own",ban:Object.freeze([]),
rounds:1,next:"any",open:false,back:false});

function readRules(x){
if(!x||typeof x !=="object"||Array.isArray(x)||Object.keys(x).length !==KEYS.length)return null;
for(const k of Object.keys(VALUES))if(!Object.prototype.hasOwnProperty.call(x,k)||VALUES[k].indexOf(x[k])< 0)return null;
if(!Number.isInteger(x.head)||x.head < 0||x.head > HEAD_MAX||(x.head===0&&x.headTo !==1))return null;
if(x.heroes==="draft"&&(x.first !=="throw"||x.rounds !==1||x.next !=="any"))return null;
if(!Array.isArray(x.ban)||x.ban.length > BAN_MAX||!x.ban.every((h,i)=> typeof h==="string"&&HERO_RE.test(h)&&(i===0||x.ban[i - 1]< h)))return null;
const out={};KEYS.forEach(k=>{out[k]=k==="ban"?x.ban.slice():x[k];});
return out;
}
function makeRules(p){
const s={...STANDARD,ban:[],...(p||{})};
s.head=Math.max(0,Math.min(HEAD_MAX,Math.floor(Number(s.head))||0));if(!s.head)s.headTo=1;
if(s.heroes==="draft")Object.assign(s,{first:"throw",rounds:1,next:"any"});
s.ban=Array.from(new Set(Array.isArray(s.ban)?s.ban.map(String):[])).sort();
const o={};KEYS.forEach(k=>{o[k]=s[k];});
return readRules(o)||readRules(STANDARD);
}
const sameRules=(a,b)=>{const x=readRules(a),y=readRules(b);return !!x&&!!y&&JSON.stringify(x)===JSON.stringify(y);};
const notStandard=s=>{const r=readRules(s);return r?KEYS.filter(k=> k !=="headTo"&&JSON.stringify(r[k])!==JSON.stringify(STANDARD[k])):[];};
const clockOf=s=>{const r=readRules(s);return{match:r&&r.match?r.match * 60:false,rope:r&&r.rope !=="off"?r.rope:false,cup:false};};
const houseRules=s=>{const r=readRules(s);return !!r&&!!(r.life||r.head||r.open||r.back);};
const heroless=r=> !!r&&(r.heroes==="random"||r.heroes==="draft");
const DRAFTED=Object.freeze(makeRules({heroes:"draft"}));
const QUIET=Object.freeze(makeRules({rope:"off",match:0}));

return{KEYS,VALUES,HEAD_MAX,STANDARD,DRAFTED,QUIET,readRules,makeRules,sameRules,notStandard,clockOf,houseRules,heroless};
});
