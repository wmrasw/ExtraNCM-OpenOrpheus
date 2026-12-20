# ExtraNCM OpenOrpheus 0.1.0-alpha.7（2026-12-19）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.7 · 发布于 2026-12-20T03:36:10Z

## 原生配置页

- 去掉 `OPEN ORPHEUS · 兼容层` kicker。
- 简介只保留 `适配器运行状态与插件概览。`，删除 BetterNCM/BNM 句。
- 删除只读状态页（MVP）和重启才发现插件文件变更的 footer。
- 新增「打开管理器」按钮（在「刷新状态」之后），点击后调用 ExtraNCM 管理器的 `/api/manager/open`，聚焦已有管理器窗口。

## 打开管理器与 manager-link.json

- 管理器在安装/更新适配器时、以及每次启动时，将自身位置写入适配器目录 `manager-link.json`（managerRoot / runtimeFile / managerHostExe / nodeExe / mainEntry / managerVersion），重装兼容层时保留该文件。
- 配置页新增 config bridge action `open-manager`；`plugin/extra-ncm-link.mjs` 优先读取 `manager-link.json` → runtime.json → `POST /api/manager/open`（带 token）。
- 检测不到时提示：「未检测到 ExtraNCM 管理器：可能尚未安装，或还没有通过管理器安装/更新兼容层插件。」；有旧版 hint 但 host 不可达时提示管理器可能已退出。
- 旧管理器（未写 hint）保留有界 runtime 候选/已安装启动器回退；不会无界扫描。

## 客户端内 UI 收口（2026-12-19 晚）

- 删除 BNM 悬浮按钮与「BetterNCM 兼容层」插件列表 Modal；不再有侧栏插件列表/数量/禁用/状态栏/重载按钮。adapter 的 `enablePlugin/disablePlugin` 等控制接口仍保留，供管理器调用。
- `configHost` 按主仓 `src/page/runtime/config-page.js` 移植为单插件页：640px 居中、`<plugin> · 设置`、`prefers-color-scheme` + `ncm-light-theme`、×/Esc、onConfig DOM 原样、空值/未加载/v2/onConfig 失败提示。`getSnapshot().modal.width=640`, `navCount=0`。
- `app.showClientPanel` 对 OO 开放且默认关闭：manager-link 增加 `clientPanel`（managerLinkContext + onConfigWrite）；bootstrap 读取后注入官方同款绿色「插件」排障面板（340px；客户端版本/注入状态/运行时版本/本地服务/插件目录/已发现/已加载/插件状态 + 刷新/管理器窗口/重载页面）。false 时无任何 DOM；开启后重载 OO 页面生效。
- 实机：showClientPanel=false 无 `bnm-compat-open-config` / `__oo_client_panel_host__`；Manager 打开 ncm-better-mv → `BetterMV · 设置`、640×564、onConfig DOM 1 个、matchMedia dark=true 时 bg rgb(27,28,33) / fg rgb(232,232,234)；切 true → manager-link true → reload → `窗口「插件」按钮` + 5 插件 + 3 actions；切回 false → 消失、loaded 5。

## 验证

- 实机：Open Orpheus 0.22.3 / Electron 45.7.0 / 客户端 3.1.44.205670；配置页显示 `ExtraNCM 兼容层`、`适配器运行状态与插件概览。`、四按钮 `刷新状态 / 打开管理器 / 打开插件目录 / 打开日志位置`；三个指定文案已消失。
- 实机点击「打开管理器」→ 更新为 `已打开 ExtraNCM 管理器`，前台窗口切到 ExtraNCM 管理器；alpha.log `open-manager {"ok":true,"via":"host","focused":true}`。
- `manager-link.json` 在管理器启动后写入，适配器重装后保留；`runtimeFile` 指向当前 runtime.json。
- 首次打包遗漏 `extra-ncm-link.mjs` 已被实机发现（plugin load: Cannot find module）；把文件加入 scripts/pack.mjs 的 RUNTIME_FILES 后重打包。含卸载清理的最终包：17 files、60,456 B、sha256 `ff159e622873ece61547bd15d58f3bcde681ffbdc709602453f9e2caf332af95`。
- adapter `npm test`：13 pass / 0 fail；`npm run check` + `check:links` 通过。
- 主仓新增 manager-link 写/保留测试、统一卸载清理/基线/依赖测试；`npm test` 236 pass / 0 fail；`npm run check` 通过。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.7.zip` — 60,456 bytes, 17 files, sha256 `ff159e622873ece61547bd15d58f3bcde681ffbdc709602453f9e2caf332af95`。
