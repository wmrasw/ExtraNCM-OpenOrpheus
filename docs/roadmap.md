# 路线：从 scaffold 到 alpha

## 已完成（脚手架）

- [x] 独立仓库与独立发布节奏；
- [x] 从主仓库 PoC 归档复制 `plugin/` 基线（未清理）；
- [x] 基础文档、许可证、CI 语法/链接门禁。

## M0 — 可安装的骨架

- [x] 定义并实现最小 dev 安装/卸载入口：`scripts/install-dev.mjs` / `uninstall-dev.mjs`；只复制/删除 `plugin/`，不改 DB；启用走 Plugin Manager（[docs/install.md](install.md)）；
- [x] 清理 lifecycle/ui 测试钩子和 fixture 输入路径；用户插件目录 + manifest 驱动 hijack 已接上（真实发布包仍未定义）；
- [x] 版本守卫：只放行 Open Orpheus 0.22.3 / Electron 45.7.0 / client 3.1.44.205670；不匹配 `activate()` throw，不注册 bridge；
- [ ] （可选）按主仓模型展示插件的 `incompatibleWith` / `incompatible` 作者声明警告；不做强制互斥或核心特判。

## M1 — 受支持子集验收

- [ ] 全新 profile 安装 → 插件加载 → 禁用 → 卸载；
- [ ] 6 个受支持插件的干净回归；
- [ ] RNP now-playing（无 Apple 时）验收；
- [ ] 回退：一键停用后宿主正常。

## 暂不做

wrap-export、完整 v1 API、市场/管理器、跨平台、自动更新。
