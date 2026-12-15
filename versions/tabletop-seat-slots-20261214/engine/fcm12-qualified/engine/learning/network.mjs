// Small CPU value network: input -> tanh hidden layer -> tanh scalar value.
// Training happens offline. The website only runs these matrix operations.
export function seededRandom(seed=1){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296;};}
export function createValueNetwork(input,hidden=24,seed=1){
 const rnd=seededRandom(seed),scale=Math.sqrt(2/(input+hidden));
 return {schema:1,input,hidden,w1:Array.from({length:input*hidden},()=> (rnd()*2-1)*scale),b1:Array(hidden).fill(0),w2:Array.from({length:hidden},()=> (rnd()*2-1)/Math.sqrt(hidden)),b2:0};
}
export function validValueNetwork(net,input=net?.input){
 return net?.schema===1&&net.input===input&&Number.isInteger(input)&&input>0&&input<=512&&Number.isInteger(net.hidden)&&net.hidden>0&&net.hidden<=128&&Array.isArray(net.w1)&&Array.isArray(net.b1)&&Array.isArray(net.w2)&&net.w1.length===input*net.hidden&&net.b1.length===net.hidden&&net.w2.length===net.hidden&&[...net.w1,...net.b1,...net.w2,net.b2].every(Number.isFinite);
}
function forward(net,x){
 if(x.length!==net.input||!x.every(Number.isFinite))throw new Error('Value-network feature mismatch');
 const h=new Array(net.hidden);let sum=net.b2;
 for(let j=0;j<net.hidden;j++){let z=net.b1[j];const offset=j*net.input;for(let i=0;i<net.input;i++)z+=net.w1[offset+i]*x[i];h[j]=Math.tanh(z);sum+=net.w2[j]*h[j];}
 return {h,value:Math.tanh(sum)};
}
export function predictValue(net,x){return forward(net,x).value;}
export function fitValueNetwork(net,samples,{epochs=16,rate=.008,seed=1}={}){
 if(!validValueNetwork(net)||!samples.length)throw new Error('Training needs a valid network and samples');
 const rnd=seededRandom(seed),rows=[...samples],history=[];
 for(let epoch=0;epoch<epochs;epoch++){
  for(let i=rows.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[rows[i],rows[j]]=[rows[j],rows[i]];}
  let loss=0;const lr=rate/(1+epoch*.07);
  for(const {x,y,weight=1} of rows){
   if(!Number.isFinite(y)||Math.abs(y)>1||!Number.isFinite(weight)||weight<=0)throw new Error('Invalid training target');
   const {h,value}=forward(net,x),error=value-y;loss+=error*error;
   const delta=Math.max(-2,Math.min(2,2*error*(1-value*value)*weight));
   for(let j=0;j<net.hidden;j++){
    const d=delta*net.w2[j]*(1-h[j]*h[j]),offset=j*net.input;
    for(let i=0;i<net.input;i++)net.w1[offset+i]-=lr*(d*x[i]+.00005*net.w1[offset+i]);
    net.b1[j]-=lr*d;net.w2[j]-=lr*(delta*h[j]+.00005*net.w2[j]);
   }
   net.b2-=lr*delta;
  }
  history.push(loss/rows.length);
 }
 return history;
}
export function valueLoss(net,samples){return samples.length?samples.reduce((sum,{x,y})=>sum+(predictValue(net,x)-y)**2,0)/samples.length:null;}
