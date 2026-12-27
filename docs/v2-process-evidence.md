# Open Orpheus v2 ctx.process.spawn / kill（2026-12-27，0.2.0-alpha.3 WIP）

- 新增 `plugin/v2-process.mjs`：`createV2ProcessService({ dataDir })` 按 slug 管理 manifest 声明的二进制进程。
- 权限：`OO_V2_SUPPORTED_PERMISSIONS` 加入 `process.spawn`（`exec` 仍 blocked；`ctx.process.exec` 不存在）。
- host 侧 `v2ProcessSpawn` / `v2ProcessKill` 经 per-load capability ticket 校验 `process.spawn`；`v2BinarySnapshot` 从 `readV2Bootstrap` 的 p.binaries 建立。
- `spawn({binary,args})` 校验：
  - binary 必须是 manifest `binaries[]` 的 id；platform 若是声明必须是 `win32-x64`；
  - path 必须在插件 unpacked 目录内（拒绝 `..`/盘符/绝对路径），文件存在；sha256 必须一致；
  - args 最多 32 项、每项 ≤2048 字符；
  - `cwd=plugin-data/<slug>/`；env 白名单（SYSTEMROOT/WINDIR/PATH/TEMP/TMP/USERPROFILE/APPDATA/LOCALAPPDATA）；`shell:false`、`windowsHide:true`、`stdio:'ignore'`；
  - 返回 `{pid, binary, path}`；过程错误 reject；按 slug 登记 child。
- `kill(pid)` 只结束当前插件登记且 PID 匹配的进程（Windows 用 `taskkill /PID <pid> /T /F`）；返回 `{killed}`；未知/越权/其他 PID → false。
- 清理：控制通道 disable（v1/v2 分支）、uninstall、restart、adapter deactivate、app will-quit 均 stop 对应/全部进程树；正常 exit 从 registry 移除。reload 不禁用不杀。
- 测试：adapter **84 pass**（新增 `test/v2-process.test.mjs` 4 条：路径/args、spawn/ownership/kill、bootstrap ctx.process、main wiring）；main 仍 **286 pass**。

## 实机（OO 0.22.4 + process-probe）

- fixture manifest：`permissions:['process.spawn']`；`binaries:[{id:'sleeper', path:'bin/ping.exe', sha256:<real>, platform:'win32-x64'}]`（包内 ping.exe 45,056 B）。
- onLoad：`ctx.process.spawn({binary:'sleeper', args:['-n','120','127.0.0.1']})` → `{pid:15444, binary:'sleeper', path:'bin/ping.exe'}`；PID 存活。
- 未声明 binary `nope` → reject `未声明的二进制: nope`；`ctx.process.exec` = undefined。
- `kill(15444)` → `{killed:true}`；`kill(999999)` → `{killed:false}`；随后 `process.kill(15444,0)` → ESRCH。
- 通过页面 ctx 再 spawn → PID 28980（存活）；control `plugin-enabled false` → reload 后 PID 已经 ESRCH，v2 state=disabled，v1 loaded5。
- re-enable → spawn PID 50268；control `uninstall-plugin` → PID 已经 ESRCH；移除文件/reload → v2 results 清空、v1 loaded5。
- 清场后重启 OO 无 debug 端口，baseline loaded5 / errors0。

## 限制

- 只支持 manifest 已声明 binary；不接受任意路径或 shell/command line 拼接；无 stdout/stderr 回调。
- `exec` 仍未实现；v2 不提供任意系统命令。
- 进程只在明确 disable/uninstall/restart/deactivate/will-quit 时清理；普通 reload 保留（与主仓生命周期一致）。
- 尚未在真实长跑中验证孤儿进程回收（只测显式 kill/disable/uninstall）；Windows 依赖 `taskkill /T /F`。
- 声明为 .bat/.cmd/.ps1 的 binary 按主仓同样走 shell:false，是否能直接启动未实机验证；当前实机用 .exe。