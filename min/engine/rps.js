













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




function rpsSeat(winner,choice){
if(winner!==0&&winner!==1)return null;
if(choice!=="first"&&choice!=="second")return null;
return choice==="first"?winner:(winner===0?1:0);
}

return{RPS_THROWS,RPS_BEATS,rpsResolve,rpsSeat};
});
