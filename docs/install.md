# 安装与卸载（0.3.0）

> **状态（2027-01-01）**：0.3.0 已发布；需主仓 ExtraNCM **1.1.45+**（2026-12-31 已发布，含 `audio.stream` 权限与同版本音频契约），建议管理器 **1.2.2+**（兼容性预检已识别 0.3.0）。0.3.0 变更见 [release-notes-0.3.0.md](release-notes-0.3.0.md)；v2 音频语义仍见 [release-notes-0.2.5.md](release-notes-0.2.5.md)。
>
> 通过 **ExtraNCM 主管理器** 的 Open Orpheus 模式安装/更新/卸载本兼容层：设置 → 管理模式「Open Orpheus」→「兼容层」页。
> 主管理器提供「检查更新」（只查询最新 release，不安装）、「安装最新版本 v0.3.0」/「更新到 v0.3.0」与「从本地 ZIP 安装…」。
> 本仓只发布兼容层 zip，不单独构建 installer；OO 插件市场/插件管理页也复用主管理器。
> 启用/停用由 **Manage Open Orpheus → Plugin Manager** 完成（或主管理器兼容层页的启停控件）。
> **Open Orpheus 只在启动时扫描插件目录**：安装或覆盖后必须完整退出并重新启动。

## 要求

- Windows x64，已安装 **Open Orpheus 0.22.3 或 0.22.4**；
- 页面 payload 为 **3.1.44.205670**（版本守卫会拒绝其他版本）；
- 主管理器需为支持 `audio.stream` 的版本（主仓 ExtraNCM **1.1.45+**）；建议 **1.2.2+**（兼容性预检识别 0.3.0 基线 1.1.45）；1.1.44 管理器不认识 `audio.stream`，会拒绝声明该权限的 v2 插件（仅音频插件受此限制）；
- zip 安装不需要 Node.js；从源码构建/开发脚本需要 Node.js 20+；
- 安装/更新前先关闭 Open Orpheus。

## 主管理器安装 / 更新（推荐）

1. 启动 ExtraNCM 主管理器 → **设置 → 管理模式 → Open Orpheus**；
2. 打开 **兼容层** 页，先点「检查更新」获取最新 release 信息（只检查，不安装）；
3. 未安装时点「安装最新版本 v0.3.0」；已装旧版时点「更新到 v0.3.0」；也可点「从本地 ZIP 安装…」选择 `dist/extrancm-openorheus-0.3.0.zip`；请确保主管理器为 1.1.45+（建议 1.2.2+）；
4. 在确认弹窗中确认后，按提示完整退出并重启 Open Orpheus，确认兼容层已启用；
5. 启用状态的插件列表、启停、配置与 OO 插件市场在复用页面中管理。

## 手动 zip 安装（备选；绕过主管理器校验）

> 仅当主管理器不可用时使用。手工解压不会经过主管理器的 zip 检查、版本兼容检查与安装确认，也不会写入管理器记录；请自行确认来源并核对 SHA-256。

在仓库根目录生成发布包（发布后则直接下载同名 zip）：

```powershell
npm run pack
```

产物在 `dist/`：

- `extrancm-openorheus-0.3.0.zip`
- `extrancm-openorheus-0.3.0.zip.sha256`
- `extrancm-openorheus-0.3.0.manifest.json`

可以先校验 SHA-256：

```powershell
Get-FileHash .\dist\extrancm-openorheus-0.3.0.zip -Algorithm SHA256
Get-Content .\dist\extrancm-openorheus-0.3.0.zip.sha256
```

安装步骤（确保 Open Orpheus 已完全退出）：

```powershell
Expand-Archive -LiteralPath '.\dist\extrancm-openorheus-0.3.0.zip' -DestinationPath "$env:APPDATA\open-orpheus\plugins" -Force
```

zip 的顶层目录就是安装目录 `com.wmrasw.extrancm-openorheus/`，解压后为：

```text
%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorheus\
```

它和 `install-dev` 的安装路径相同；以前装过 dev 版本时，`-Force` 直接覆盖即可。
然后：

1. 启动 Open Orpheus → 打开 **Manage Open Orpheus → Plugin Manager**；
2. 启用 **ExtraNCM OpenOrpheus**，等约 5–10 秒；
3. 如果启用失败，先看 Plugin Manager 显示的错误，以及插件目录下的 `alpha.log` / `alpha-guard.json`。

启用时如果主页面已经加载过，adapter 会先自动重载主页面，再等 preload 的 `__bnmCompatBridge` 就绪后注入；这是正常的。
如果仍出现“启用后加载不全”（例如少 MaterialYouTheme），先确认 `alpha.log` 最新一段是否已完成 reload；仍不正常的兜底是管理器的「重载客户端页面」。

## 用户插件目录

`install-dev` 和 0.3.0 zip 共用 **adapter 自己的用户插件目录**（不随插件包复制）：

```text
%APPDATA%\open-orpheus\extrancm-openorheus\plugins\
```

把用户自备的 BetterNCM v1 `.plugin` 文件放在这里；只扫描该层 `*.plugin`，不递归，仓库不打包第三方插件。启动时读取并解包到相邻目录：

```text
%APPDATA%\open-orpheus\extrancm-openorheus\unpacked\
```

目录为空或没有合法插件时，插件保持运行但不注入，`alpha.log` 每约 10 秒提示一次；之后补上 `.plugin` 会在下一次 tick 加载。
设置 `OPEN_ORPHEUS_CUSTOM_DATA_DIR` 时，上述目录以该目录为根。

## 版本守卫

`plugin/version-guard.mjs` 在 `activate()` 最开始检查：

| 字段 | 允许值 |
| --- | --- |
| hostVersion | `0.22.3` 或 `0.22.4` |
| electronVersion | `45.7.0` |
| clientVersion | `3.1.44.205670` |

任何一项不匹配（或读不到客户端版本）时，会写 `alpha-guard.json` / `alpha.log` 并 **throw**：Plugin Manager 显示 activation failure，不会注入 bootstrap，也不会注册 bridge。只有完全匹配才继续。

## Dev 安装（仓库内迭代）

在仓库根目录执行 `node scripts/install-dev.mjs`（`--force` 覆盖旧副本）。它只是把 `plugin/` 复制到上面的安装目录，不改 Open Orpheus 的 settings 数据库。

接着：**完整退出并重启 Open Orpheus** → Plugin Manager 启用 **ExtraNCM OpenOrpheus**。只重载页面/只重开窗口不够，Plugin Manager 必须经一次完整重启才会显示新插件。

## 卸载

1. 先在 Plugin Manager 里禁用插件并关闭 Open Orpheus；
2. 执行 `node scripts/uninstall-dev.mjs`（它会删除 `%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorheus`；0.3.0 zip 安装同一路径，因此也适用），或手动删除该目录；
3. 脚本不改 Open Orpheus settings 数据库；用户插件目录 `...\extrancm-openorheus\plugins` 也会保留。
