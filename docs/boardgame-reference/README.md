# 十款原版规则复核：官方资料索引与测试范围

复核日期：2026-12-16（北京时间）。这是对离线 C6 候选的局部验收记录，不是十款上线公告。表里的名称用来识别参考游戏，不代表获得授权或官方背书。

| 游戏（基础版） | 出版方资料入口 | 复核证据与仍未签字项 |
| --- | --- | --- |
| 花砖物语 Azul | [Next Move 游戏页](https://www.nextmove-games.com/en/azul/azul-game/) / [2018 英文规则书](https://cdn.svc.asmodee.net/production-nextmove/uploads/sites/4/2024/06/EN-Azul-Rules-Next-Move-web.pdf) | 17 项测试；两席彩/灰墙流程，完整好友灰墙局 92 步。未验实体印次、设备和真实多人手感。 |
| 卡卡颂 Carcassonne | [Z-Man 基础版与补充规则](https://www.zmangames.com/game/carcassonne/) | 15 项测试；含农夫及随盒小扩的完整两席局 82 步。这不覆盖其他扩展。 |
| 卡斯卡迪亚 Cascadia | [AEG 基础规则书下载入口](https://www.alderac.com/cascadia/) / [Flatout](https://www.flatout.games/cascadia/) | 19 项测试；随机目标好友两席 40 步。无明文可证的边界约定、情景逐项实局仍未全验。 |
| 七大奇迹：对决 7 Wonders Duel | [Repos 英文规则书](https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel/en/7du-rules-us-15990558193s5I6.pdf) / [官方 FAQ](https://www.rprod.com/en/7-wonders-duel/faq) | 16 项测试；两席 72 步。提前胜利有规则层测试，不等于每条路径都在浏览器整局验证。 |
| 展翅翱翔 Wingspan | [Stonemaier 游戏页](https://store.stonemaiergames.com/products/wingspan) / [规则参考](https://wingspan.rulepop.com/) | 36 项测试；两席 234 步，Automa 另验可开局。2019 基础版一张标准行动牌仍缺可辨四行的原件或官方校样，不认定 Automa 已逐牌核完。 |
| 瘟疫危机 Pandemic | [Z-Man 基础版与英文规则书](https://www.zmangames.com/game/pandemic/) | 17 项测试；标准难度两席 242 步。未对所有难度、牌序和组合逐一跑完整局。 |
| 沙丘：帝国 Dune: Imperium | [Dire Wolf 基础版规则与 FAQ](https://direwolfdigital.com/dune-imperium/resources/) | 41 项测试；三席 442 步，另验两类哈加尔模式首步。基础版 Bindu 决定打出后必须抽牌并结束本次代理行动，C6 规则行为吻合但其文字说明不严谨。相同奖励档顺序和部分谋略插入时机仍待同版证据。 |
| 方舟动物园 Ark Nova | [Feuerland 基础版](https://www.feuerland-spiele.de/en/games/arche-nova/) / [Capstone 英文规则与术语表](https://capstone-games.com/products/ark-nova) | 122 项测试；进阶图两席 541 步，另验单人、变体地图首步。未穷尽卡牌与地图搭配。 |
| 殖民火星 Terraforming Mars | [FryxGames 基础版](https://fryxgames.se/product/terraforming-mars/) | 53 项测试；企业与选秀设置两席 348 步，另验单人首步。未穷尽卡牌的动态组合。 |
| 工业革命：伯明翰 Brass: Birmingham | [Roxley 游戏页与 2018.11.20 英文规则](https://roxley.com/products/brass-birmingham) | 20 项测试；两席 82 步，另验三/四席首步。等距煤源优先用完已选矿的 C6 修复通过专项回归。未证明真人平衡或所有连接组合。 |

## 这次验了什么

- 冻结包与 109 项最小运行源码逐文件校验一致。各款规则和专项测试共 356 项通过。
- 两种房间接口共 10 局、21 个测试席、2,175 次有效行动。每局通过重复首次行动不改变局面、重启后同席视图一致、所有人投票后才再开。这里的完整局由选步器通过真实 HTTP 接口操作，不是 21 名真人实机试玩。
- Linux Chromium 的桌面尺寸及 390 像素模拟触控共 20 次进入并建房；另有 20 种设置通过鉴权首步。未完成 Windows GPU、实体移动设备、跨网络或全数牌序/地图/组合验收。
- 公共仓库的通用房间测试可独立复跑：`node --test qa/room-contract/*.test.mjs`。原版复核所用的私有数据、适配器和存档不在本索引中；运行公共测试不会重现那 10 局。

## 原版文件怎么处理

这份索引只包含来源链接、独立编写的短摘要和测试结论。不镜像规则 PDF、牌面扫描、原版图样、FAQ 全文、完整牌表或数字发行内容。出版社允许阅读或提供下载的资料，不当作向公开源码仓库再分发的许可。对一项原版资料另行入库时，需能对应到该文件、版本和权利方的明确书面授权或许可证，并按条款保留署名、许可文本和必要说明。本轮没有找到满足这些要求的原版文件。

Dire Wolf 的 [Fan Art Policy](https://direwolfdigital.com/fan-art-policy/) 也区分同人创作与分发其专有资产；不能把前者视为对后者的许可。以上是本仓库的发布范围和证据边界，不是对特定地区、商业使用或数字发行权的法律结论。
