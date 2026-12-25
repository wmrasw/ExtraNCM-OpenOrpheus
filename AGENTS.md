# AGENTS.md

## 定位

- 本仓是 ExtraNCM 的 Open Orpheus 独立实验仓（pre-alpha），不进入 ExtraNCM 1.x 主线。
- 主仓库 `wmrasw/ExtraNCM` 仅保留研究记录与 PoC 归档；不要在本仓任务中修改主仓库。
- 目标环境：Open Orpheus 0.22.3 / 0.22.4 / Windows x64 / payload 3.1.44.205670。其他版本不支持（0.22.4 支持为 2026-12-25 兼容验证，待发 alpha.16）。

## 边界

- 不修改 Open Orpheus 本体；不提交第三方 `.plugin` zip、用户数据、日志或密钥；
- 不承诺全量 BetterNCM 兼容；先读 [docs/scope.md](docs/scope.md)；
- 不把 `plugin/` 的 PoC 测试钩子当作产品接口。

## 命令

```
npm run check        # node --check syntax scan
npm run check:links  # local markdown link check
```

## 文档

- 当前状态：[docs/STATUS.md](docs/STATUS.md)；
- 范围：[docs/scope.md](docs/scope.md)；
- 架构：[docs/architecture.md](docs/architecture.md)；
- 路线：[docs/roadmap.md](docs/roadmap.md)。

改文档后请跑 `npm run check:links`；提交签 DCO。
