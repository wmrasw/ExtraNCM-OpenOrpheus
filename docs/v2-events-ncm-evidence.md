# Open Orpheus v2 ctx.events / ctx.ncm 初版（2026-12-27，0.2.0-alpha.1）

- 同一个 OO 兼容层插件；v2 ctx 新增 `ctx.events`（song-changed / playback-state / progress）与 `ctx.ncm`（直接映射现有 v1 `window.betterncm.ncm` 快照/控制实现）。
- 不依赖主仓 React fiber / AudioPlayer 订阅：每 500ms 用既有 v1 ncm helper `getPlayingSong/getPlaybackState/getPlayingProgress` 取快照并比较变化；订阅时立即补发当前值（仅在对应类型有 listener 时更新 last 状态）。
- `ctx.events.on` 返回 off；`once` 自动退订；无 listener 时停止 timer；`ctx.unload`/disable 时清全部事件订阅。`ctx.ncm` 与 `ctx.services`（若存在）在 createContext 中设置。
- 自动测试：`test/v2-events.test.mjs` 2 条（事件变化/去重/清理/非法参数；fake ncm + mock timers）。adapter **72 pass**。

## 限制

- 500ms 轮询精度；不是原生事件、不含主仓 store 的 seek 偏移校准等。
- `ctx.ncm` 是 OO v1 ncm 对象，含 v1 兼容方法；v2 的权限校验仍只在 M1/M2 范围外。
- 没有实机播放用例（需音乐播放中验证；本轮只通过 VM 测试和代码路径）。
