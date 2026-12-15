// New action executor, NOT a new AI policy. Keep the existing policy in tabletop-rooms.mjs.
// Original ai-worker.mjs remains byte-for-byte unchanged for FCM and Power Grid.
import {parentPort,workerData} from 'node:worker_threads';
import {SQLiteBinding,PrivateRoomStore} from './sqlite.mjs';
import {handleHoldemRequest} from './tabletop-rooms.mjs';
let binding;
try{
 if(workerData?.kind!=='api'||workerData?.game!=='holdem')throw Error('Only Holdem API jobs are accepted');
 binding=new SQLiteBinding(workerData.database);
 const {url,headers,body}=workerData.request;
 const response=await handleHoldemRequest(new Request(url,{method:'POST',headers,body}),new PrivateRoomStore(binding));
 parentPort.postMessage({ok:true,value:{status:response.status,headers:[...response.headers],body:await response.text()}});
}catch(e){parentPort.postMessage({ok:false,error:String(e?.message??e)});}
finally{binding?.close();}
