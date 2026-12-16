import {startSourcePreview} from './scripts/preview-source.mjs';
import {fileURLToPath} from 'node:url';
const dir=name=>fileURLToPath(new URL('./'+name+'-preview/',import.meta.url));
const {url}=await startSourcePreview({
 port:Number(process.argv[2]??4191),richman3d:true,
 localCompanion:process.env.BOARDGAME_LOCAL_COMPANION==='1',
 localBlindWatch:process.env.BOARDGAME_LOCAL_BLIND_WATCH==='1',
 socialFrontendDir:dir('social'),foodChainFrontendDir:dir('food'),powerGridFrontendDir:dir('grid'),
 islandTradeFrontendDir:dir('island'),euroFrontendDir:dir('euro'),mahjongFrontendDir:dir('mahjong'),holdemFrontendDir:dir('holdem')
});
console.log('桌游大全 · 本机联合验收 '+url+'/');
