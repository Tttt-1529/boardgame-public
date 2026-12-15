import {CITIES,EDGES,REGIONS,REFILL} from './data.mjs';
import {CHINA_CITIES,CHINA_EDGES,CHINA_REGIONS,CHINA_REFILL} from './china.mjs';
import {NA_CITIES,NA_EDGES,NA_REGIONS} from './north-america.mjs';
export const mapData=map=>map==='china'?{cities:CHINA_CITIES,edges:CHINA_EDGES,regions:CHINA_REGIONS}:map==='north-america'?{cities:NA_CITIES,edges:NA_EDGES,regions:NA_REGIONS}:{cities:CITIES,edges:EDGES,regions:REGIONS};
export const mapRefill=map=>map==='china'?CHINA_REFILL:REFILL;
