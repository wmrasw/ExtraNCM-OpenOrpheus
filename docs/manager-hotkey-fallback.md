# Open Orpheus-only 管理器热键 fallback（2026-12-27）

## 问题

只启动 Open Orpheus、ExtraNCM host/manager 没运行时，`Ctrl+Alt+Shift+M` 无监听者：

- ExtraNCM host 启动时通过 helper `RegisterHotKey` 注册（`src/main.mjs` 的 `applyGlobalHotkey`）
- 官方客户端页面 runtime 有 DOM keydown fallback（`manager-entry.js`）
- OO adapter 不加载官方 runtime，也没注册快捷键 → 按下无反应，也不会唤醒 ExtraNCM

## 修复

新增 `plugin/manager-hotkey.mjs`（pack RUNTIME_FILES 已包含），adapter `activate()` 启动、`deactivate()` 停止：

- 读取 `%LOCALAPPDATA%/ExtraNCM/config.json` 的 `app.managerHotkey`（缺省 `Ctrl+Alt+Shift+M`）；每 5s 对齐设置
- 若没有健康的 ExtraNCM host（通过 manager-link.runtimeFile + /api/health 判断），用 Electron `globalShortcut` 接管；
- 按下后调现有 `openExtraNcmManager()`：先尝试现有 host 的 /api/manager/open，否则 spawn ExtraNCM.exe --manager；
- 当 host 可达时：先注销 adapter 的 globalShortcut，再写 host 的 `/api/app/config` → `app.managerHotkey` → host onConfigWrite → applyGlobalHotkey 重新注册，完成 handoff；
- handoff 失败则立即重新 arm；host 消失后经过 15s grace 再重新 arm；deactivate 注销并清除计时器。

## 实机验证（OO 0.22.4，ExtraNCM 1.1.20）

1. 当前 host 模式写为 open-orpheus，停止 host / manager / helper 后启动 OO-only。
2. adapter alpha.log：`manager hotkey fallback: armed {"accelerator":"Ctrl+Alt+Shift+M"}`。
3. 用 user32 keybd_event 模拟 Ctrl+Alt+Shift+M → `triggered` → `open result {"ok":true,"via":"launcher"}` → ExtraNCM manager 进程启动。
4. host 启动先报 `全局热键注册失败: Ctrl+Alt+Shift+M`（adapter 正持有），随后 adapter 写回配置后 host 日志 `全局热键已注册: Ctrl+Alt+Shift+M`；alpha.log `manager hotkey fallback: handed-off`。
5. 再次模拟快捷键：adapter fallback triggered 次数不变（host 接持）；ExtraNCM manager MainWindowTitle 存在且 Responding。
6. overview：available true, hostVersion 0.22.4, guardOk true, loaded 5, runtimeErrors 0, control injected true。
7. 随后 host 保持运行并重启 OO：alpha.log `activate` 后直接 `manager hotkey fallback: host-active`，没有 armed/register（不抢 host 的热键）。

## 自动检查

- `npm test` 45 pass（新增 manager-hotkey 5 条：缺省/空白配置、armed→callback→handoff、host active 不抢、配置变化 rebind、handoff 失败/re-arm、source wiring）
- `npm run check` / `npm run check:links` 通过
