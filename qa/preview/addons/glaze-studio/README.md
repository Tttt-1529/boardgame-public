# 五彩釉坊

这是《桌游大全》的独立本机试玩。对照的是 Next Move 公布的 [2018 年英文基础版规则手册](https://cdn.svc.asmodee.net/production-nextmove/uploads/sites/4/2024/06/EN-Azul-Rules-Next-Move-web.pdf)，不是 Azul 官方数字产品。使用自有名称、自写界面和原创几何插图；没有发行方的图样、组件扫描、规则原文、字体、标志或外部数据。原作名称只用于指明规则来源。未纳入系列作、扩展或其他版本。

## 开一局

在仓库根目录运行（Node.js 22.13+，无需安装依赖）：

```sh
node qa/preview/addons/glaze-studio/server.mjs 4261
```

打开 `http://127.0.0.1:4261/`，点“五彩釉坊”，选彩墙或灰墙、2–4 席，可单人对抗电脑或在同一电脑的独立浏览器会话开好友房。Windows 也可双击本目录的 `start-windows.cmd`。房间数据保存在本目录的 `.glaze-studio-state/`；可用 `GLAZE_STUDIO_STATE_DIR` 指定另一个数据目录。程序仅监听回环地址，不提供外部网络联机。不加入原 16 款大厅、旧包或线上部署。

## 验证

```sh
node --test qa/room-contract/*.test.mjs qa/preview/addons/glaze-studio/tests/*.test.mjs
```

- 规则测试覆盖开局盘数、取砖和先手、彩墙固定位置、灰墙行列约束、回合结算、终局与并列。固定种子场景验证库存守恒和分数重放。
- 房间测试对彩墙和灰墙的 2、3、4 席各跑一局，走真实 HTTP 房间命令，并核对旧动作不会重复计入、中盘重启能回到各自席位、全员同意后才开始下一局。
- 本地有 Python Playwright 和 Chromium 时可另外运行 `python3 qa/preview/addons/glaze-studio/tests/browser-rules.py http://127.0.0.1:4261/ <独立证据目录> color`。另用不同目录、末参数 `gray` 重跑，检查桌面鼠标和 390 像素模拟触控的铺砖流程、刷新座位、终局计分、新赛。可通过 `CHROMIUM_BIN` 指定浏览器路径。请勿把测试图、临时存档或房间信息提交到仓库。
- 鼠标和模拟触控不代表实体 Windows/手机性能或全部浏览器兼容性；这也不是最终商业发布验收。

## 源码清单

`server.mjs` 是本项目的回环房间服务；`public/` 含独立大厅、棋盘显示、客户端和规则代码。游戏使用数值、颜色枚举和计算得出的位置矩阵，没有导入第三方组件数据；洗牌种子用于本机复验，不是桌游原版常量。`shared/room-snapshot-gate.mjs` 是客户端用来忽略旧消息、避免局面倒退的共享代码。`tests/` 用自写夹具、临时房间和正常浏览器操作验证，不读取或打包原版材料。

更多原作资料入口见 [十款官方来源与本机复核范围](../../../../docs/boardgame-reference/README.md)。本目录不对出版社文件授予任何许可。
