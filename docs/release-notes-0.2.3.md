# ExtraNCM OpenOrpheus 0.2.3（2026-12-30）

**0.2.2 的插件卡图标补丁（非预发布）。**

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.3

接续 0.2.2；目标不变：Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64、payload 3.1.44.205670、v2 兼容基线 ExtraNCM 1.1.34。

## 变更

- **插件卡图标**：`plugin/metadata.json` 增加 `"icon": "icon.png"`，新增 `plugin/assets/icon.png`（ExtraNCM 官方 ENCM 256px 图标；按 Open Orpheus 约定从插件 `assets/` 目录提供）。Open Orpheus 插件管理页不再为适配器显示默认方块图标。
- **打包**：`scripts/pack.mjs` 白名单纳入 `assets/icon.png`；发布 zip 由 43 文件增至 44 文件。
- **测试**：`test/pack-consistency.test.mjs` 新增图标声明/PNG 校验；版本引用更新到 0.2.3（adapter **110 pass**，原 109）。
- 无运行时 API/桥接/权限/兼容行为变化；v2 baseline 保持 1.1.34；Open Orpheus/payload 目标不变。

## 安装 / 更新

通过 ExtraNCM 主管理器：设置 → 管理模式「Open Orpheus」→「兼容层」页；未安装用 「安装最新版本 v0.2.3」，旧版用 「更新到 v0.2.3」，或本地 zip。手动安装与卸载见 https://github.com/wmrasw/ExtraNCM-OpenOrpheus/blob/master/docs/install.md；安装后需完整重启 Open Orpheus。

## 验证

- `npm test`：**110 pass**；`npm run check`：70 文件 0 失败；`npm run check:links`：12 文件。
- `npm run pack`：0.2.3 zip 157,206 B / 44 files，sha256 `8829dec12e9fb2752df4afc91dc692a16f2328b95a47d4982113ffb5e85eec48`；manifest 4,610 B；`.zip.sha256` 96 B；包内含 `assets/icon.png`（32,752 B）。
- 图标来源：`wmrasw/ExtraNCM` `assets/extrancm-256.png`；Open Orpheus 资产协议按插件 `assets/` 提供（`assets://plugins/<id>/icon.png`）。
- Open Orpheus 0.22.4 隔离测试实例（独立 APPDATA，不触碰真实 profile）成功加载含图标的 0.2.3 适配器；图标路径（`metadata.icon` → `assets://plugins/<id>/icon.png` → 插件 `assets/icon.png`）经 OO `app.asar` 源码与包内容核对；插件管理页目视确认待更新并完整重启 OO 后完成。

## 资产

- `extrancm-openorheus-0.2.3.zip` — 157,206 B / 44 files / sha256 `8829dec12e9fb2752df4afc91dc692a16f2328b95a47d4982113ffb5e85eec48`
- `extrancm-openorheus-0.2.3.zip.sha256`
- `extrancm-openorheus-0.2.3.manifest.json`

## 发布后

- GitHub release `v0.2.3`：isPrerelease=false / isDraft=false / latest=true；tag → `07e1db0`；publishedAt `2026-12-30T11:59:39Z`。
- 资产：zip 157,206 B / sha256 `8829dec12e9fb2752df4afc91dc692a16f2328b95a47d4982113ffb5e85eec48`；manifest 4,610 B / sha256 `a87b3be76baed387fe08a085e26541b85d988ac7d5c24e3ac3f9d48436841b41`；sha256 文件 96 B / sha256 `446deb7074ffea719261e090b5f6e56d8be2708255ca0646431765f71c714c2b`；下载复核一致；zip 44 文件含 `assets/icon.png`。
