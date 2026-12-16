# 雨阶花台 · Rainstep Terraces

原创双人抽象策略。两人各带两位园师，在 5×5 花园里走台、垫台、拦水。自己铺好的台阶也可能帮对手。先在三级台采齐露铃、绯萼、金盏获胜，或者让对手无合法走法；30 手后按花种数、两位园师脚下高度之和依次比较，再平即和局。

> 这是桌游大全的**独立本机试玩**，未接正式大厅、未部署。以浏览器原生 2D 绘制出土台、雨衣园师、雨纹及高低层次，不是 3D 游戏的降级画面。不包含联网配对、聊天、付费或音频文件下载。

## 启动 / 验收

- Windows 安装 Node.js 22.13 或更高版本后，双击 `start-rainstep-terraces-windows.cmd`，或在本目录运行 `node server/rainstep-terraces-local.mjs 4293`。
- 打开 <http://127.0.0.1:4293/rainstep-terraces/>，从卡片进入。三张主题资源必须解码成功才可进雨园，失败可以重试。
- 在普通窗口建房，使用**不同浏览器配置或无痕窗口**凭六位房号加入。第二席准备后房主开局。选择、预览、确认分开，确认才改房间状态。双方可各自开启动作音效。
- 用同一浏览器配置和不同标签保留不同房间；退出到雨园列表不退座。关页后仍可恢复本机原座，凭证不分享，不等于另一设备跨机登录。最近活动 24 小时后过期。
- 一局结算后两人分别确认再开，先手互换。玩法页和结算页均以实际服务端状态为准。

## 交付范围与测试

`public/rainstep-terraces/engine.mjs` 为纯规则与合法动作；前端只显示服务端允许的预览。换步与施工分别提交，以同一房桌版本校验，掉线不能重复扣件。本机 Node 文件存储服务只监听回环；Worker 仅有本地 QA 配置，消费者不要直接以来宾数据部署。

`node --test tests/*.test.mjs` 覆盖对称布置、8 邻格与高差、动作归属、排水盖消耗、采花/平局/无路结算、seed 完局以及两席 HTTP 重启恢复。若已安装 Python Playwright 与 Chromium：

```sh
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/browser.py
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/multi-tab.py
WRANGLER_BIN=/path/to/wrangler.js python tests/worker-restart.py .
```

`RAINSTEP_TERRACES_PROOF_DIR` 可选真实全流程证据目录。Worker 可对同一套浏览器测试加 `RAINSTEP_TERRACES_TEST_BASE`（仅接受本机回环地址）。实体 Windows / 手机、不同网络的远程联机、长期平衡及真实性能未验。

机制参照：[Roxley 的 Santorini 发行页](https://roxley.com/products/santorini)，仅参考“先走相邻格、再做高度构筑”的设计门类。双园师、三级三色多路线、防水盖、30 手规则、本地规则说明、源 SVG/CSS 与程序化短音均是本项目实现；不含原品牌图标、规则书、任意神力牌或原实体的展示资产，也不是原作授权版或逐格复刻。
