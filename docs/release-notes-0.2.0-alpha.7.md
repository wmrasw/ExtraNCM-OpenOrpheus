# ExtraNCM OpenOrpheus 0.2.0-alpha.7（2026-12-28）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0-alpha.7

接续 0.2.0-alpha.6。仍是同一个 OO 插件 `com.wmrasw.extrancm-openorpheus`；推荐搭配 main **1.1.31** 使用。

## 变更

- **overlay 位置记忆显式 opt-in**：`ctx.host.overlay.showPage({ rememberPosition })`
  - 不传：每次按请求 x/y / 默认居中，不读不写位置（行为不变）。
  - `true`：按 `page` 作为 key；字符串（如 `'lyric'`）：同页多窗口自定义 key。
  - 仅记忆 x/y（width/height 仍用请求值）；保存于 `ctx.storage` 保留 key `__extrancm.overlayPositions`；`showPage` / `setBounds` 成功后回写，恢复经 workArea 钳制。
- 没有新增权限或 `V2_EXTRA_BASELINE` 变化（仍为 1.1.25）。

## 验证

- adapter **97 pass** / main **302 pass**；`check` / `check:links`。
- OO bootstrap VM 行为测试：rememberPosition:true 首次 setBounds 444/333 后，第二次 showPage 请求坐标恢复 444/333；不传时仍用请求值 10/20。
- main 官方客户端 3.1.44 实机：rememberPosition 拖动 controls 40,40→120,70 后 host reload 恢复 120,70；把 storage 改为 x=99999,y=-9999 后 host 重启恢复 1287,0（workArea 钳制）。
- 旧 alpha.6 用户可直接覆盖安装；未修改 v1 兼容语义。

## 已知限制

- OO 端 rememberPosition 只有 bootstrap 单测，未做 OO 0.22.4 实机记忆 E2E；main helper 实机已验证。
- 同 owner 最多 4 个 page 窗口；owner 仍全局单实例；page 与 legacy `showText` 不混用。
- 仍为 alpha pre-release，无兼容承诺。

## 资产

- `extrancm-openorheus-0.2.0-alpha.7.zip` — 131,417 B / 40 files / sha256 `cf336904e4d06733ddb6eb8a5ed14460f887a7c51a7daae5b98f55e75cdbd50b`
- `extrancm-openorheus-0.2.0-alpha.7.zip.sha256`
- `extrancm-openorheus-0.2.0-alpha.7.manifest.json`
