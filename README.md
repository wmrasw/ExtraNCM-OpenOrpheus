<div align="center">

# ExtraNCM-OpenOrpheus

**Open Orpheus 上的 BetterNCM v1 兼容层 — pre-alpha 实验仓库**

独立实验仓 · 尚无可安装 release · 不进入 ExtraNCM 1.x 主线

[主仓库](https://github.com/wmrasw/ExtraNCM) · [PoC 归档](https://github.com/wmrasw/ExtraNCM/tree/master/docs/archive/open-orpheus-bnm-compat-2026-12) · [文档索引](docs/README.md)

</div>

> [!IMPORTANT]
> 这是主仓库 ExtraNCM 的独立实验仓库，不是网易云音乐官方客户端版 ExtraNCM 的发行物；当前没有可安装 release，也没有兼容性承诺。不要把它当日常使用产品。

## 这是什么

把 ExtraNCM 的 BetterNCM v1 兼容思路带到 **Open Orpheus** 这个 Electron 新宿主的独立适配器实验。主仓库保留研究记录与 PoC 归档；本仓库从零开始承接产品化工作，但不把适配器并回 ExtraNCM 1.x 主线。

## 当前状态

| 项 | 状态 |
| --- | --- |
| 阶段 | M1 受支持子集验收（2026-12-18） |
| 目标宿主 | Open Orpheus 0.22.3 / Electron 45.7.0 / Windows x64 |
| 目标页面 payload | 3.1.44.205670 |
| 可安装产物 | 无 release；有 dev 安装脚本 `node scripts/install-dev.mjs`（只复制插件，不改 DB） |
| 支持承诺 | 无；API、文件位置、行为都可能变 |

已从 PoC 验证的能力（不是本仓重新验证）：外部 main-realm 注入与 `betterncm` 基线、ncm 播放/seek、fs/fetch 桥、多插件加载/生命周期、配置宿主、cleanup、依赖排序、8 插件加载；hijack：startup pre-script + webpackJsonp accessor，manifest 版本门/URL 前缀/四种动作/builtin 展开；RNP now-playing + 55 行歌词。详见 [PoC 归档](https://github.com/wmrasw/ExtraNCM/tree/master/docs/archive/open-orpheus-bnm-compat-2026-12) 与主仓 [landscape.md](https://github.com/wmrasw/ExtraNCM/blob/master/docs/framework/landscape.md) §8。

## Alpha 首先做什么

- [x] 独立的 dev 安装/清理脚本：复制到 Open Orpheus 插件目录，不改 DB；启用仍在 Plugin Manager；见 [docs/install.md](docs/install.md)；
- [x] 版本守卫：只放行 `Open Orpheus 0.22.3` / Electron `45.7.0` / payload `3.1.44.205670`；不匹配时 `activate()` 抛错，不注入；
- [ ] 冲突声明（按主仓模型）：只展示插件作者在 manifest 声明的 `incompatibleWith` / 旧 `incompatible` 警告；不阻止安装、不自动禁用，不为 RNP × AppleNowPlaying 这种未声明的实测冲突写核心特判；
- [ ] 限制支持插件子集，不承诺全量 BetterNCM；
- [x] 可回退：Plugin Manager 停用（自动刷新页面撤销注入）→ 卸载 → 重启；
- [ ] 一页 alpha 范围/验收后再谈 release。

详见 [docs/roadmap.md](docs/roadmap.md)、[docs/scope.md](docs/scope.md)。

## 已知边界

- Hijack 依赖 startup reload + `webpackJsonp.push` accessor + 当前 payload，版本变化可能失效；
- 没有安装器、manifest 市场、更新机制、dry-run/回滚、完整 v1 hijacks 规则；Open Orpheus 只在启动时扫描插件，装/更新后需完整重启；
- `wrap-export` 未做；RNP core 规则无匹配；`onProcessLyrics` 未触发；1057px 宽下 RNP 版面裁切；
- 已知旧错未修：TinyNCM `skin.ls.css` 404、MaterialYou 跨域 `getImageData`；
- 运行时启用时 preload bridge 可能晚于 main 注入（已加等待 bridge 修复）；启用首轮仍有 MaterialYou getImageData sourceError（手动 reload 可恢复），已加“已加载页面先 reload 再注入”待重测；
- 无官方关系：与 NetEase、Open Orpheus、BetterNCM/chromatic 均无隶属或背书。

## 仓库结构

```
plugin/    从主仓库 PoC 归档复制的基线源码（未清理，不是可交付 alpha）
docs/      状态、范围、架构、路线
scripts/   npm run check / check:links
.github/   CI
```

用户插件从 `<Open Orpheus data>/extrancm-openorheus/plugins/*.plugin` 读取（默认 `%APPDATA%\open-orpheus\extrancm-openorheus\plugins`，见 [docs/install.md](docs/install.md)）；仓库不包含第三方插件包。PoC 全量源码与证据在主仓库 archive。

## 与主仓库的关系

- [ExtraNCM](https://github.com/wmrasw/ExtraNCM)：Windows 官方客户端主线，保持 1.x；
- 本仓库：Open Orpheus 适配实验，独立 issue / CI / 版本节奏；
- 主仓库文档有 PoC 归档，是资料来源，不是本仓的依赖。

## 许可证

代码 Apache-2.0（见 [LICENSE](LICENSE)）；文档 CC BY 4.0（见 [LICENSE-DOCS](LICENSE-DOCS)）。提交需 DCO 签署（`git commit -s`）。
