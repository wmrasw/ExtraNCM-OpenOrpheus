# 「打开管理器」在 host 未运行时自动拉起（2026-12-27）

- 反馈：OO 兼容层配置页点「打开管理器」提示「未检测到运行中的 ExtraNCM 管理器。它可能已退出；请先打开 ExtraNCM 管理器后再试。」
- 根因：openExtraNcmManager 在有 manager-link.json 时只按标准安装路径（LOCALAPPDATA/Programs/ExtraNCM、Program Files）找 ExtraNCM.exe；便携版或非默认安装路径找不到 launcher，只能落到旧错误文案。
- 修复：新增 findExtraNcmLauncherFromHint()，从 manager-link 的 managerRoot / managerHostExe / mainEntry 逐级向上找 ExtraNCM.exe，命中后 detached spawn `--manager`；标准路径作为第二回退。失败文案改为提示从开始菜单/桌面重新打开。
- 测试：adapter 47 pass（新增 portable manager-link 提示发现并 spawn 的测试）；check 通过。
- alpha.18 重新打包：76,511 B / 23 files / sha256 f88370cf…
