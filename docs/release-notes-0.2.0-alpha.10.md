# ExtraNCM OpenOrpheus 0.2.0-alpha.10（2026-12-28）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.10

接续 0.2.0-alpha.9；推荐搭配 main **1.1.34**。

## 变更

- 同步 main 1.1.34 的 `ctx.menu` 回归修复：
  - 原 `channel.call` 同步抛错时不再 catch 回退重复调用；原调用移出 try/catch，只调用一次且原样抛错。
  - `window.channel` 对象被整体替换后，`ensureHooked` 按对象 identity 重新挂钩并重置 menuclick bridge（同一 channel 对象上的 v1 theme wrapper 视为正常链，不重包）。
- 无新 API/权限；v2 基线仍 1.1.25。

## 验证

- adapter **99 pass** / main **309 pass**；`check` / `check:links`。
- main 1.1.34 回归：官方 3.1.44 smoke **17/17**（RNP slug 大小写检查修复后 hijack + body class 实际通过）；`compat:isolated` P0 10 插件实质 **10/10**（Furigana 首轮源记录缺失，单插件复跑 PASS）。
- 新增回归测试：原调用同步抛错只调用一次；window.channel 对象替换后重新安装 wrapper。

## 资产

- `extrancm-openorheus-0.2.0-alpha.10.zip` — 137,216 B / 41 files / sha256 `3a1ccac2f54433ae6fd72e01d31a536c19b1884f0cfdbd84d1aebe44ce7942c8`
- `extrancm-openorheus-0.2.0-alpha.10.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.10.manifest.json`
