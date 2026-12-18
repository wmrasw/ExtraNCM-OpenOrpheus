# 安装与卸载（M0 dev install）

> 当前没有 release / 安装器。下面是最小 dev 安装流程：**只复制插件目录**，不改 Open Orpheus 的 settings 数据库。
> 启用/停用由 **Manage Open Orpheus → Plugin Manager** 完成（Open Orpheus 自身没有插件 installer）。

## 要求

- Windows x64，已安装 **Open Orpheus 0.22.3**；
- 页面 payload 为 **3.1.44.205670**（版本守卫会拒绝其他版本）；
- Node.js 20+（只用于执行仓库里的安装脚本）；
- 安装前先关闭 Open Orpheus。

## 安装

在仓库根目录执行：

```text
node scripts/install-dev.mjs
```

脚本会把 `plugin/` 复制到：

```text
%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorpheus
```

然后用已有的 `--force` 可覆盖旧副本：

```text
node scripts/install-dev.mjs --force
```

接着：

1. 启动 Open Orpheus（插件发现只在启动时运行，重启后才会看到新目录）；
2. 打开 **Manage Open Orpheus → Plugin Manager**，启用 **ExtraNCM OpenOrpheus**；
3. 如果启用失败，先看插件管理器显示的错误，以及插件目录下的 `alpha.log` / `alpha-guard.json`。

环境覆盖：可用 `OPEN_ORPHEUS_CUSTOM_DATA_DIR` 指向自定义的 Open Orpheus 数据目录（不再使用 `%APPDATA%\open-orpheus`）。

## 版本守卫

`plugin/version-guard.mjs` 在 `activate()` 最开始检查：

| 字段 | 允许值 |
| --- | --- |
| hostVersion | `0.22.3` |
| electronVersion | `45.7.0` |
| clientVersion | `3.1.44.205670` |

任何一项不匹配（或读不到客户端版本）时，会写 `alpha-guard.json` / `alpha.log` 并 **throw**：plugin manager 显示 activation failure，不会注入 bootstrap，也不会注册 bridge。只有完全匹配才继续。

## 卸载

1. 先在 Plugin Manager 里禁用插件并关闭 Open Orpheus；
2. 在仓库根目录执行：

```text
node scripts/uninstall-dev.mjs
```

脚本只删除 `%APPDATA%\open-orpheus\plugins\com.wmrasw.extrancm-openorheus`，**不会改** Open Orpheus 的 settings 数据库。若之前仍在插件管理器里启用，请先在 UI 里禁用。
