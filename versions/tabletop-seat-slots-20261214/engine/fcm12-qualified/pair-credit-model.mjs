// Shared action-value model; only actual same-root credit DIFFERENCES define native targets.
import {createValueNetwork,validValueNetwork,seededRandom} from './engine/learning/network.mjs';
export const featureSchema='public-fcm-first-work-action-v1',targetProtocol='actual-native-work-action-win-credit-difference-v1';
export function createPairModel({seed,hidden=24}={}){if(!Number.isSafeInteger(seed))throw Error('Explicit independent initialization seed required');return {kind:'fcm-native-first-work-action-pair-credit-v1',featureSchema,targetProtocol,network:createValueNetwork(282,hidden,seed),developmentOnly:true,approved:false};}
export function assertPairModel(m){if(m?.kind!=='fcm-native-first-work-action-pair-credit-v1'||m.featureSchema!==featureSchema||m.targetProtocol!==targetProtocol||!validValueNetwork(m.network,282))throw Error('Wrong source-bound action-pair model/schema');}
function forward(n,x){if(!Array.isArray(x)||x.length!==282||!x.every(Number.isFinite))throw Error('282 finite public action features required');const hidden=[],pre=n.b2;let score=pre;
 for(let j=0;j<n.hidden;j++){let z=n.b1[j];for(let i=0;i<n.input;i++)z+=n.w1[j*n.input+i]*x[i];hidden[j]=Math.tanh(z);score+=n.w2[j]*hidden[j];}
 return {hidden,value:Math.tanh(score)};
}
export function predictPairDelta(m,a,b){assertPairModel(m);return forward(m.network,a).value-forward(m.network,b).value;}
export function pairGradient(m,{xA,xB,y,weight=1}){assertPairModel(m);if(!Number.isFinite(y)||Math.abs(y)>1||!Number.isFinite(weight)||weight<=0)throw Error('Finite actual credit difference/root weight required');
 const n=m.network,a=forward(n,xA),b=forward(n,xB),error=a.value-b.value-y,g={w1:n.w1.map(()=>0),b1:n.b1.map(()=>0),w2:n.w2.map(()=>0),b2:0};
 for(const [f,x,sign]of [[a,xA,1],[b,xB,-1]]){const d=2*weight*error*sign*(1-f.value*f.value);g.b2+=d;
  for(let j=0;j<n.hidden;j++){const h=d*n.w2[j]*(1-f.hidden[j]*f.hidden[j]);g.b1[j]+=h;g.w2[j]+=d*f.hidden[j];for(let i=0;i<n.input;i++)g.w1[j*n.input+i]+=h*x[i];}}
 return {gradient:g,loss:weight*error*error,prediction:a.value-b.value};
}
export function fitPairNetwork(m,rows,{epochs,rate=.008,seed}={}){assertPairModel(m);if(!rows.length||!Number.isSafeInteger(epochs)||epochs<1||epochs>200||!Number.isSafeInteger(seed)||!Number.isFinite(rate)||rate<=0||rate>.1)throw Error('Explicit bounded offline fitting contract required');
 const rnd=seededRandom(seed),order=[...rows],losses=[];
 for(let epoch=0;epoch<epochs;epoch++){for(let i=order.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[order[i],order[j]]=[order[j],order[i]];}let loss=0;const lr=rate/(1+.07*epoch);
  for(const row of order){const r=pairGradient(m,row),g=r.gradient,n=m.network;loss+=r.loss;for(const key of ['w1','b1','w2'])for(let i=0;i<n[key].length;i++)n[key][i]-=lr*g[key][i];n.b2-=lr*g.b2;}
  losses.push(loss/order.length);assertPairModel(m);
 }return losses;
}
