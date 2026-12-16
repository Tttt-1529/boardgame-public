# 驼铃竞市 · Amber Caravan Auction

原创双人两段经济桌游。双方先在四轮公开竞价抢货，再针对不同商单暗派货物，押中偏好的货色可凭更低基本品质抢走高价。到手收入加最初没有花掉的铜钱，为最终成绩。这是**独立本机试玩**，没有接正式大厅、没有部署公网；自绘封面、帐篷织纹、三类货物和可选合成音使用的是原生 2D。

## 开局和交割

1. 安装 Node.js 22.13+。进入本目录双击 `start-amber-caravan-auction-windows.cmd`，或运行 `node server/amber-caravan-auction-local.mjs 4301`。
2. 浏览器打开 <http://127.0.0.1:4301/amber-caravan-auction/>。三个主题资源都需加载并解码成功；未通过先看到重试，不进入房间。
3. 用普通窗口建房，在不同浏览器配置或无痕窗口输入六位房号加入。第二席准备，房主开局；出价、退竞、派货都先预览、后确认。音效每端自行开启。
4. 返回列表不丢座，同一浏览器可保留多个桌子，不同标签自己的选择互不改变。第二设备不能靠房号恢复第一设备的座票。房间最近活动后 24 小时过期。
5. 四单结算后，两席分别确认再开，交换起手玩家。

## 规则与边界

- 每席 14 铜钱，四轮各公开一低一高两件货。每次报价须更高、且不超过现有钱。退竞者拿低货并付自己本轮旧报价的一半（向下取整）；另一人支付当前价拿高货。无人报价时，直接退竞分到两件，双方均免费。
- 四次按当前商单发货，每席只从自己的余货出一件，不提前透出本席的已封选择。**公开拍卖历史、本席自己出的货、货架余量仍可能为对手提供推断，尤其最后一张；这不是匿名牌库。**
- 商单有高、低两档付款和偏好的货类。品质加同类加成 2 后强者收高价，弱者收低价；同强各取高低价均值（向下取整）。两席期末余钱加总收入；同分和局。

## 可复跑测试

`node --test tests/*.test.mjs` 在两席真实本机服务上检查等待/开局、报价必须同版本、双提交 CAS、暂态凭据与恢复、暗选合并、跨阶段拒绝、对局重启与再开；规则另外跑 128 局完整投资与交割。

```sh
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/browser.py
CHROMIUM_BIN=/path/to/chrome-headless-shell python tests/multi-tab.py
WRANGLER_BIN=/path/to/wrangler.js python tests/worker-restart.py .
```

`AMBER_CARAVAN_AUCTION_PROOF_DIR` 可生成真实浏览器截图；浏览器的 `AMBER_CARAVAN_AUCTION_TEST_BASE` 仅支持本机回环。Worker/D1 配置供本地 QA。拍卖与售卖两阶段只参考 [Eagle-Gryphon 的 For Sale 官方介绍](https://www.eagle-gryphon.com/products/for-sale)。这个独立设计是双席、原创驼货、主动出让、商单偏好、平价规则、文本和视觉素材，不是原作复刻或授权版。实体 Windows/手机、网络并发、主站接入没有做无依据确认。
