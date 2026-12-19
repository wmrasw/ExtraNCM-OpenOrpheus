# Open Orpheus open-config 实机证据（0.1.0-alpha.5，2026-12-19）

环境：Open Orpheus 0.22.3 / Electron 45.7.0 / client 3.1.44.205670 / Windows x64；alpha.5 源码 install-dev 后重启（pid 21088，control port 65342）。

## control health/capability

- `control.json` after activate: `capabilities:{reload:true,pluginToggle:true,pluginConfig:true}`, token length 48, service `extrancm-openorpheus-control`.
- manager provider: `host.capabilities = {pluginList:true, pluginConfig:true, pluginToggle:true, pluginInstall:true, market:false, reload:true}`.
- action request: `POST /api/open-orpheus/action {action:"open-config",slug:"BGEnhanced"}` → `{ok:true, action:"open-config", result:{slug:"BGEnhanced", opened:true, snapshot:{installed:true,open:true,selected:"BGEnhanced",status:"已加载 · 配置界面已挂载",configHtmlLen:4069,...}}}`.
- adapter log: `control: plugin config requested {"slug":"BGEnhanced","opened":true}`.

## 六插件 onConfig 打开回归

| slug | opened | status | configHtmlLen |
| --- | --- | --- | --- |
| BGEnhanced | true | 已加载 · 配置界面已挂载 | 4069 |
| MaterialYouTheme | true | 已加载 · 配置界面已挂载 | 75 |
| TinyNCM | true | 已加载 · 配置界面已挂载 | 2138 |
| advanced-playbar | true | 已加载 · 配置界面已挂载 | 14244 |
| daily-recommend-history-30 | true | 已加载 · 配置界面已挂载 | 1219 |
| ncm-comment-filter | true | 已加载 · 配置界面已挂载 | 1023 |

## 管理器侧

- 真机 Open Orpheus 模式 → 「配置」：显示 Alert（onConfig → Open Orpheus 客户端内兼容层配置窗口）、6 行插件、`客户端内窗口` Tag、搜索框；点 BGEnhanced「配置」→ 出现 toast「已在 Open Orpheus 中打开「BGEnhanced」的配置页」并聚焦 Open Orpheus 窗口（配置界面可见）。
- 详情 Drawer 的「打开配置」按钮也在 OO 下出现并可打开同一配置宿主。
