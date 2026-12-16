# 本机 v79 源码

[本机 v79 的完整发布源码](../versions/v79-seat-refresh-20261214/)对应源码树 `3fd297e7958cecebae616418bd57c1b0831b9d05`。仓库根目录继续容纳后续开发，复现 3080 时使用固定归档。

| 组件 | 固定源码目录 |
| --- | --- |
| 登录、跨设备席位、入口和观战 | `public/player-*`、`server/player-account.mjs`、`server/room-hub.mjs`、`server/room-audience.mjs`、`public/room-*.mjs` |
| 大厅、导航和通用界面 | `app/`、`components/`、`private-client/`、`public/lobby-catalog.mjs` |
| 建房、准备、换座、重开 | `app/` 各牌桌、`public/room-waiting.mjs`、`public/room-readiness.mjs`、`server/room-membership.mjs` |
| 狼人杀、阿瓦隆、奶酪大盗、狼人真言 | `app/social/`、`social/`、`public/social-art/`、`public/social-load/` |
| 快餐连锁、电力公司、群岛商路 | `app/` 对应牌桌、`engine/`、`server/` |
| 德州、四川麻将、拆弹猫、璀璨宝石、工坊行会、山谷铁道 | `app/` 对应牌桌、`tabletop-v391/`、`public/` 对应资源、`server/` |
| 胡闹运动会、骰子运动会、大富翁、牌局失控 | `public/magical-athlete/`、`public/sports/`、`public/richman/`、`public/card-chaos/`、`server/` |
| 本机宿主、SQLite 和分阶段构建 | `private-server/`、`build-*.mjs`、`room-seat-refresh-v78-hashes.json` |

按[首页说明](../README.md)运行本机版。`build:home` 读取公开 v78 基线中的已发布网页资源和服务端构建产物，应用固定 v79 源码的换座更新，并核对本机发布时的 6,603 个文件。源文件与运行产物的关联及分阶段构建入口详见[归档说明](../versions/v79-seat-refresh-20261214/AGENTS.md)。修改其他功能时，使用相关的分阶段脚本生成候选，构建到独立位置后试玩；固定复现命令专用于重建已发布的 v79。

本机版使用 Node.js 的 SQLite 和本机语音服务。Worker 的默认 `npm run build` 属于另一套运行入口，不能据其四款语音页面的路由判断本机版的完整性。
