# Control channel 实机证据（0.1.0-alpha.4，2026-12-19）

环境：Open Orpheus 0.22.3 / Electron 45.7.0 / client 3.1.44.205670 / Windows x64；alpha.4 源码 install-dev 后重启（pid 37552）。

## 启动与描述文件

- `alpha.log`：activate → `control server started {"port":49662,"pid":37552}` → `control bridge available {"port":49662}`；
- `control.json`（adapter directory）: `schemaVersion:1, service:"extrancm-openorpheus-control", adapterId, adapterVersion:"0.1.0-alpha.4", token(length 48), port:49662, pid:37552, startedAt, capabilities:{reload:true,pluginToggle:true}`；
- token 不在 `/api/open-orpheus/overview` / `/v1/health` 响应中；测试断言响应 JSON 不含 token。

## 主管理器 provider 读取 live（来自 `getOpenOrpheusOverview()`）

```
available: true
adapter.version: 0.1.0-alpha.4
host.mode: controlled
host.capabilities: {pluginList:true, pluginConfig:false, pluginToggle:true, pluginInstall:false, market:false, reload:true}
control.available: true, control.state: {active:true, injected:true, tickCount:6, mainPageUrl:"orpheus://orpheus/pub/app.html"}
injection.loadedCount: 6, injection.errorCount: 0, disabled: []
```

## 动作实测

1. `runOpenOrpheusAction({action:"reload"})` → `{ok:true,action:"reload",result:{requested:true}}`；alpha.log 依次 `control: reload main page requested` → `main page reload detected` → `inject start run 2` → `multi summary loaded 6, runtimeErrors []`（5 秒后 `tickCount:1`, `injected:true`）。
2. `runOpenOrpheusAction({action:"set-plugin-enabled", slug:"ncm-comment-filter", enabled:false})` → loaded 5，`disabled:["ncm-comment-filter"]`，插件行 `{loaded:false,disabled:true}`，runtimeErrors 0；
3. 再 `enabled:true` → loaded 6，`disabled:[]`，插件行 `{loaded:true,disabled:false}`，runtimeErrors 0；
4. 上述两次 toggle 均触发 `main page reload detected` + 新的 `inject start`，回到 injected:true。

- 复验：alpha.4 **zip** 覆盖安装并重启 → `control server started {"port":62399,"pid":18332}`、control.json v0.1.0-alpha.4/48 token、六插件 loaded 6、provider `host.mode:"controlled"` / `control.state.injected:true` / tick 3 / error 0；

## 门禁

- `node --test test/control-server.test.mjs`：1 pass；
- `node --test test/control-server.test.mjs test/version-guard.test.mjs test/adapter-paths.test.mjs`：8 pass / 0 fail；
- `npm run check`：19 files, 0 failed；
- 主仓库 `node --test test/open-orpheus-host.test.mjs`：7 pass（含 live 控制 enrich / capability gate / POST action route）。
