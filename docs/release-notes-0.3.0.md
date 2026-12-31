# ExtraNCM OpenOrpheus 0.3.0（2027-01-01）

**0.2.5 之后的 Open Orpheus 启动计数与配置页版本（非预发布）。**

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.3.0

接续 0.2.5；目标不变：Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64、payload 3.1.44.205670；v2 兼容基线保持 **ExtraNCM 1.1.45**（权限/API/loader 语义未变）。建议主仓 ExtraNCM **1.2.2+**（兼容性预检已识别 0.3.0；1.2.2 同时补全 OO v2 插件详情「文件 / 文件大小」），最低 1.1.45+（`audio.stream` 权限）。

## 变更

- **启动遮罩计数包含 v2**：主进程在注入前先统计 v1 + v2 总数并传给 v1 启动遮罩（`__EXTRANCM_OPENORPHEUS_INPUT__` 的 `bootBase`/`bootTotal`）；v2 执行前注入 `window.__EXTRANCM_V2_BOOT__`，`bootstrap-v2.js` 在加载 v2 插件后推进进度。6 个插件（5 个 v1 + 1 个 v2）现在显示 `x/6`，不再出现 `5/5`；v2 加载阶段保持 `5/6`，完成后 `6/6` 再关闭遮罩。
- **配置页「已加载插件」聚合 v1 + v2**：配置页（`plugin/assets/configuration/index.mjs`）把 v1 `injection` 与 v2 结果合并计算——`已加载插件 6 / 6`、插件区 `6 已加载 / 6 个`，插件列表包含 v2 行（已加载/失败状态）；「待处理问题」与错误列表计入 v2 `runtimeErrors` 与 v2 插件错误；仅有 v1 结果时仍为 `5 / 5`。`buildConfigStatus` 的 v1 `injection` 字段语义未改（聚合在渲染层）。
- **配置页右上角 GitHub 仓库按钮**：版本徽标旁新增 26×26 GitHub 图标按钮（`data-xno-action="open-repo"`）；点击经 `plugin-manager.cjs` → `CONFIG_ACTION_CHANNEL` → `main.mjs` 的 `open-repo` 分支，用 `shell.openExternal` 打开仓库。仓库地址由 `resolveRepoUrl(metadata)` 从 `metadata.homepage` 解析，仅接受 `https://github.com/<owner>/<repo>`，缺失/非 GitHub/带额外路径时回退 `https://github.com/wmrasw/ExtraNCM-OpenOrpheus`。
- **不加 i 关于按钮**：OO 插件详情外壳已经展示名称、版本、作者与简介，配置页头部也有标题/副标题/版本徽标；i 按钮只会重复信息，GitHub 按钮作为去仓库入口保留。
- **兼容性/边界**：v2 基线、权限、API、loader 语义不变；新增权限无；`plugin/config-status.mjs` 仅新增纯函数 `resolveRepoUrl`。

## 启动遮罩：为什么最终不加等待

- 官方版每个插件都异步向 host 取源码，进度能按 `1/5 → 5/5` 重绘；OO 适配器把 v1 源码内嵌在页面里同步执行，进度标签虽连续变更，但在同一 JS 任务内浏览器来不及绘制，旧版只看到最终 `5/5`。
- 0.2.6 开发期曾评估每步等一帧的方案并做过隔离实拍；实测 `0/6 → 5/6` 仅约 0.62s，其中 `3/6` 约 20ms、`4/6` 约 29ms，肉眼基本闪过去，收益远小于启动延时。**0.3.0 最终不加任何等待**，只保留计数修复（v2 计入总数）。
- 0.3.0 发布 zip 隔离 profile 实测（Open Orpheus 0.22.4，CDP 9351）：历史 `0/6 @+0ms → 1/6 @+15ms → 2/6 @+35ms → 3/6 @+36ms → 4/6 @+37ms → 5/6 @+37ms → 5/6 @+911ms（v2 阶段）→ 6/6 @+914ms`；遮罩 `hideReason=done`，显示约 2.46s；v1 loaded 5 + v2 loaded 1（`menu-custom`），`runtimeErrors: []`、`errors: []`。3/6–5/6 在 1–2ms 内完成，浏览器不会逐帧绘制，这是无等待的预期结果；最终值正确为 `6/6`。

## 配置页

