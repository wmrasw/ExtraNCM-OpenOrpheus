# M0 evidence（2026-12-18）

> 本轮是在本机临时验证（测试后已清理）；不是 CI 真机验证。

## 单元

`npm test` 覆盖 `plugin/version-guard.mjs`：4 tests / 4 pass。`npm run check` 覆盖 10 个 JS/CJS/MJS 文件。

## 宿主 smoke（通过）

- 用 `node scripts/install-dev.mjs --force` 复制插件到
  `%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorpheus`；
- 测试时把主仓 PoC 归档里的 4 个基线 fixture 临时复制到已安装插件的 `fixture/plugins`（**不在仓库中**）；
- 为在无人操作 Plugin Manager UI 的情况下触发宿主 activation，测试临时把 `com.wmrasw.extrancm-openorpheus` 写进 `plugins.enabled`（**仅测试用；install-dev 脚本不改 DB**）；
- 启动后：

  ```json
  {"ok": true, "actual": {"hostVersion":"0.22.3","electronVersion":"45.7.0","clientVersion":"3.1.44.205670"}, "errors":[]}
  ```

  → `alpha.log` 含 `guard:true`，`alpha-results.json` 显示 loaded 4（MaterialYouTheme / advanced-playbar / ncm-comment-filter / bnm-lifecycle-probe），runtimeErrors=[]。

## 版本守卫 fail-closed（通过）

把临时安装副本里的 `hostVersion` 期望改为 `0.22.4` 后重启：

```json
{"ok": false, "errors": ["hostVersion: expected 0.22.4, got 0.22.3"]}
```

→ `alpha.log` 有 `activation refused: unsupported environment` 与 `deactivate`；没有生成新的 `alpha-results.json`（未注入）。

## 版本来源

初始守卫用 `app.getAppPath()/versions.json` 读取客户端版本失败（该文件不存在，得到空字符串 → 正确被 fail-closed 拒绝）。修正为从 `app.getAppPath()/.vite/build/versions-*.js`（asar 内，`version:"3.1.44"` / `build:"205670"`）解析后通过。没有用恒定的 fallback 绕过守卫。

## 清理

- 关闭 Open Orpheus；`node scripts/uninstall-dev.mjs` 删除临时安装目录；
- 测试临时加的 `plugins.enabled` 行已删除（为 null）；
- 主仓 PoC 的 `fixture/plugins` 仍是 4 个基线插件。

## 尚未验证

- 在 **Plugin Manager UI 中实际点击启用**（本轮用临时 settings row 促成 activation）；
- 禁用插件后的清理、卸载后的宿主行为（脚本只删除目录，未改 DB）；
- CI 中真机验证。
