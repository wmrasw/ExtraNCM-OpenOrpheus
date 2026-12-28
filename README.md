<div align="center">

# ExtraNCM-OpenOrpheus

**Open Orpheus 上的 ExtraNCM 兼容层（v1 + v2）— 0.2.0**

独立兼容层仓 · [0.2.0 release](https://github.com/wmrasw/ExtraNCM-OpenOrpheus/releases/tag/v0.2.0) · 不进入 ExtraNCM 1.x 主线

[主仓库](https://github.com/wmrasw/ExtraNCM) · [PoC 归档](https://github.com/wmrasw/ExtraNCM/tree/master/docs/archive/open-orpheus-bnm-compat-2026-12) · [文档索引](docs/README.md)

</div>

> [!IMPORTANT]
> 这是主仓库 ExtraNCM 的独立兼容层仓，不是网易云音乐官方客户端版 ExtraNCM 的发行物。**0.2.0 是首个非预发布版本**：支持范围限定 Open Orpheus 0.22.3/0.22.4、Windows x64、payload 3.1.44.205670；不承诺 1.x 全量 BetterNCM 兼容。安装、更新与插件市场走 ExtraNCM 主管理器的 Open Orpheus 模式（本仓不单独发 installer）。

## 这是什么

把 ExtraNCM 的 BetterNCM v1/v2 兼容思路带到 **Open Orpheus** 这个 Electron 新宿主的独立适配层。主仓库保留研究记录与 PoC 归档；本仓库承接兼容层的版本化发布，但不把适配器并回 ExtraNCM 1.x 主线。

## 当前状态

| 项 | 状态 |
| --- | --- |
| 阶段 | **0.2.0**（2026-12-28，首个非预发布；v2 兼容基线 ExtraNCM 1.1.34） |
| v2 兼容 | v2 loader / ctx.theme / ctx.menu / config.schema / config.page / ctx.assets.url / events+ncm / 权限 host / secrets / pages+layers / overlay / process（限定支持） |
| 目标宿主 | Open Orpheus 0.22.3 / 0.22.4 / Electron 45.7.0 / Windows x64 |
| 目标页面 payload | 3.1.44.205670 |
| 可安装产物 | `dist/extrancm-openorheus-0.2.0.zip`（`npm run pack:alpha`；有 sha256 + manifest）；dev 脚本仍保留 |
| 安装/更新 | ExtraNCM 主管理器 → 设置 → 管理模式「Open Orpheus」→ 「兼容层」页：本地 zip 或 GitHub release 检查更新；OO 插件市场/插件页复用主管理器。本仓不单独发 installer |
| 支持承诺 | 0.2.0 限定支持：OO 0.22.3/0.22.4 + Windows x64 + payload 3.1.44.205670；范围与已知边界见 [docs/scope.md](docs/scope.md)，不是 1.x 全量承诺 |

## 环境探测（v1）

v1 插件可读取只读快照 `betterncm.env`：

```js
{
  framework: 'extrancm',
  frameworkVersion: '0.2.0', // 本仓适配层版本
  host: 'open-orpheus',
  hostVersion: '0.22.4',
  adapterVersion: '0.2.0'
}
```

对象 `Object.freeze`；官方 ExtraNCM 的 `betterncm.env` 为同样形状，但 `host: 'ncm'`、`hostVersion` 为客户端版本。用于宿主差异分支，不替代能力 feature-detect。

已从 PoC 验证的能力（不是本仓重新验证）：外部 main-realm 注入与 `betterncm` 基线、ncm 播放/seek、fs/fetch 桥、多插件加载/生命周期、配置宿主、cleanup、依赖排序、8 插件加载；hijack：startup pre-script + webpackJsonp accessor，manifest 版本门/URL 前缀/四种动作/builtin 展开；RNP now-playing + 55 行歌词。详见 [PoC 归档](https://github.com/wmrasw/ExtraNCM/tree/master/docs/archive/open-orpheus-bnm-compat-2026-12) 与主仓 [landscape.md](https://github.com/wmrasw/ExtraNCM/blob/master/docs/framework/landscape.md) §8。

## 版本记录

- [x] 2026-12-28 **0.2.0 首个非预发布**：v2 `engines.extrancm` 基线 1.1.25 → 1.1.34（含 ctx.menu / overlay / 1.1.32–1.1.34 收口）；见 [release notes](docs/release-notes-0.2.0.md)。
- [x] 2026-12-27 Open Orpheus v2 兼容预览（alpha 0.2.0-alpha.1）：同一个 OO 插件内 v2 loader + ctx.theme/config.schema/events+ncm/权限 host/secrets/pages+layers；详见 [release notes](docs/release-notes-0.2.0-alpha.1.md) 与 [v2-compat-scope.md](docs/v2-compat-scope.md)。

- [x] 2026-12-27 配置页「打开管理器」在便携/非默认路径下也能自动拉起：从 manager-link 的 managerRoot 等字段上溯查找 ExtraNCM.exe。
- [x] 2026-12-27 空 v1 插件目录也能注入：`readBootstrap` 不再因 no valid .plugin throw，空列表走空 bootstrap，写出 pluginCount:0 的 alpha-results；实机空目录→恢复5插件验证。
- [x] 2026-12-27 管理器热键 fallback（alpha.18）：只启动 Open Orpheus 时 adapter 用 Electron `globalShortcut` 接管 `app.managerHotkey`，按下可唤醒 ExtraNCM 管理器；host 可达后回写配置交还热键，host 消失后自动重新接管。
- [x] 2026-12-26 环境探测（alpha.17）：Open Orpheus v1 插件可读 `betterncm.env`（framework=extrancm / host=open-orpheus / hostVersion=0.22.4 / adapterVersion）；与主仓 `ctx.env` 同形状。
- [x] 2026-12-25 Open Orpheus 0.22.4 兼容（alpha.16）：版本守卫允许 0.22.3 / 0.22.4；0.22.4 实机 guardOk / loaded5 / injected / hijack 通过；
- [x] dev 安装/清理脚本、用户插件目录、版本守卫；
- [x] 六插件 loaded 6；RNP now-playing 55 行歌词（1057×654）；
- [x] 停用干净 reload；启用前 reload + bridge 等待；
- [x] v1 兼容 API 补齐：`fs.readFile` / `fs.writeFile` / `fs.unzip` / `app.exec`（BetterMV 场景预览恢复）；
- [x] alpha zip：`npm run pack:alpha` → `dist/extrancm-openorheus-0.2.0.zip` + `.sha256` + manifest；
- [x] 原生配置页 MVP（`configuration` + `plugin-manager` realm，只读）；见 [config-page-evidence.md](docs/config-page-evidence.md)；
- [x] token 保护的 loopback control channel：`/v1/health`、重载主页面、启用/停用 v1 插件；见 [control-channel-evidence.md](docs/control-channel-evidence.md)；
- [x] open-config 控制动作：在 Open Orpheus 内打开已有兼容层配置宿主（onConfig）；
- [x] `restart` 控制动作：管理器可重启 Open Orpheus 并等待重新注入；
- [x] 2026-12-20 RNP now-playing 显示修复（alpha.9）：coverCors 覆盖 `.n-single .cdimg img` 修复取色（歌词颜色/进度条）；reload 后重新 arm hijack，见 [docs/rnp-display-evidence.md](docs/rnp-display-evidence.md)；
- [x] 2026-12-20 comment-filter hijack 兼容（alpha.9）：hijack module wrapper 保留原 factory 的 `Function.prototype.toString` 源码，恢复 `/api/blacklist/get` 识别；见 [docs/comment-filter-hijack-evidence.md](docs/comment-filter-hijack-evidence.md)；
- [x] 2026-12-21 disabled hijack 过滤（alpha.10）：禁用 hijack 插件后 reload 不再套用规则；
- [x] 2026-12-21 二进制 CORS fetch（alpha.10）：新增 netFetch bridge，修复 BetterMV 490 MB 对齐包下载；
- [x] 2026-12-21 app.readConfig/writeConfig（alpha.10）：官方 host config.json 语义，AdvancedPlayBar 集成验证；
- [x] 2026-12-21 多页面 injects（alpha.11）：subApp / 其它 `/pub/*.html` page 按 manifest 匹配脚本注入，`plugin.target`、pageEpoch reload 重注入；
- [x] 2026-12-22 boot mask 外观设置（alpha.15）：`app.bootMask` 子页（预览 / 配色 / 本地背景图与动图 / 字体 / 加载动画 / 居中或右下角 / 缩放 50–200% / 背景模糊压暗）；showSpinner 只隐藏动画、n/N 文案不变；模糊压暗需背景图。
- [x] 2026-12-22 main boot mask（alpha.14）：OO main 首帧前深色加载遮罩 + `正在加载插件 n/N…`；startup pre-document 注入，成功/失败/20s 兜底释放。
- [x] 2026-12-22 pet-desktop extra hijack exclusion（alpha.13）：`scanExtraPages()` 跳过 `route=pet-desktop`，避免 hijack reload 打断 `modalReady` 握手导致「宠物渲染失败」（官方 1.1.8 同复现）。
- [x] 2026-12-21 extra page startup hijack（alpha.12）：subApp / 其它 `/pub/*.html` page 按官方 attachExtraTarget → installHijack 装 startup hijack，pageEpoch 变更同步重装；
- [ ] 可选 `incompatibleWith` 提示；

详见 [docs/STATUS.md](docs/STATUS.md)、[docs/roadmap.md](docs/roadmap.md)、[docs/scope.md](docs/scope.md)。

## 已知边界

- Hijack 依赖 startup reload + `webpackJsonp.push` accessor + 当前 payload，版本变化可能失效；
- 本仓不单独构建 installer / 市场 / 自动更新器；这些由主 ExtraNCM 管理器提供：安装器可选 Open Orpheus 宿主，设置 → 管理模式「Open Orpheus」→「兼容层」页支持本地 zip 与 GitHub release 检查更新，插件/市场页复用。Open Orpheus 只在启动时扫描插件，装/更新后需完整重启；无 dry-run/回滚；完整 v1 hijacks 规则未实现；
- `wrap-export` 未做；RNP core 规则无匹配；`onProcessLyrics` 未触发；1057px 宽下 RNP 版面裁切；
- 已知旧错：TinyNCM `skin.ls.css` 404；MaterialYou / RNP 跨域 `getImageData` 已通过封面 CORS 适配修复（2026-12-19；2026-12-20 扩到 RNP `.n-single .cdimg img`，修复歌词颜色与进度条）；
- 启用时先 reload 已加载主页面、再等 preload bridge 就绪后注入；停用时清 listener/timer 并 reload 主页面（已实测）；封面 CORS 适配已处理 MaterialYou + RNP getImageData；已注入后的 reload 会重新走 hijack 启动 reload（2026-12-20）；
- Control channel 本身提供 health / reload / pluginToggle / open-config（打开兼容层配置宿主）/ restart（重启 Open Orpheus）；配置编辑保存、本地 `.plugin` 检查/安装/卸载与 OO 市场由主 ExtraNCM 管理器的 Open Orpheus 模式 API 处理，不经过 control channel；control 不可达时回退只读快照。
- 无官方关系：与 NetEase、Open Orpheus、BetterNCM/chromatic 均无隶属或背书。

## 仓库结构

```
plugin/    兼容层运行时源码（0.2.0 zip 的唯一内容来源）
docs/      状态、范围、架构、路线
scripts/   check / check:links / install-dev / pack:alpha
.github/   CI
```

用户插件从 `<Open Orpheus data>/extrancm-openorheus/plugins/*.plugin` 读取（默认 `%APPDATA%\open-orpheus\extrancm-openorheus\plugins`，见 [docs/install.md](docs/install.md)）；仓库不包含第三方插件包。PoC 全量源码与证据在主仓库 archive。

## 与主仓库的关系

- [ExtraNCM](https://github.com/wmrasw/ExtraNCM)：Windows 官方客户端主线，保持 1.x；
- 本仓库：Open Orpheus 适配实验，独立 issue / CI / 版本节奏；
- 主仓库文档有 PoC 归档，是资料来源，不是本仓的依赖。

## 许可证

代码 Apache-2.0（见 [LICENSE](LICENSE)）；文档 CC BY 4.0（见 [LICENSE-DOCS](LICENSE-DOCS)）。提交需 DCO 签署（`git commit -s`）。
