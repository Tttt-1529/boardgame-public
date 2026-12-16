# 桌游大全

## 构建并运行本机 3080 版

需要 Node.js 24。Windows 使用系统自带的 `tar.exe`，macOS 和 Linux 使用 `unzip`。在仓库根目录执行：

```sh
npm run build:home
npm run start:home
```

打开 [http://127.0.0.1:3080/](http://127.0.0.1:3080/)。已有服务占用 3080 时，可以执行 `npm run start:home -- 3081`。

本机版包含登录、大厅、房间准备、观战、游戏牌桌、服务端和语音入口。构建从公开 Releases 取得经过核对的 v78 基线，再使用仓库归档的 v79 源码生成更新，逐文件核对构建结果。已有 v78 压缩包时可执行 `npm run build:home -- --baseline 路径/boardgame-v78-build.zip`。运行数据保存在构建目录的 `local-data/`。

## 源码和构建入口

- [完整本机 v79 源码与组件索引](docs/home-v79.md)
- [Windows 即开运行包、v78 构建基线与本机源码下载](https://github.com/Tttt-1529/boardgame-public/releases/tag/home-performance-v78-build)
- [独立的 Worker 构建与开发说明](docs/local-worker-build.md)
