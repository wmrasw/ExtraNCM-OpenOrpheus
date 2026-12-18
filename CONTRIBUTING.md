# 贡献指南（草案）

这是一个 pre-alpha 的 Open Orpheus 适配实验仓，不是 ExtraNCM 主线。请先在 issue 里讨论范围。

## 欢迎

- 版本守卫、安装/卸载/回退流程、`incompatibleWith` 作者声明提示；
- 无需修改宿主本体的兼容性修复；
- 文档、测试与复现记录。

## 不接受

- 把适配器合入 ExtraNCM 1.x 主线或改动主仓目录；
- 提交第三方 `.plugin` 包、用户数据、日志或密钥；
- 绕过宿主签名/DRM/会员限制、修改宿主本体。

## 开发

需要 Node.js 20+。无 npm 依赖；先跑：

```
npm run check
npm run check:links
```

PoC 背景与全量证据在主仓库归档：<https://github.com/wmrasw/ExtraNCM/tree/master/docs/archive/open-orpheus-bnm-compat-2026-12>。

## 许可与 DCO

- 代码按 Apache-2.0，文档按 CC BY 4.0；
- 每个 commit 需要 DCO 签署：`git commit -s`。
