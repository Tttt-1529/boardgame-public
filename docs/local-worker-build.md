# Worker 本地构建与历史部署边界

本仓库保留原线上站点使用的 Vinext → Cloudflare Worker/D1 构建链，但本仓库不是该站的自动发布源。此说明不包含站点标识、凭据、配置或真实数据库。本地预览成功不是上线授权。主仓新的联合回环预览包含 16 个入口；历史 v67 的实际线上发行及房态协议是另一套，不应将这 16 个入口整体覆盖上线。

## 干净工作区

1. Node.js 22.13 或更高版本。执行 `npm ci --ignore-scripts --no-audit --no-fund` 安装锁定依赖。
2. 在根目录执行 `npm run build`。检查 `dist/server/index.js`、`dist/client/`、`dist/server/wrangler.json`。构建器生成的构建号可能不同。仅当正式 Sites 工作区拥有原有、经授权的托管声明时，构建输出才带该声明；本仓库没有这项信息。
3. 只在全新隔离目录初始化本地数据库和两个已存在的 SQL 文件。例如：

~~~sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --config dist/server/wrangler.json --local --persist-to .wrangler/isolated-workbench --file drizzle/0000_fuzzy_shaman.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --config dist/server/wrangler.json --local --persist-to .wrangler/isolated-workbench --file drizzle/0001_dapper_shinko_yamashiro.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js dev --config dist/server/wrangler.json --local --persist-to .wrangler/isolated-workbench --ip 127.0.0.1 --port 3000 --inspector-port 0
~~~

不要给以上命令加 `--remote`，不要用现存存档目录作验证，不要把 D1 占位符当成真实配置。如果需要额外端点，应单独验证原生 Cloudflare Worker 的路由、绑定和版本冲突，不要把 Node 回环文件存储移植为生产存档。

## 两套验收
- Worker：由原线上源码版本和已有房间协议做兼容对比，在临时 D1 中验证正常启动、旧房版本原样、候选→旧版本回退；实际发布需要通过原有 Sites 项目、确认旧版本随时可恢复、并在公网验收前后 URL。
- 回环 16 款：使用 `qa/preview/README.md`。这个入口不替代生产平台。
