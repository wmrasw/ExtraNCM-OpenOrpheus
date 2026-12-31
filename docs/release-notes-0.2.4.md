# ExtraNCM OpenOrpheus 0.2.4（2026-12-31）

**0.2.3 之后的 overlay 多 owner 对齐版本（非预发布）。**

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.4

接续 0.2.3；目标不变：Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64、payload 3.1.44.205670；v2 兼容基线 ExtraNCM 1.1.34 → **1.1.44**。

## 变更

- **overlay 多 owner**：`ctx.host.overlay.showPage` 支持多个插件并发；每个 owner 最多 4 个、全局最多 8 个活跃 page 窗口（超限分别报错）；page 窗口可与 legacy 文本 overlay 共存，旧文本 overlay 仍为全局单实例。snapshot 的 `windowCount` 为全局 page 数，新增 `ownerWindowCount`。
- **owner 隔离与关闭**：带 `id` 的控制/关闭按 owner 校验，跨 owner 返回“overlay 窗口不存在或不属于当前插件”；无 id `close()` 只关闭本 owner 的 legacy 文本 + 全部 page 窗口，不触碰其它 owner，且无资源时幂等成功；返回 `closedCount` / `remaining`（全局 page 数）/ `ownerRemaining`（本 owner 剩余 page 数）/ `closedText`；生命周期 closed 事件补充 `ownerRemaining`；`stopSlug` 只清理指定 owner。
- **legacy 文本语义**：无文本时 `hide()` / `setClickThrough()` 为 no-op（不创建窗口、不占用文本槽）；`update()` 无文本时可创建并占用文本槽（与 page 共存）；`showText` / `update` / `show` 可创建/占用文本；其它 owner 持有文本时无 id 文本方法被拒（`helper.overlay 正被插件 X 占用；请等待其关闭或卸载`）；`hide()` 仅隐藏文本、不隐藏 page，且不释放 owner。
- **v2 兼容基线**：`engines.extrancm` 兼容基线 1.1.34 → **1.1.44**（0.2.4 起按 1.1.44 判定；旧插件如 `>=1.1.33` / `>=1.1.34` 仍满足）。
- **仍未支持**：`audio.fft` / 网易云进程 loopback、`market.sources`、`client.launch`、`client.hijack`、`exec` 等；这些权限仍被 OO 拒绝。
- **测试**：`test/v2-overlay.test.mjs` 13 → 16 条（多 owner page、4/8 限额、page+旧文本共存、跨 owner 拒绝、owner 精确关闭、no-op/`update()` 创建、`stopSlug`、bootstrap legacy 桥接）；`test/v2-manifest.test.mjs` 基线断言更新到 1.1.44；版本引用更新到 0.2.4；adapter **113 pass**（原 110 + 3）。

## 安装 / 更新

通过 ExtraNCM 主管理器：设置 → 管理模式「Open Orpheus」→「兼容层」页；未安装用 「安装最新版本 v0.2.4」，旧版用 「更新到 v0.2.4」，或本地 zip。手动安装与卸载见 https://github.com/wmrasw/ExtraNCM-OpenOrpheus/blob/master/docs/install.md；安装后需完整重启 Open Orpheus。

## 验证

- `npm test`：**113 pass**（0 fail / 0 skipped）；`npm run check`：70 文件 0 失败；`npm run check:links`：13 文件。
- `npm run pack`：0.2.4 zip 158,007 B / 44 files，sha256 `8ebdbce8e9d8edcdf0d02713e4797e6a53402bcb2ef50e9ff61612bf4cf36361`；manifest 4,610 B / sha256 `2d64950fdff38ce12411890fc2db81adf5e82d7c2f8383e20b7ea073d5b426d9`；`.zip.sha256` 96 B / sha256 `b153611ddb9c6ff2311a96de02ddeb00294ea44a8422ea0a8416045120c3ccb8`。
- 单元/VM 覆盖：多 owner page、跨 owner 控制拒绝、owner 精确关闭、page/文本共存、无文本 no-op、`update()` 创建文本、owner 文本独占转移、4/8 限额与 `stopSlug`；bootstrap handle/legacy 桥接；v2 基线 1.1.44 门禁。
- **Open Orpheus 0.22.4 真机实测通过**（隔离 profile：`OPEN_ORPHEUS_CUSTOM_DATA_DIR` + CDP 9333；adapter 0.2.4 候选 zip）：`overlay-board`（2 个 page）与第二 owner 探针（1 个 page + 1 个 legacy 文本，manifest `engines.extrancm >=1.1.44`）同时加载，`loadedPluginsAfter` 2 个、`runtimeErrors: []`；CDP 同时看到 3 个 page overlay + 1 个 legacy 文本窗口；snapshot `windowCount=3`、第二 owner `ownerWindowCount=1`；无文本 `hide()` 为 no-op；第二 owner 关闭自己的 page 后，另一 owner 的 2 个 page 与 legacy 文本仍存活；overlay-board 关闭两页后 legacy 文本仍存活；legacy 文本与探针页面内容渲染正常。
- **未完成**：全新 OS profile 的安装 / 启用 / 禁用 / 卸载全流程验收；`audio.fft` / 网易云进程 loopback 不在本版范围。

## 资产

- `extrancm-openorheus-0.2.4.zip` — 158,007 B / 44 files / sha256 `8ebdbce8e9d8edcdf0d02713e4797e6a53402bcb2ef50e9ff61612bf4cf36361`
- `extrancm-openorheus-0.2.4.zip.sha256` — 96 B
- `extrancm-openorheus-0.2.4.manifest.json` — 4,610 B

## 发布后

- GitHub release `v0.2.4`：isPrerelease=false / isDraft=false / latest=true；tag → `de255a7`；publishedAt `2026-12-31T10:03:58Z`。
- 资产：zip 158,007 B / 44 files / sha256 `8ebdbce8e9d8edcdf0d02713e4797e6a53402bcb2ef50e9ff61612bf4cf36361`；manifest 4,610 B / sha256 `2d64950fdff38ce12411890fc2db81adf5e82d7c2f8383e20b7ea073d5b426d9`；sha256 文件 96 B / sha256 `b153611ddb9c6ff2311a96de02ddeb00294ea44a8422ea0a8416045120c3ccb8`；从 GitHub 下载复核一致；zip 44 文件、metadata 0.2.4、v2 baseline 1.1.44、overlay 多 owner 代码标记均在包内。