- 统计卡片「已加载插件」`6 / 6`（5 个 v1 + 1 个 v2）、插件区 `6 已加载 / 6 个`，列表含「右键菜单示例（ctx.menu）」行；`待处理问题` 与错误列表计入 v2 runtime/插件错误，仅 v1 结果时保持 `5 / 5`。
- 右上角 GitHub 按钮：`open-repo` → `resolveRepoUrl(metadata)` → `shell.openExternal`；`open-repo` 成功提示「已打开 GitHub 仓库」，失败在配置页提示错误，不会抛出未捕获异常。
- 预览：用真实 `alpha-results.json` + `alpha-results-v2.json` + 6 个插件目录数据静态渲染，`已加载插件 6 / 6`、6 行插件、右上角 GitHub 按钮显示正常（路径已脱敏；预览文件见交付目录 `config-page.png`）。

## 验证

- 单测：`npm test` **130 pass / 0 fail / 0 skipped**（新增 `test/config-page.test.mjs` 5 条：v1+v2 聚合 6/6、无 v2 时 5/5、v2 错误计数、GitHub 按钮/`open-repo` 接线、仓库 URL 白名单；`test/boot-mask.test.mjs` / `test/v2-bootstrap.test.mjs` 覆盖 v1/v2 遮罩计数）；`npm run check` **73 文件 0 失败**；`npm run check:links` **15 文件**；`npm run pack` 与 `test/pack-consistency.test.mjs` 一致性通过。
- OO 0.22.4 隔离 profile（0.3.0 发布 zip，CDP 9351）：guard ok；`alpha-results.json` 5 loaded / `alpha-results-v2.json` 1 loaded（`menu-custom`），无 runtime/source 错误；启动遮罩历史如上。真实 OO profile 与真实安装未改动，隔离进程已停止。
- 未覆盖：未在真实 profile 更新安装 0.3.0（真实环境仍为 0.2.5，等待用户更新）；未实际点击 GitHub 按钮打开浏览器（`openExternal` 调用与 URL 校验由单测/代码覆盖）。

## 资产

- `dist/extrancm-openorheus-0.3.0.zip` — **167,243 B / 45 files / sha256 `61236c1edbff7b7c0dd2d39d2d15e2822e2fe3fa577f7b3fbf7860a0d87613da`**
- `dist/extrancm-openorheus-0.3.0.zip.sha256` — 96 B（sha256 `52efd8eefa7d5a752b3840aa15d5f366edc27fc1aa1d2bf8c7a74208090151cc`）
- `dist/extrancm-openorheus-0.3.0.manifest.json` — **4,705 B / sha256 `f8035ac4201b0bb8c6d3a95ebfee68bb572b6294dd0cad2b4af0e9fa2d7ed0dd`**
- 注意：`dist/` 被 gitignore，不提交；本版资产由上述本地 pack 生成并随 GitHub Release `v0.3.0` 发布。如需重新 pack，zip 内时间戳会变化导致 hash/大小改变，需同步本文件与内部记录。

## 升级/兼容

- 0.3.0 不改变 v2 基线（1.1.45）、权限与插件 API；旧 v2 插件行为与 0.2.5 一致。
- 主仓 ExtraNCM 1.1.45+ 可运行；建议 1.2.2+（兼容性预检已识别 0.3.0；1.2.2 补全 OO v2 详情文件/大小字段）。
- 启动遮罩与配置页仅 OO 适配器侧；官方网易云模式不受影响。


## 发布后

- GitHub release `v0.3.0`：isPrerelease=false / isDraft=false / latest=true；tag `v0.3.0` → `21031eb`（lightweight）；publishedAt `2026-12-31T16:11:38Z`（本地 2027-01-01 00:11:38 +08:00）。
- 资产：zip **167,243 B / 45 files / sha256 `61236c1edbff7b7c0dd2d39d2d15e2822e2fe3fa577f7b3fbf7860a0d87613da`**；manifest **4,705 B / sha256 `f8035ac4201b0bb8c6d3a95ebfee68bb572b6294dd0cad2b4af0e9fa2d7ed0dd`**；sha256 文件 96 B / sha256 `52efd8eefa7d5a752b3840aa15d5f366edc27fc1aa1d2bf8c7a74208090151cc`；从 GitHub 下载复核一致。
- zip 45 文件、metadata 0.3.0、`plugin/v2-audio.js` 等 0.2.5 内容保留；含配置页 v1+v2 聚合、GitHub `open-repo` 按钮、`resolveRepoUrl`、启动遮罩 `bootTotal`/`__EXTRANCM_V2_BOOT__` 计数且无 `bootMaskYield` 等待标记；`npm test` 130 pass / `check` 73 文件 / `check:links` 15 文件；CI `52996990166`（Node 22/24）success。
- 主仓 ExtraNCM **1.2.2** 同轮发布：`open-orpheus-compat.mjs` 识别 0.3.0 → 基线 1.1.45；并补全 OO v2 插件详情「文件 / 文件大小」。
