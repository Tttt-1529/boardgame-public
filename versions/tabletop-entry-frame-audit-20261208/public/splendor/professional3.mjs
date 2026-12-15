import {candidateAction} from './trained-plan3.mjs';
export const SPLENDOR_PROFESSIONAL_GENERATION=3;
export const SELECTED_PROFILE=Object.freeze({"id":"belief-one","samples":1,"cycles":1,"engine":2.4});
export const professionalSplendorAction=(view,id)=>candidateAction(view,id,SELECTED_PROFILE);
