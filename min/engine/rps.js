














(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnRPS=factory();
})(typeof self!=="undefined"?self:this,function(){

const RPS_THROWS=["rock","paper","scissors"];
const RPS_BEATS={rock:"scissors",paper:"rock",scissors:"paper"};



function rpsResolve(a,b){
if(RPS_BEATS[a]===undefined||RPS_BEATS[b]===undefined)return null;
if(a===b)return 0;
return RPS_BEATS[a]===b?1:-1;
}




function rpsSeries(rounds){
let a=0,b=0,ties=0;
for(const r of(rounds||[])){
const v=rpsResolve(r[0],r[1]);
if(v===null)continue;
if(v===0)ties++;else if(v===1)a++;else b++;
}
return{a,b,ties,rounds:(rounds||[]).length,
winner:a===b?null:(a > b?0:1)};
}

function rpsThrow(rand){
const r=typeof rand==="function"?rand():Math.random();
return RPS_THROWS[Math.min(RPS_THROWS.length-1,Math.floor(r*RPS_THROWS.length))];
}




function rpsSeat(winner,choice){
if(winner !==0&&winner !==1)return null;
if(choice !=="first"&&choice !=="second")return null;
return choice==="first"?winner:(winner===0?1:0);
}

return{RPS_THROWS,RPS_BEATS,rpsResolve,rpsSeries,rpsThrow,rpsSeat};
});
