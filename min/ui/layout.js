











(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUILayout=factory(root);
})(typeof self!=="undefined"?self:this,function(root){



function create(stage,me,remembered){
const st=()=>stage();
const box=(e,o)=>{
const s=st(),r=e&&e.getBoundingClientRect(),b=s&&s.getBoundingClientRect();
return r&&b&&(r.width||r.height)?{x:r.left-b.left,y:r.top-b.top,w:r.width,h:r.height}:null;
};
const q=sel=>{const s=st();return s?s.querySelector(sel):null;};
const who=seat=>seat===me?"you":"opp";
const W=()=>{const s=st();return s?s.clientWidth:393;};


const tok=name=>{const s=st();if(!s)return 0;
const v=root.getComputedStyle(s).getPropertyValue(name).trim(),n=parseFloat(v);if(n||!v||!/\(/.test(v))return n||0;
const e=root.document.createElement("i");e.style.cssText="position:absolute;visibility:hidden;width:var("+name+")";
s.appendChild(e);const w=e.getBoundingClientRect().width;e.remove();return w;};
const band=()=>W()>=414?"l":W()<380?"s":"m";
const fallback={x:0,y:0,w:64,h:90};




const glimpse=mid=>{
const w=tok("--cw-glimpse")||232,h=tok("--ch-glimpse")||324,bout=box(q(".bout")),slab=band()==="s"?48:60;
const pw=L.extras>0||!mid&&W()<600?8+(tok("--cw-glimpse-pitch")||92):0;

const tray=box(q(".tray")),y0=(bout?bout.y+bout.h:56)+slab+10;


if(L.under){const k=L.under.k;return{x:(W()-w*k-pw) / 2,y:L.under.y,w:w*k,h:h*k};}

const y=tray?Math.max(y0-5,Math.min(y0,tray.y-h-2)):y0,k=tray?Math.min(1,(tray.y-2-y) / h):1;
return{x:(W()-w*k-pw) / 2,y,w:w*k,h:h*k};
};

const rowAt=()=>{const c=q(".handrow > .cd"),t=c&&box(q(".tray"));return t?Math.round(t.x+c.offsetLeft-tok("--gut")):0;};




const OFF={x:-2000,y:-2000,w:64,h:90};
const PAGE_FREE={glimpse:1,small:1,bout:1,life:1,loser:1};

const CELL={deck:"deck",pile:"pitch",grave:"gy",arsenal:"arsenal"};
const cell=(place,seat)=>{const c=L.whole&&L.whole()?box(q(`[data-b="mat-${who(seat)}-${CELL[place]}"]`)):null;return c&&{x:c.x+(c.w-c.h) / 2,y:c.y+(c.h-c.w) / 2,w:c.h,h:c.w};};
const zones=seat=>box(q(`[data-anchor="${who(seat)}-zones"]`))||box(q(`.side.${who(seat)} .por`))||fallback;
const rect=(place,a,b)=>{
if(L.offscreen&&!PAGE_FREE[place]&&L.offscreen())return OFF;
return rectOn(place,a,b);
};
const rectOn=(place,a,b)=>{
switch(place){
case "glimpse":return glimpse(a==="mid");
case "small":{const g=glimpse(),w=tok("--cw-glimpse-pitch")||92,h=tok("--ch-glimpse-pitch")||128;return{x:g.x+g.w+8,y:g.y+(a||0)*(h+16),w,h};}
case "hand":{
const uid=a&&a.uid;
const live=uid!=null?q(`[data-uid="${uid}"]`):null,r=live&&box(live);
return r||(uid!=null&&remembered&&remembered.get(uid))||box(q(".handrow .cd"))||fallback;
}
case "oppHand":{const r=box(q(".hf"));return r?{x:r.x+r.w / 2-14,y:r.y,w:28,h:39}:{x:W() / 2-14,y:56,w:28,h:39};}

case "deck":return cell(place,a)||zones(a);
case "chain":return box(q('[data-anchor="chain"] .cd'))||fallback;

case "pile":case "grave":case "arsenal":return cell(place,a)||zones(a);
case "wall":{const w=box(q('[data-anchor="wall"] .cd'))||fallback,all=box(q('[data-anchor="wall"]')),ov=W()>=414?30:26,n=b||0;

const step=n&&all&&all.w>w.w?Math.min(w.w-ov,(all.w-w.w) / n):w.w-ov;return{...w,x:w.x+n*step};}
case "bout":return box(q(`.side.${who(a)}`))||fallback;
case "life":return box(q(`.side.${who(a)} .life`))||fallback;
case "loser":return box(q(`.side.${who(a)} .por`))||fallback;
default:return glimpse();
}
};
const el=(name,seat)=>{
const side=`.side.${who(seat)}`;
switch(name){

case "world":{const pg=L.offscreen&&L.offscreen()?q(".pg[data-on] > .mat-page")||q(".pg[data-on]"):null;return pg||q(".world");}
case "flash":return q(`${side} .bar .flash`);
case "ghost":return q(`${side} .bar .ghost`);
case "fill":return q(`${side} .bar .fill`);
case "pop":return q(`${side} .pop`);
case "medal":return q(".medal");
case "glow":return q(`${side} .por`);
case "apPip":return q(`[data-b="${seat===me?"ap":"opp-ap"}"]`);
default:return null;
}
};
const room=()=>{const bout=box(q(".bout")),tray=box(q(".tray")),mid=box(q(".centre"));
return{top:(bout?bout.y+bout.h:56)+4,head:band()==="s"?48:60,card:tok("--ch-glimpse")||324,floor:tray?tray.y-2:1e4,centre:mid?mid.y:0};};
const L={rect,el,band,rowAt,extras:0,under:null,room};
return L;
}


function remember(stage,map){
const b=stage.getBoundingClientRect();
stage.querySelectorAll(".handrow .cd[data-uid]").forEach(e=>{
const r=e.getBoundingClientRect(),k=e.getAttribute("data-uid");
if(r.width)map.set(isNaN(+k)?k:+k,{x:r.left-b.left,y:r.top-b.top,w:r.width,h:r.height});
});
}

return{create,remember};
});
