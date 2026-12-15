import {chooseGridAction as previous,economicalPowerPlan} from './ai-v50.mjs';
import {professionalGridAction} from './professional.mjs';
export {economicalPowerPlan};
export const GRID_POLICY_VERSION='economic-planner-v4';
export function chooseGridAction(g,level='normal',options={}){
 if(level==='professional'&&options.policy!=='v50')return professionalGridAction(g,options);
 return previous(g,level,{...options,valueModel:options.policy==='v50'?null:options.valueModel});
}
