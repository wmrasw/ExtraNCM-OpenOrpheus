# ExtraNCM OpenOrpheus 0.1.0-alpha.17（2026-12-26）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.17 （2026-12-26T05:31:04Z，tag `v0.1.0-alpha.17` → `ae68192`）

为 Open Orpheus 上的 v1 插件提供环境探测快照 `betterncm.env`（与主仓 1.1.20 的 `ctx.env` 同形状）。

## 新增

- `betterncm.env` 只读快照（`Object.freeze`）：
  - `framework: 'extrancm'`
  - `frameworkVersion: '0.1.0-alpha.17'`（此兼容层的版本）
  - `host: 'open-orpheus'`
  - `hostVersion: '0.22.4'`（Open Orpheus 版本）
  - `adapterVersion: '0.1.0-alpha.17'`
- `main.mjs` 把 `hostVersion: app.getVersion()` 传入 bootstrap input。
- 官方 ExtraNCM 的 `ctx.env` / `betterncm.env` 报告 `framework:'extrancm'`, `host:'ncm'`, `hostVersion` 为客户端版本；两套宿主形状一致，插件可用 `env.framework === 'extrancm'` / `env.host === 'open-orpheus'` 分支。

## 验证

- adapter `npm test` 40 pass（新增 env probe bootstrap 回归 1 条）；主仓 1.1.20 `npm test` 276 pass；`check` / `check:links` 通过。
- OO 0.22.4 实机：guardOk true / loaded 5 / runtimeErrors [] / hijack applied1；`betterncm.env` 值正确且 `Object.isFrozen=true`；主界面 5 插件 loaded。
- 官方 ExtraNCM 1.1.20 实机（source host + schema-showcase）：v2 ctx.env 与 v1 betterncm.env 均为 `framework:'extrancm',frameworkVersion:'1.1.20',host:'ncm',hostVersion:'3.1.44.205670'`。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.17.zip` — 73,885 bytes, 22 files, sha256 `9debfa25b5e314cf55b7353b3d85ed01e65386831bfff327d094af18e6d878d4`。
- `dist/extrancm-openorheus-0.1.0-alpha.17.zip.sha256` / `.manifest.json`。
