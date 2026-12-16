import { mkdir,readFile,stat,writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Materialize the verified native game in the Worker asset directory. Keep
// a single editable set of rules, UI and art shared with the Node preview.
export async function exportGlazeAssets(root=new URL('../',import.meta.url)){
 const s=new URL('qa/preview/addons/glaze-studio/public/glaze-studio/',root);
 const out=new URL('dist/client/glaze-studio/',root);
 const worker=new URL('dist/server/index.js',root);
 if(!(await stat(worker)).isFile())throw Error('Glaze assets require the existing Worker build.');
 const page=await readFile(new URL('index.html',s),'utf8');
 const marker='<html lang="zh-CN">';
 if(page.split(marker).length!==2)throw Error('Unexpected Glaze HTML entry');
 const next=page.replace(marker,'<html lang="zh-CN" data-glaze-host="worker">')
   .replace('基础版规则非官方本机复现','基础版规则非官方网页试玩')
   .replace('本机试玩需要启用','网页版需要启用');
 const paths=['app.mjs','engine.mjs','style.css','cover.svg'];
 const assets=await Promise.all(paths.map(async p=>[p,await readFile(new URL(p,s))]));
 assets.push(['room-snapshot-gate.mjs',await readFile(new URL('shared/room-snapshot-gate.mjs',root))]);
 await mkdir(fileURLToPath(out),{recursive:true});
 for(const [path,data] of [...assets,['index.html',next]])await writeFile(new URL(path,out),data);
}
