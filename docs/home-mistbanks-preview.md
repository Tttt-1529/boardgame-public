# 3080 合集验收候选 01：雾汐渡线

保留标准 `npm run build:home`、`npm run start:home` 和原 16 款。在固定 6,603 文件的成功构建之上，独立生成带原创《雾汐渡线》的 17 款候选。它不是根目录 Worker 或现网部署。

1. Node 24+，在仓库运行 `npm run build:home`（已复现原基线时可复用未改的 `dist-home`）。
2. `node scripts/build-home-mistbanks.mjs --baseline dist-home --out .home-build/mistbanks-preview`。
3. `npm run start:home -- 3080 .home-build/mistbanks-preview`。打开 `http://127.0.0.1:3080/`，使用用户名登录，从策略建设或搜索进入。好友用另一浏览器配置登录，在总大厅或本作用等候室复制的**数字房号**加入，或在总大厅输入旧 **MB-** 邀请码。等候室两张座位卡显示本人、空席、房主和准备状态，键盘和触屏均可复制数字。
4. 换浏览器重新登录同一账号，在原大厅「我的房间」按房号点进，服务端恢复原座，不需要复制浏览器本地资料。现有系统仍是 v79 的用户名登录和单活会话：同名新登录会换掉旧会话；这不是给 v79 新增了密码或身份验证。请仅用于受信范围；不要把现有用户名登录当公开互联网的账户安全边界。
5. 切回原版只需关闭候选，然后按原命令启动原 `dist-home`。构建既不会复制老数据，也不会覆盖旧构件。候选的 `--link-fixture` 仅供同文件系统的只读 QA 使用，不用于一般检出。

旧首页是已固定哈希的 React bundle。候选仅在分离输出里替换五个 SHA-256 标定的前后端文件，另添加 14 个文件。通过原 `room-hub` 分配锁和数字号检查把房号置入独立侧索引，且旧游戏也避开在用的侧索引号。原来旧数字、历史别名及旧游戏联机逻辑继续使用原解析／跳转。若曾关 V2 并用同一数据跑旧版，旧版不认识侧索引而恰好占用同号，升级后旧号永远归原旧房；雾汐可从旧 MB 邀或「我的房间」重新取得新数字。此时要重新分享新数字，不能将裸旧数字视为永久雾汐码。

数据仅归雾汐所有：
- `local-data/home-addons/mistbanks/mistbanks-rooms.json`：规则房态；原游戏的保留期限仍为 24 小时。
- 同目录 `number-directory-v1.json`：雾汐数字映射；不是原 `room-directory-v1.json` 条目。
- 同目录 `account-seats-v1.sqlite`：已签名账号的服务器席位恢复资料，登录／原账号查询才返回本人的席位；不改既有账户数据库表。它和本机房态都是私人运行数据，不进仓库或待分享的构建。

旧版本不会读取这三个文件，回退期间当然不能承载雾汐；重新启动 V2 才继续雾汐。多进程同时指向同一数据目录既非原本 QA 假设，也不在候选验证范围内。关页/普通临时错误保留真实座；忘记本机凭证不等同删除服务器本人席位。原账号单会话和旧房功能不变。雾汐为原生 2D，保持真实动效，无原创 SFX；不提供旧游戏的跨游戏换桌、观众或语音。

可复验：安装 Python Playwright，并设置 `CHROMIUM_BIN`、`BOARD_HOME_REPO`、`MISTBANKS_SOURCE`（仓库中 addons/mistbanks）、`MISTBANKS_HOME`（候选路径）、`MISTBANKS_PROOF`（截图目录），运行 `python qa/verify-home-mistbanks.py`。必须用空 QA 数据目录、合成用户名和空闲端口。默认端口 3080，可用 `MISTBANKS_TEST_PORT` 更改。此批不改其他游戏，不代表 Android/Windows 实机、公开站点或全库玩法已验收。
