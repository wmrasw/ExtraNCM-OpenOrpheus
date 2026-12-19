# ExtraNCM OpenOrpheus 0.1.0-alpha.7（2026-12-19）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.7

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

## 统一 OO 插件卸载清理（2026-12-19）

- 新增 adapter control capability `pluginUninstall` 与 `/v1/actions/uninstall-plugin`；`window.__bnmCompat.uninstallPlugin(slug, keepData)` 先 await 插件 `onUninstall` hooks，再 `unloadPlugin`，清 `bnm-compat.disabledPlugins.v1` 与 `config.betterncm.<slug>` / `storage.betterncm.<slug>`。`keepData:true` 时跳过 onUninstall/storage 清理。
- localStorage 残留审计：bootstrap 加载前为每个 slug 快照 `Object.keys(localStorage)` 到 `bnm-compat.storageBaselines.v1`；卸载后返回新增 `residueKeys`（过滤 `bnm-compat.*` / `config.betterncm.*` / 客户端噪声）。新增 `pluginStorageCleanup` capability + `/v1/actions/cleanup-storage-keys` 供主管理器在用户确认后清理残留。
- 主管理器在删 `.plugin` 前调用并返回统一 cleanup 结果，随后清 `unpacked/<NN>-<slug>`；OO 卸载有 `requirements` 依赖保护，两模式共用同一确认 Modal / keepData checkbox / 残留弹窗。
- 实机 `cleanup-probe`：baseline 不含 `cleanup-probe.loaded`；uninstall `hooks:1`、`removedKeys` 2、`residueKeys` 3 → reload loaded 5 → cleanup-storage-keys 删除 3；`keepData:true` 时 hooks 0、config/storage 保留。

## 验证

- 实机：Open Orpheus 0.22.3 / Electron 45.7.0 / 客户端 3.1.44.205670；配置页显示 `ExtraNCM 兼容层`、`适配器运行状态与插件概览。`、四按钮 `刷新状态 / 打开管理器 / 打开插件目录 / 打开日志位置`；三个指定文案已消失。
- 实机点击「打开管理器」→ 更新为 `已打开 ExtraNCM 管理器`，前台窗口切到 ExtraNCM 管理器；alpha.log `open-manager {"ok":true,"via":"host","focused":true}`。
- `manager-link.json` 在管理器启动后写入，适配器重装后保留；`runtimeFile` 指向当前 runtime.json。
- 首次打包遗漏 `extra-ncm-link.mjs` 已被实机发现（plugin load: Cannot find module）；把文件加入 scripts/pack.mjs 的 RUNTIME_FILES 后重打包。含卸载清理的最终包：17 files、58,895 B、sha256 `4b3ae09fba0dcffdaa19d7f152f4408a91ab944e1e8e25f5a1ef92d37415434d`。
- adapter `npm test`：13 pass / 0 fail；`npm run check` + `check:links` 通过。
- 主仓新增 manager-link 写/保留测试、统一卸载清理/基线/依赖测试；`npm test` 236 pass / 0 fail；`npm run check` 通过。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.7.zip` — 58,895 bytes, 17 files, sha256 `4b3ae09fba0dcffdaa19d7f152f4408a91ab944e1e8e25f5a1ef92d37415434d`。
