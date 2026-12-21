# app.readConfig / app.writeConfig 实机证据（2026-12-21）

## 官方语义
- 官方 `src/page/runtime/betterncm.js` 走 `POST /api/app/config`；`src/host/fsapi.mjs` 存在 `dataDir/config.json` 的对象里（键值即 JSON 值）。
- `readConfig(key, def)`：有 own key → 返回原值；没有 → `def === undefined ? null : def`；`writeConfig(key, value)`：合并写回并返回 `true`。
- OO 的 `app.getDataPath()` 是 `app.getPath('userData')`，因此为同相对位置 `<userData>/config.json`。

## 实现
- 新 `plugin/app-config.mjs`：`createAppConfigStore(file)`（read own/default/null、写入临时文件 + rename 原子替换；坏 JSON 按空对象启动）。
- `plugin/main.mjs`：新增 `appConfigRead` / `appConfigWrite` bridge op，默认路径 `path.join(app.getPath('userData'), 'config.json')`。
- `plugin/bootstrap-multi.js`：`betterncm.app.readConfig(key, def)` / `writeConfig(key, value)` 走 bridge，`def === undefined` 转 null；write 返回 boolean。
- `scripts/pack.mjs` 的 `RUNTIME_FILES` 追加 `app-config.mjs`。
- `npm test` 30 pass（新增 app-config store 的默认值/假值/混合 JSON/坏文件测试，及 shim/bridge/pack 静态断言）。

## 真机验证（1.1.6 host + OO 0.22.3 + adapter alpha.9+本地改动，loaded 5）
- 重启载入新 main 后：`typeof app.readConfig = function`、`typeof app.writeConfig = function`。
- `writeConfig('oo.compat.probe', {ok:true,n:7,list:[1,'x',null],nested:{a:false}})` → `true`；读回 deep-equal 原对象；`readConfig(missing)` → null；`readConfig(missing,'fallback')` → fallback；`readConfig(missing,false)` → false；`readConfig(missing,0)` → 0。
- `userData/config.json` 实际出现该对象；reload 后 `readConfig('oo.compat.probe')` 仍相同（文件持久化）。
- AdvancedPlayBar 集成：设置页毛玻璃 5→12 → `state.blur=12`，约 1.2 s 后 `config.json['advanced-playbar-settings']` 含 blur12（376 字符，app.writeConfig 生效）；删除 localStorage `advanced-playbar-settings` 并 reload → `state.blur=12` 且 localStorage 为 null（确认 app.readConfig 读回）。
- 恢复：localStorage 与 app.writeConfig 均写回 baseline（blur5, 375 字符），reload → `state.blur=5`、commentFilter ready、hijackRuleApplied=1；删除探针 key，config.json 仅留 baseline advanced 设置。

## 残留
- `app.readConfig/writeConfig` 已补；待 bump/发布 alpha.10。
