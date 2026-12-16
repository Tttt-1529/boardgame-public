# 本机联合验收：构建和退出

此目录只构建回环预览，不是原站部署工具。输入为指定 Git 快照，不读取用户账号、浏览器资料、房间快照、旧发布目录或本地依赖。这里不包含或下载独立测试大厅的游戏数据。本次为源码分支候选，不是生产发布；Windows 实机帧率和清晰度尚未签收，运动会中盘 WebGL 上下文丢失和恢复仍待硬件复测，未合入相关实验。

## 3D 入口复核
开启本机 3D 集成后，从《大富翁》加载页进入 3D 资产馆，由资产馆进入特效试映室；从建房页打开角色动作、小游戏练习台和神仙展台。仅放行四个指定 HTML 页面（角色动作与资产馆共用页面），旧版棋盘及未登记的 HTML 仍应返回 404。关闭本机 3D 集成后，上述 3D 页面也应返回 404。在仓库根目录或解压目录运行 `node --test tests/source-preview-city-bridge.test.mjs` 可复查页面、样式和脚本的访问结果；这不是 GPU 性能测试。

## 在干净环境复现
- 验证环境：Linux、Git、Python 3.12、Node.js 24.24.0 与 npm。目标 Node 22.13+ 未同等实测。使用独立的 package-lock.json；不在主项目执行 npm install。依赖下载只接受 npm 官方 HTTPS 且校验 SHA-512，跳过安装脚本。锁文件已缓存时可加 --offline。
- 仓库根目录运行 python3 qa/preview/build.py ../local-review --ref HEAD --tests。输出目录必须是新目录；不覆盖旧结果。若只暂存了变更，先 git write-tree，随后把打印的树号作为 --ref 参数。构建脚本自身也应来自同一份候选。
- 构建会提取快照中的普通文件，使用独立工具链构建8组前端，校验再开局和恢复提示编译标记；只复制 runtime-files.txt 中列明的文件和脚本生成的必要输出。新模型、服务或测试必须先登记，不能递归拷贝游戏目录。源测试与解包所需依赖不同；--tests 分两次独立运行。ZIP 采用固定顺序、时间及权限，build.json 记录树号、锁文件、逐文件摘要及包摘要。
- 在相同环境和 Git 树重复构建，核对 ZIP 及 SHA256SUMS.txt。Windows 使用 start-windows.cmd；其他系统使用 node start.mjs；测试替代端口使用 node start.mjs 4192。另可运行 node --test --test-concurrency=2 tests/*.test.mjs。
- 白名单中 public/richman/engine.mjs、data.mjs、card-art.mjs 是原服务器读取的历史格式数据依赖，不代表可从大厅跳往旧二维版。创建请求仅接受新 3D 引擎，旧页面不在运行白名单。未开启本机 3D 集成选项时仍能单独运行15款的原预览。
- 本机房间为独立临时状态，端口 4191 只监听 127.0.0.1。默认关闭观战，另有 Windows 闭眼旁观入口，只开放两款。不会自动开放账号、语音、转桌或线上服务。
- 仅在自己掌控的独立回环测试服务已在 4250 启动时，可显式添加 BOARDGAME_LOCAL_COMPANION=1；该链接使用空 referrer 和独立窗口，无反代、凭据或房号转发。此选项默认关闭，不是统一登录或跨应用联机。
- 复测六人布局可在解压目录设置 CHROMIUM_PATH 指向支持 headless 的测试浏览器，BOARDGAME_WOLF_FULL=1、BOARDGAME_WOLF_SIX_LAYOUT=1，运行 node tests/source-preview-werewolf-browser.mjs ../wolf-review social-preview。它不改游戏时钟。测试截图、临时房间与浏览器配置不得入库。
- 旧 build-room-seat-refresh.mjs 仍须20项原 v78 发布输入；本工具并不生成这些文件。现有 npm run build、正式 React 主大厅、外网部署及其账号都不是该工具的验证对象。
- 回退：退出预览、更换上一份已确认的独立目录，或在无其他变更的临时分支先 git apply --check 反向补丁，再应用。不要在已有修改的主分支直接覆盖。
