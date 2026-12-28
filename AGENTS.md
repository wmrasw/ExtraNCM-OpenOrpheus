# AGENTS.md

## 定位

- 本仓是 ExtraNCM 的 Open Orpheus 独立兼容层仓（0.2.0 起首个非预发布），不进入 ExtraNCM 1.x 主线。
- 主仓库 `wmrasw/ExtraNCM` 仅保留研究记录与 PoC 归档；不要在本仓任务中修改主仓库。
- 目标环境：Open Orpheus 0.22.3 / 0.22.4 / Windows x64 / payload 3.1.44.205670。其他版本不支持。

## 边界

- 不修改 Open Orpheus 本体；不提交第三方 `.plugin` zip、用户数据、日志或密钥；
- 不承诺全量 BetterNCM 兼容；先读 [docs/scope.md](docs/scope.md)；
- 不把 `plugin/` 的 PoC 测试钩子当作产品接口。

## 命令

```
npm run check        # node --check syntax scan
npm run check:links  # local markdown link check
npm test             # node --test
npm run pack         # release zip + sha256 + manifest (alias: pack:alpha)
```

## 文档

公开文档（随仓库）：`README.md`、[docs/README.md](docs/README.md)、[docs/install.md](docs/install.md)、[docs/scope.md](docs/scope.md)、[docs/v2-compat-scope.md](docs/v2-compat-scope.md)、[docs/release-notes-0.2.0.md](docs/release-notes-0.2.0.md)、[CONTRIBUTING.md](CONTRIBUTING.md)。

内部开发资料已移出公开仓库，位于工作区内部归档 `../ExtraNCM-internal-docs/NextNCM-OpenOrpheus/docs/`（保留原 `docs/` 相对路径，不随仓库发布）：

- 状态 / 路线 / 架构：`STATUS.md`、`roadmap.md`、`architecture.md`；
- 验收与证据：`0.2.0-acceptance-2026-12-28.md`、`m0-evidence.md`、`m1-evidence.md`、`v2-*-evidence.md` 等 `*-evidence.md`；
- 旧 alpha 发布说明：`release-notes-0.1.0-alpha.*.md`、`release-notes-0.2.0-alpha.*.md`。

改文档后请跑 `npm run check:links`；提交签 DCO。
