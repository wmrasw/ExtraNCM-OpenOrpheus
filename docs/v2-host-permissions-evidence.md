# Open Orpheus v2 权限 host 服务 + secret 字段（2026-12-27，0.2.0-alpha.1）

## 已接权限

| 权限 | API | 状态 |
|---|---|---|
| `files` | `ctx.fs.*` + `ctx.fs.pickFile` | host 服务已接；plugin-data/`<slug>` 隔离 |
| `net.fetch` | `ctx.http.fetch` | 复用主仓 net proxy（HTTPS 公网/SSRF 校验） |
| `local.net` | `ctx.local.fetch` | 复用主仓 local proxy（仅本机/私网） |
| `secrets` | `ctx.secrets.{get,set,remove}` | adapter 独立持久化 secrets.json |

其余权限（`helper.overlay` / `audio.fft` / `process.spawn` / `market.sources` / `client.launch` / `client.hijack` / `exec`）仍被 `v2 权限暂未支持: ...` 拦截，不执行插件代码。

## 能力票据与 host 侧权限判断

- `readV2Bootstrap` 每次加载为每个 v2 插件生成随机 32 hex capability，存到 main 内存 map（capability → slug），随 plugin input 下发；输入读取后立即 delete `window.__EXTRANCM_V2_INPUT__`。
- 新增 v2-only bridge ops：`v2Fs` / `v2NetFetch` / `v2LocalFetch` / `v2Secrets` / `v2PickFile`；每次调用先解析 capability → slug，再检查该 manifest 的 `permissions`。页面只拿 capability，不能伪造 slug。
- 这是 host 侧执行点，但不是强沙箱：页面仍是同 realm JS，旧 v1 `__bnmCompatBridge` 原本就对页面可见，不能用于防御恶意插件。ticket 只防止 v2 托管 API 的误用/错 slug。

## ctx.fs

- 数据根：`%APPDATA%/open-orpheus/extrancm-openorheus/plugin-data/<slug>/`；`path.resolve` 越界、绝对路径、`..` 拒绝。
- 支持 readDir / readFileText / writeFileText / readFile(Blob) / writeFile(Blob|ArrayBuffer) / exists / mkdir / remove / unzip / rename / pickFile。
- 二进制经 `writeFileBase64` 过 bridge（不是主仓那条流式 upload；大文件性能/体积不同于主仓）。`pickFile` 走 Electron dialog + accept 扩展名校验 + 复制到 `imports/`（未实机点 dialog）。
- unzip 使用既有 `zip-utils` 的 ZIP 限制。

## ctx.http.fetch / ctx.local.fetch

- 复制主仓 `net.mjs`（相同 header 白名单、超时/大小上限、重定向逐跳校验、SSRF/IP 私有地址策略）到 adapter `v2-net.mjs`，仅新增 `v2NetFetch` / `v2LocalFetch` 入口并拒绝 `savePath`。
- Live：`ctx.local.fetch('http://127.0.0.1:18901/ping')` → 200；`ctx.http.fetch('http://127.0.0.1:18901/ping')` 被拒绝 `blocked: only https allowed`。

## ctx.secrets + manager secret 字段

- 存储：`%APPDATA%/open-orpheus/extrancm-openorheus/secrets.json`，key = `plugin.<slug>.<name>`；`ctx.secrets.get` 缺失返回 null，`set/remove` 返回 boolean；bridge 成功日志对 `v2Secrets` 结果 redact。
- manager：新增 `/v1/actions/plugin-secrets`（list/set/remove）与 main `list-plugin-secrets` / `set-plugin-secret` / `remove-plugin-secret` actions；UI 在 OO v2 的 config schema 表单里对 secret 字段走这些 action，不再写 main `/api/secrets`。
- manager secret 只回名称列表，不回明文；表单留空保持原值。live：`list-plugin-secrets` 初次 `['pluginSecret']`；set apiToken=manager-token；重载后 plugin 内 `ctx.secrets.get('apiToken')` 读到 `manager-token`；列表 `['pluginSecret','apiToken']`。

## Live E2E（perm-probe fixture）

- manifest：`permissions: ['files','net.fetch','local.net','secrets']` + config schema `apiToken: {type:'string', secret:true}`。
- OO 0.22.4 载入：v2 loaded `['perm-probe']`, runtimeErrors []（权限不再 blocked）；plugin 记录：
  - `hasPermission:true,true,true,true`
  - `fsRead:hello-fs` / `fsDir:["in.txt"]`
  - `secretOnLoad:null` → manager set 后 reload `secretOnLoad:manager-token`
  - `local:200:true`；`httpBlocked: blocked: only https allowed`
  - `configMessage:manager-config` after /api/plugin-config
- main host snapshot：`capabilities.pluginSecrets=true`，row 带 permissions 与 configSchema secret 字段。
- uninstall keepData:false：`v2DataCleared:true`, `v2SecretsCleared:true`；plugin-data 目录消失，secrets 中 `plugin.perm-probe.*` 消失；reload 回 v1 loaded5、v2 results 清空。
- 测试：adapter **72 pass**（新增 host services 3 + host API 2）；main 285 pass。

## 仍未做

- 其余权限 API 与 `ctx.process.spawn` / `ctx.host.overlay` / `ctx.audio.openFFT` / `ctx.market` / `ctx.library` / `ctx.assets` 等。
- `ctx.fs.writeFile` 的流式路径与 pickFile 实机对话框验证。
- `ctx.pages` / `ctx.layers`、浏览器 UI 点击 E2E。
