# 文档索引

- [STATUS.md](STATUS.md)：当前阶段、已验证背景与阻塞；
- [app-config-evidence.md](app-config-evidence.md)：`app.readConfig` / `app.writeConfig` 官方语义、<userData>/config.json 存储、AdvancedPlayBar 读写集成验证（2026-12-21）；
- [bettermv-aligner-evidence.md](bettermv-aligner-evidence.md)：BetterMV 1.2.0 490 MB 对齐包的二进制 CORS fetch 修复与插件模型合并缺陷（2026-12-21）；
- [release-notes-0.1.0-alpha.11.md](release-notes-0.1.0-alpha.11.md)：0.1.0-alpha.11 发布说明（subApp / 多页面 injects）
- [release-notes-0.1.0-alpha.13.md](release-notes-0.1.0-alpha.13.md)：0.1.0-alpha.13 发布说明（pet-desktop extra hijack exclusion）
- [release-notes-0.1.0-alpha.12.md](release-notes-0.1.0-alpha.12.md)：0.1.0-alpha.12 发布说明（extra page startup hijack）
- [extra-hijack-evidence.md](extra-hijack-evidence.md)：extra page startup hijack（subApp）实测
- [page-injects-evidence.md](page-injects-evidence.md)：多页面 injects（subApp）支持与实测
- [boot-mask-evidence.md](boot-mask-evidence.md)：OO main 启动遮罩（pre-document + 插件进度 + 安全释放）实测
- [release-notes-0.1.0-alpha.10.md](release-notes-0.1.0-alpha.10.md)：0.1.0-alpha.10 发布说明（disabled hijack 过滤、BetterMV 二进制 fetch、app.readConfig/writeConfig）
- [release-notes-0.1.0-alpha.9.md](release-notes-0.1.0-alpha.9.md)：0.1.0-alpha.9 发布说明（RNP 取色/进度条、reload hijack re-arm、comment-filter hijack 兼容）；
- [rnp-display-evidence.md](rnp-display-evidence.md)：RNP 3.0.2 now-playing 歌词颜色/进度条缺失的封面 CORS 根因与修复、reload hijack 重新 arm 证据（2026-12-20）；
- [comment-filter-hijack-evidence.md](comment-filter-hijack-evidence.md)：RNP hijack 下 comment-filter 黑名单接口识别失败（wrapper 的 Function.toString 丢原源码）与修复（2026-12-20）；
- [disabled-hijack-evidence.md](disabled-hijack-evidence.md)：禁用 hijack 插件后 reload 仍套用规则的复现与修复（2026-12-20）；
- [release-notes-0.1.0-alpha.8.md](release-notes-0.1.0-alpha.8.md)：0.1.0-alpha.8 发布说明（v1 fs.readFile / writeFile / unzip / app.exec 补齐 + BetterMV 预览修复）；
- [readfile-evidence.md](readfile-evidence.md)：Alpha 0.1.0-alpha.8 `betterncm.fs.readFile` 修复与 BetterMV 场景预览恢复证据；
- [write-unzip-exec-evidence.md](write-unzip-exec-evidence.md)：Alpha 0.1.0-alpha.8 `fs.writeFile` / `fs.unzip` / `app.exec` 官方语义补全与实机证据；
- [scope.md](scope.md)：alpha 范围与验收草案；
- [install.md](install.md)：alpha zip / dev 安装、用户插件目录与版本守卫；
- [release-notes-0.1.0-alpha.7.md](release-notes-0.1.0-alpha.7.md)：0.1.0-alpha.7 发布说明（配置页精简 + 打开管理器）；
- [release-notes-0.1.0-alpha.6.md](release-notes-0.1.0-alpha.6.md)：0.1.0-alpha.6 发布说明（restart + restart capability）；
- [restart-evidence.md](restart-evidence.md)：restart 动作真机验证（API + UI）；
- [release-notes-0.1.0-alpha.5.md](release-notes-0.1.0-alpha.5.md)：0.1.0-alpha.5 发布说明（open-config + pluginConfig）；
- [release-notes-0.1.0-alpha.4.md](release-notes-0.1.0-alpha.4.md)：0.1.0-alpha.4 发布说明（live control channel + reload/pluginToggle）；
- [control-channel-evidence.md](control-channel-evidence.md)：control channel 实机验证；
- [release-notes-0.1.0-alpha.3.md](release-notes-0.1.0-alpha.3.md)：0.1.0-alpha.3 发布说明（原生配置页 MVP）；
- [config-page-alpha7-evidence.md](config-page-alpha7-evidence.md)：0.1.0-alpha.7 配置页精简与打开管理器实机证据；
- [config-page-evidence.md](config-page-evidence.md)：原生配置页实机验证；
- [release-notes-0.1.0-alpha.2.md](release-notes-0.1.0-alpha.2.md)：0.1.0-alpha.2 发布说明（MaterialYou cover CORS 修复）；
- [release-notes-0.1.0-alpha.1.md](release-notes-0.1.0-alpha.1.md)：0.1.0-alpha.1 发布说明与已知问题；
- [architecture.md](architecture.md)：PoC 基线的架构与假设；
- [roadmap.md](roadmap.md)：从 scaffold 到 alpha 的步骤；
- [m0-evidence.md](m0-evidence.md)：M0 版本守卫/安装脚本的本机 smoke 记录；
- [m1-evidence.md](m1-evidence.md)：M1 六插件子集、RNP now-playing、停用/卸载验收。

主仓库的研究记录与 PoC 全量证据：
- <https://github.com/wmrasw/ExtraNCM/tree/master/docs/archive/open-orpheus-bnm-compat-2026-12>
- <https://github.com/wmrasw/ExtraNCM/blob/master/docs/framework/landscape.md>
