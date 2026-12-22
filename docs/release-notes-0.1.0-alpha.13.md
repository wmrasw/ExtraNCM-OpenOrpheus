# ExtraNCM OpenOrpheus 0.1.0-alpha.13（2026-12-22）

发布：https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.1.0-alpha.13 （2026-12-22T03:39:23Z）

修复 pet-desktop 窗口被 extra-page hijack reload 打断的问题：`route=pet-desktop` 不再进入 subApp extra hijack/注入扫描，点击「唤醒」后「宠物渲染失败」不再出现。

## 修复

- 现象：宠物模式点「唤醒」→ 小欧窗口已创建并首帧渲染，随后出现 toast「宠物渲染失败」。
- 原因：pet-desktop 的 `modalReady`/runtime-input 是一次性握手；extra-page hijack 的 reload 后再次 `modalReady` 时 `pendingInputs` 已空 → `rendererFailed missing-input`。官方 ExtraNCM 1.1.8 同样复现。
- 修复：`plugin/page-injects.mjs` 新增 `isPetDesktopPageUrl()`；`plugin/main.mjs` 的 `scanExtraPages()` 在 URL 过滤后直接跳过 `route=pet-desktop`（不 attach / startup hijack / reload）。其它 `/pub/*.html`（login 等）保持原逻辑。
- 主仓 `src/loader/index.mjs` 同步用 `isPetDesktopTarget()` 让 `isExtraTarget()` 返回 false（1.1.9 修复）。

## 验证

- 适配器：`npm test` **37 pass**；`npm run check`、`check:links` 通过。
- 实机 OO（补丁后重启）：持久化的小欧窗口自动恢复（uuid=GR2BYH），日志走完 PetRenderer mount → rendererReady → show window，无 extra hijack/reload、无「宠物渲染失败」toast；`petWindowCreated=true`、`visibility=visible`，截图可见小欧本体。
- 本机升级 smoke（2026-12-22）：恢复 clean alpha.12 zip 作基线（loaded5）→ 覆盖 alpha.13 zip 并重启 OO → `adapter=0.1.0-alpha.13`、loaded5/error0、hijack applied1、pendingHijackRestart=[]；小欧 pet window 自动恢复存活、无「宠物渲染失败」toast。

## 资产

- `dist/extrancm-openorheus-0.1.0-alpha.13.zip` — 68,955 bytes, 20 files, sha256 `188f19f7d22d0cc04020ccb95a1be6c3f34925437809854a3a59f050a87ae327`。
- `dist/extrancm-openorheus-0.1.0-alpha.13.zip.sha256` / `.manifest.json`。
