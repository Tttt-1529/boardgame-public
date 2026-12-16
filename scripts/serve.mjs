import { spawn } from 'node:child_process';
const args=process.argv.slice(2),host=args.includes('--lan')?'0.0.0.0':'127.0.0.1',port=process.env.PORT??'3000';
const child=spawn(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','dev','--config','dist/server/wrangler.json','--local','--persist-to','.wrangler/state','--ip',host,'--port',port,'--inspector-port','0'],{stdio:'inherit'});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));child.on('exit',code=>process.exit(code??1));
