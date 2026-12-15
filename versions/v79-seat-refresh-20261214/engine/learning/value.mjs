import {VALUE_MODELS} from './models.mjs';
import {FEATURE_SCHEMA,encodeValue} from './features.mjs';
import {predictValue,validValueNetwork} from './network.mjs';
import {checkpointGate} from './gates.mjs';
const validated=new WeakMap();
export function valueModel(kind,requested=true){
 const model=requested===true?VALUE_MODELS[kind]:requested;
 if(!model||model.kind!==kind||model.featureSchema!==FEATURE_SCHEMA||requested===true&&(!model.approved||!checkpointGate(kind,model.evaluation).passed))return null;
 if(!model.network||typeof model.network!=='object')return null;
 if(!validated.has(model.network))validated.set(model.network,validValueNetwork(model.network));
 return validated.get(model.network)?model:null;
}
export function learnedValue(kind,g,id,requested=true){
 const model=valueModel(kind,requested);if(!model)return 0;
 const features=encodeValue(kind,g,id);if(features.length!==model.network.input)return 0;
 return predictValue(model.network,features);
}
export function learningStatus(kind){const m=valueModel(kind);return m?{active:true,id:m.id,trainingGames:m.training.games,heldOut:m.evaluation}:{active:false};}
