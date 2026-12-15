# 桌游大全发布

- 正式上线并核验公网入口后，将对应源码和构建配置提交并推送至 GitHub 的 `origin/main`。核对远端提交后再报告同步完成。
- 只同步该次发布的项目文件。房间数据、存档、凭据、训练产物和线上备份留在各自的运行环境。
- 线上资源由不同版本组合时，记录本次发布的版本、对应提交以及已核验的范围。

## 德州扑克 v35

`build-holdem-club.mjs` 使用发布前的共用入口备份，在指定的 web 目录生成德州扑克资源和共用入口。拆弹猫和四川麻将沿用原入口资源。

```powershell
node build-holdem-club.mjs <共用入口备份> <输出web目录> [依赖目录]
```

## 拆弹猫 v36

`build-kittens-reaction.mjs` 从发布前的拆弹猫资源目录和仓库源码生成客户端资源、好友房规则模块及发布文件清单。

```powershell
node build-kittens-reaction.mjs <发布前的拆弹猫资源目录> <输出目录> [依赖目录]
```

## 胡闹运动会与房间界面

使用原站的发布目录和仓库源码生成独立预览。预览进程使用独立房间目录，通过 `/magical-athlete` 进入。

```powershell
node build-room-platform.mjs <原站发布目录> <独立预览目录> [依赖目录]
```
