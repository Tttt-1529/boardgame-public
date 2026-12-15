import {encodeWorkAction} from './work-action-features.mjs';import {selectPublicAlternative} from './public-work-alternatives.mjs';import {assertPairModel,predictPairDelta} from './pair-credit-model.mjs';
// Scoring adapter only: integration must re-plan/revalidate the COMPLETE own work turn under the original8s clock.
export function scorePublicFirstWorkPair({observation,id,baselineAction,model}){
 assertPairModel(model);if(observation.phase!=='work'||![0,1].includes(observation.workStep)||observation.round<2)return {eligible:false,baselineAction};
 const alternative=selectPublicAlternative(observation,id,baselineAction);if(!alternative)return {eligible:false,baselineAction};
 const xA=encodeWorkAction(observation,id,baselineAction),xB=encodeWorkAction(observation,id,alternative);
 return {eligible:true,baselineAction,alternative,baselineMinusAlternativeCreditPrediction:predictPairDelta(model,xA,xB),featureDimension:282,
  nativeWholeTurnPlannerIntegrated:false,professionalQualified:false};
}
