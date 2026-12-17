# 3080 合集验收候选 03

以已验相同 18 款《桌游大全》为底座。每款只导入其验收 Git 树中的 22 个已跟踪源码路径，不包含电脑资料、旧账号、历史对局、库文件、生成缓存。

先 `npm run build:home`。在 `node scripts/build-home-mistbanks.mjs --baseline dist-home --out .home-build/paired --lantern` 后加该候选有的游戏开关，再执行 `npm run start:home -- 3080 .home-build/paired`。附加开关：

- 时织纹坊：`--loomshift`
- 纸鸢列阵：`--kitecrest`

一个开关生成 19 款，两个共同生成 20 款。不加这两个开关仍为既有 18 款；原 17/16 命令不变。只含单款的交付仅包含该款原目录和该款开关。双作版共享引擎以外的大厅桥，不合整枝。

每款继续使用自己真实的三组 SVG 加载、失败重试、双席准备、CSS 动效和手动开启的原创 WebAudio。它们本来就是 2D，不是渲染失败的 2D 平替。房号由原 3080 的同一套数字分配器管理，从大厅也接受该款旧短码。回座使用既有账号「我的房间」。原账号是 v79 的本地昵称单会话，不作为公网安全身份验证方案。

独立房态、数字与账号侧档只存自身的 `local-data/home-addons/<游戏>`。关闭单款开关不会删除其数据。切换停止原进程后在同目录重启；不要同时运行两个写进程。退回更早、不认识扩展数据的旧版若恰好分配重号，优先原旧房；回升后从原短码或「我的房间」取新数。勿将旧数字视为永久邀请，也不要移动旧账号数据库来做 QA。

仅用合成数据与独立端口。规则用 `node --test addons/<游戏>/tests/*.test.mjs`。普通协议用 `node qa/verify-home-paired.mjs 3080 loom`（另一款参数 `kite`，两款 `both`）。桌面和小屏 Playwright 用 `CHROMIUM_BIN` 后运行 `python qa/verify-home-paired-browser.py <游戏> 3080 <证据目录>`；20 款模式设置 `PAIRED_CARDS=20`。不据此宣称 Windows GPU、实体设备或公网已验。
