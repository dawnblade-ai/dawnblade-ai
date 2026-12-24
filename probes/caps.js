/* what every play.html script reads from the globals while it loads (not later) */
const fs=require("fs"),vm=require("vm"),R=process.argv[2];const h=fs.readFileSync(R+"/play.html","utf8");const L=[...h.matchAll(/<script (?:defer )?src="((?:ui|engine|data)\/[^"]*)"/g)].map(m=>m[1]);
const store={};let cur=null,reads={};const owner={};
const g=new Proxy(store,{get(t,k){if(typeof k==="string"&&/^(Dawn|DAWN|htmPreact|HEROES|DECKS)/.test(k)&&cur)(reads[cur]=reads[cur]||new Set()).add(k);return t[k];},set(t,k,v){if(typeof k==="string"&&!owner[k])owner[k]=cur;t[k]=v;return true;},has(t,k){return k in t;}});
Object.assign(store,{console,URLSearchParams,URL,setTimeout,clearTimeout,Map,Set});store.self=g;store.window=g;
store.htmPreact={html(){},h(){},render(){},useState(){},useEffect(){},useRef(){},useLayoutEffect(){},Component:class{},options:{},createContext(){},memo(x){return x}};owner.htmPreact="CDN";
for(const f of L){cur=f;const src=fs.readFileSync(R+"/"+f,"utf8");try{new Function("self","window","module","globalThis",/data/.test(f)?src.replace(/^(var|const|let) ([A-Z_]+)\s*=/gm,"self.$2 ="):src)(g,g,undefined,g);}catch(e){console.log("!!",f,e.message);}cur=null;}
for(const f of L)console.log(f.padEnd(24),[...(reads[f]||[])].map(k=>k+(owner[k]===f?"(self)":"")).filter(k=>!/self/.test(k)&&k!=="htmPreact").join(" "));
