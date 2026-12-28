





















(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./lobby.js"),require("./draft.js"),require("./court.js"),require("./sha256.js"));
else root.DawnParley=factory(root.DawnLobby,root.DawnDraft,root.DawnCourt,root.DawnSHA);
})(typeof self !=="undefined"?self:typeof globalThis !=="undefined"?globalThis:this,function(L,DR,Court,SHA){

const T={GRACE:45 * 1000};

const SECS={throw:30,seat:15,call:15,ban:30,pick:30,choice:10};
const WORDS_MAX=160,TEXT_MAX=32768;

const canon=v=> Array.isArray(v)?"[" + v.map(canon).join(",")+ "]":v&&typeof v==="object"?"{" + Object.keys(v).filter(k=> v[k]!==undefined).sort().map(k=> JSON.stringify(k)+ ":" + canon(v[k])).join(",")+ "}":JSON.stringify(v===undefined?null:v);
const text=(table,seat,i,m)=> "dawnblade-word|" + table + "|" + seat + "|" + i + "|" + canon(m);
const same=(a,b)=> canon(a)===canon(b);

const lineKeys=(key,seat)=>{const k=i=> SHA.sha256("dawnblade-line|table|" + i + "|" + key);return{mine:k(seat),theirs:k(1 - seat)};};



function joined(lists,o){
let lob=L.newLobby({code:o&&o.code,judge:false,lean:true,pool:o&&o.pool});
const at=[0,0];
for(let went=true;went;){
went=false;
for(const s of[0,1])while(at[s]< lists[s].length){
const m=lists[s][at[s]].m;if(!m||m.seat !==s)break;
const r=L.reduce(lob,m);if(r.error||r.state.fault)break;
lob=r.state;at[s]++;went=true;
}
}
return{lob,at,whole:at[0]===lists[0].length&&at[1]===lists[1].length};
}
function owing(s,commits){
const none=a=>[0,1].filter(i=> a[i]==null);
if(!s||s.fault)return[];
if(none(s.builds).length)return none(s.builds);
const st=L.stepOf(s);
if(st==="throw")return none(s.seals).length?none(s.seals):none(s.throws);
if(st==="seed"){const d=[0,1].filter(i=> s.deckCs[i]==null||(commits&&commits.deckCs[i]==null));if(d.length)return d;}
return L.waitingOn(s);
}
function most(s){const st=s?L.stepOf(s):null,k=st==="draft"?DR.stepOf(s.draft).k:st;return SECS[k]||0;}

function readWords(q){
if(!Array.isArray(q)||q.length !==2)return null;
for(const l of q)if(!l||typeof l !=="object"||!Number.isInteger(l.from)||l.from < 0||!Array.isArray(l.ws)||l.from + l.ws.length > WORDS_MAX||
!l.ws.every(w=> w&&w.m&&typeof w.m==="object"&&!Array.isArray(w.m)&&typeof w.g==="string"&&w.g.length > 0&&w.g.length <=128))return null;
const out=q.map(l=>({from:l.from,ws:l.ws.map(w=>({m:w.m,g:w.g}))}));
return JSON.stringify(out).length > TEXT_MAX?null:out;
}


function clockWord(c0,o,now,t){
const{seat,owes,at}=o,foe=1 - seat,c=Court.courtOf(c0),cp=k=>{c[k]=c[k].slice();};
["used","grace","granted","calls","last"].forEach(cp);c.pre=true;
if(c.on !==null&&(at[c.on]> c.n||owes.indexOf(c.on)< 0)){if(c.on===seat)c.used[seat]+=Court.running(c,now);c.on=null;}
if(c.on===seat&&o.left > 0&&c.granted[seat]!==c.n){
const g=Math.max(0,Math.min(o.left * 1000,T.GRACE,t.GRACE_ALL - c.grace[seat]));
c.until=now + g;c.grace[seat]+=g;c.granted[seat]=c.n;
}
if(o.call&&c.on===null&&owes.indexOf(foe)>=0&&owes.indexOf(seat)< 0){
const wait=c.calls[seat]?(c.calls[seat]< t.CALLS?t.GAP:t.GAP_LATE)-(now - c.last[seat]):0;
if(wait > 0)return{court:c,early:wait};
c.on=foe;c.at=now;c.until=0;c.n=at[foe];c.calls[seat]++;c.last[seat]=now;
}
return{court:c};
}

const dealtClock=c0=>{const c=Court.courtOf(c0);return{...Court.courtOf(null),used:c.used.slice(),grace:c.grace.slice()};};
const says=(c,now,t)=>({on:c.on,n:c.n,left:Court.leftOf(c,now,t),grace:c.on===null?0:Math.max(0,c.until - now)});

return{T,SECS,WORDS_MAX,text,same,lineKeys,joined,owing,most,readWords,clockWord,dealtClock,says};
});
