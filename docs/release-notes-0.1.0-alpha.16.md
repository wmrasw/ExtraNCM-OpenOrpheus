# ExtraNCM OpenOrpheus 0.1.0-alpha.16（2026-12-25）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.16 （2026-12-25T16:06:17Z，tag `v0.1.0-alpha.16` → `86addfb`）

适配 Open Orpheus 0.22.4（保留 0.22.3 兼容）。

## 变更

- 版本守卫允许 Open Orpheus 0.22.3 / 0.22.4；Electron 45.7.0 与 client 3.1.44.205670 固定不变；未知 host 仍 fail closed。
- 版本守卫错误信息改为列出全部允许的 host 版本。
- 其余与 alpha.15 相同（boot mask 外观设置等）。

## 验证

- `npm test` 39 pass（含 0.22.3 / 0.22.4 正向与未知 host fail-closed）；`npm run check` / `check:links` 通过。
- ExtraNCM 1.1.19 `npm test` 273 pass；`check` / `check:links` 通过。
- OO 0.22.4 实机：guardOk true / hostVersion 0.22.4 / Electron 45.7.0 / client 3.1.44.205670；control injected true；loaded 5/5（MaterialYouTheme、RefinedNowPlayingNext、TinyNCM、advanced-playbar、ncm-comment-filter）；runtimeErrors []；hijack rulesSelected 2 / applied 1；rnpDispatchHookCalls 5。
- 已知噪声：bootstrap 自检固定探测 `input.pluginPath + '/index.css'`，MaterialYouTheme 1.0.4 包内没有 index.css → `mountFileTestError`，不影响 loaded 5/runtimeErrors[]（非 0.22.4 引入）。
- 详见 [open-orpheus-0.22.4-evidence.md](open-orpheus-0.22.4-evidence.md)。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.16.zip` — 73,805 bytes, 22 files, sha256 `199c44f106be6fe18e8875454cda582728db0de5c84666eb568610b9063ae972`。
- `dist/extrancm-openorheus-0.1.0-alpha.16.zip.sha256` / `.manifest.json`。
