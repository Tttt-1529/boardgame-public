# 齿印巡厂 · Gearstamp Dispatch

原创双人同步机关桌游，6×5 工厂。双方一轮各预编三拍，计划同时揭开，然后真跑。每拍先走指令，后乘齿带，齿带每轮整体逆向。撞墙、从对面想互换、争同一空格或对方不让位置，都会停止该段。路况不同于无条件执行的预览。

## 怎么玩

1. 安装 Node.js 22.13+，在本目录双击 `start-gearstamp-dispatch-windows.cmd`，或运行 `node server/gearstamp-dispatch-local.mjs 4307`。
2. 打开 <http://127.0.0.1:4307/gearstamp-dispatch/>。封面进去后，三项主题资源都要解码，加载失败可重试。
3. 一席创建，另一席用独立浏览器配置或无痕窗输六位房号加入；客席准备，房主开始。按钮上、右、下、左和待机可重复排，点击已排的一拍可以移走。封签后不能改，双方都封签才揭示，有真实对手的位置与指令。
4. 同一浏览器可以留多桌；同一配置内返回列表/关页后可回本机席位。普通临时网关 404 不能把座票抹掉。房间最后更新 24 小时后过期。
5. 两枚专属巡检戳只能在每拍停稳后采；集齐回自己出生站即结束，双方同拍归站则平。最多 12 轮，随后按戳数，再按静态最短步数到未检戳（或自己站），仍平合局。静态最短步数避墙但不模拟齿带和对手。
6. 双席点击再开确认，重置厂房与检戳；地图可镜像。没有额外先手优势，两席同一拍行动。按设备主动开关短音。

玩法页虚线只预估自己在空路碰到的带与墙，不能预读对方的已封计划。结算后日志则是真实每拍情况，实际车移动沿经过的原格与齿带。在本机浏览器上展示原生 2D 工厂插画，非其它3D 游戏降级。

## 验证和边界

`node --test tests/*.test.mjs` 包括 20,300 个双车单段几何组合、碰撞/临时带、同时封签、终局、12轮判定、正常两席 HTTP 持久化以及 128 脚本完整局。

```sh
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/browser.py
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/multi-tab.py
WRANGLER_BIN=/path/to/wrangler.js python tests/worker-restart.py .
```

环境变量 `GEARSTAMP_DISPATCH_PROOF_DIR` 可截图真实流程；`GEARSTAMP_DISPATCH_TEST_BASE` 仅支持本机回环。Worker/D1 文件为本机 QA。实体 Windows、实际手机、远程联机、游戏性能和扬声器听感未验。

[Renegade 的 Robo Rally 发行页](https://renegadegamestudios.com/robo-rally/)只用于参考“预设机器人指令再走打卡”的桌游类型。这个 6×5 地图、轮换输送、同时碰撞、回站胜、不包含原版指令卡、视觉和规则叙述都为原创方案，不是授权或复刻版本。独立目录不改变正式大厅，不对外部署。
