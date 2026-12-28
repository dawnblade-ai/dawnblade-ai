




















(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./sha256.js"),require("./lobby.js"),root);
else root.DawnHeads=factory(root.DawnSHA,root.DawnLobby,root);
})(typeof self !=="undefined"?self:typeof globalThis !=="undefined"?globalThis:this,function(SHA,L,root){

const web=env=>{const c=(env&&env.crypto)||root.crypto;return c&&c.subtle&&typeof btoa==="function"&&typeof TextEncoder==="function"?c.subtle:null;};
const ALG={name:"ECDSA",namedCurve:"P-256"},SIG={name:"ECDSA",hash:"SHA-256"};
const b64=b=> btoa(String.fromCharCode.apply(null,new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const unb64=s=>{const t=atob(String(s).replace(/-/g,"+").replace(/_/g,"/")),u=new Uint8Array(t.length);for(let i=0;i < t.length;i++)u[i]=t.charCodeAt(i);return u;};
const bytes=s=> new TextEncoder().encode(s);

async function mint(env){
const S=web(env);
if(!S)return null;
try{
const k=await S.generateKey(ALG,true,["sign","verify"]),j=await S.exportKey("jwk",k.privateKey);
return{pk:b64(await S.exportKey("raw",k.publicKey)),jwk:{kty:j.kty,crv:j.crv,d:j.d,x:j.x,y:j.y}};
}catch(e){return null;}
}

async function verify(pk,text,g,env){
try{
const S=web(env),k=await S.importKey("raw",unb64(pk),ALG,false,["verify"]);
return await S.verify(SIG,k,unb64(g),bytes(text));
}catch(e){return false;}
}


const tagOf=s=> SHA.sha256("dawnblade-heads|" + s.seedC + "|" + s.deckCs.join("|")+ "|" + s.pks.join("|")).slice(0,32);
const text=(tag,h)=> "dawnblade-head|" + tag + "|" + JSON.stringify([h.n,h.c,h.on,h.k]);


const stepText=(tag,h,x)=> "dawnblade-step|" + tag + "|" + JSON.stringify([h.n,h.c,x.id,x.s||0,x.d?1:0,SHA.sha256(JSON.stringify(x.action))]);

function signer(jwk,env){
let mine=null;
return async t=>{const S=web(env);mine=mine||S.importKey("jwk",jwk,ALG,false,["sign"]);return b64(await S.sign(SIG,await mine,bytes(t)));};
}
function of(lob,seat,key,env){
if(!key||!lob||!Array.isArray(lob.pks)||!lob.pks[0]||!lob.pks[1]||lob.pks[seat]!==key.pk||!web(env))return null;
const tag=tagOf(lob);
return{
chain:L.chainStep,text:h=> text(tag,h),stepText:(h,x)=> stepText(tag,h,x),
sign:signer(key.jwk,env),
verify:(t,g)=> verify(lob.pks[1 - seat],t,g,env),
own:(t,g)=> verify(lob.pks[seat],t,g,env)
};
}
return{mint,signer,of,verify,text,stepText,tagOf,chainStep:L.chainStep};
});
