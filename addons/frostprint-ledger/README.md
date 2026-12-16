# 霜笺寻印 · Frostprint Ledger

原创双人记忆翻印。4×5 展册藏着十对图印，雪松、回风、晨星、冰铃、山窗等各两枚。翻到同图就记一对、继续翻；如果同一横排，额外再得一分。每席一局一次，能公开把两张相邻暗笺交换位置，不掀开暗面。

## 启动

- 安装 Node.js 22.13+，双击 `start-frostprint-ledger-windows.cmd`，或执行 `node server/frostprint-ledger-local.mjs 4313`。
- 打开 <http://127.0.0.1:4313/frostprint-ledger/>。三件必需主题图都解码成功才能进册，失败原处重试。
- 普通窗口创建，在另一套浏览器配置或无痕窗凭六位房号加入，客席准备，房主开局。音效按各设备自行打开。
- 一次点一张就真翻。错对两张保留，换下一席在看清后按“已看清，盖回”，不采用固定秒数强制盖；盖回以后才开始下一席。互调只能在自己的新手开始、第一张还没翻时，确认后也不耗掉翻印机会。
- 十对收齐按对数加同排奖结算，平分则和。双方同意再开，同桌新展册、先手互换。
- 返回列表与关闭标签不是退座。原浏览器配置可恢复自己的旧席，退出/忘记不影响其它房间，房间最近更新后24小时过期。

## 验证

`node --test tests/*.test.mjs` 覆盖十对配额、服务端未翻笺身份不进视图、打开错对保留和复盘、相邻互调、同排分数、错对轮换、真人入口用的 HTTP 两席与再开，以及 128 个由公开观察记忆推进的脚本局。测试夹具知道固定种子但不发给正式应用，也不让玩家页面读取真实地牌。

```sh
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/browser.py
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/multi-tab.py
WRANGLER_BIN=/path/to/wrangler.js python tests/worker-restart.py .
```

`FROSTPRINT_LEDGER_PROOF_DIR` 可存真实界面截图；浏览器的 `FROSTPRINT_LEDGER_TEST_BASE` 仅接受本机回环。Node 默认只绑 127.0.0.1；Worker/D1 文件仅用于本地 QA。软件测试不代表实体 Windows、手机、真听感或远程联网。

仅参考 [Ravensburger 官方配对记忆游戏介绍](https://www.ravensburger.us/en-US/pdp/20879)这一玩法门类。十种刻印、蓝霜与莓红展册、原创封面、移笺或翻印动画和程序短音均属本项目，无原作卡片素材、包装规则文本或品牌元素，不是授权数字版。独立本机，未接正式大厅、未部署。
