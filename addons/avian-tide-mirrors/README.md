# 潮镜翻羽 · Avian Tide Mirrors

原创双人区域策略。一枚新羽镜可同时夹翻几条线。6×6 棋盘的四处菱纹潮眼各值两分，因此多翻一枚与抢占潮眼并不总是同一个选择。每人可用一次羽匣，保护本手翻到的一枚棋，尝试挡住对手紧接的一条反扑。

**这是原生 2D 插画的独立本机试玩。** 正式大厅、现网和其他游戏都未变更。

## 启动

1. 安装 Node.js 22.13+，双击 `start-avian-tide-mirrors-windows.cmd`，或运行 `node server/avian-tide-mirrors-local.mjs 4297`。
2. 打开 <http://127.0.0.1:4297/avian-tide-mirrors/>。点封面进入，三个主题资源都必须解码通过；失败可重试。
3. 普通窗口建房，在不同浏览器配置或无痕窗凭房号加入。客席准备，房主开局。点击高亮空格预览，确认才改盘。选羽匣须点选本次会翻过的棋。音效每端自行开启。
4. 同一浏览器配置的标签可分别留在不同房间；返回列表、关页重开可恢复本机原座。旧凭证最长保留 24 小时，操作入口不把座位凭证传给另一设备。结算后双席各自确认再开，轮换先手。

## 规则边界

- 横、竖、斜的异色连串必须在另一侧由自己原有的棋封住。所有符合的方向一起翻；中间遇空格即断开。
- 羽匣挡下整条经过被保护羽镜的那条翻色线，不影响其它方向；保护在对手操作或因无棋可放而跳过一次之后权利消失。
- 如果临时羽匣导致无可下，跳过不应直接把本来还有合法动作的棋盘误判为结束。
- 普通格每盘最终每枚 1 分，潮眼 2 分。满盘或两席自然都无合法夹翻即结算，按总分，同分和局。

## 测试

`node --test tests/*.test.mjs` 检查多方向翻色、跨行边界、有效及无效护羽、自动跳过和双重跳过、潮眼改变胜负、操作不原地改输入、HTTP 两席与重启。可另外复跑实际浏览器及 Worker：

```sh
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/browser.py
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/multi-tab.py
WRANGLER_BIN=/path/to/wrangler.js python tests/worker-restart.py .
```

`AVIAN_TIDE_MIRRORS_PROOF_DIR` 可存真实流程截图；浏览器的 `AVIAN_TIDE_MIRRORS_TEST_BASE` 仅支持本机回环。Worker、D1 配置仅供本地 QA，不建议直接用于生产。不要承诺实体 Windows/手机、远程联网、听感或高并发，除非另行验证。

参考 [世界奥赛罗联盟官方规则](https://worldothello.org/about/about-othello/othello-rules/official-rules/english) 的“夹住异色棋翻色”和无可下跳过的设计门类。这里的 6×6 潮镜主题、潮眼权重、羽匣、计分、资产与说明均为本项目方案；和原作不是同一玩法细目，未采用原作品牌、外观设计、版图图像或规则正文。
