# BetterMV 1.2.0 490 MB 对齐包：二进制 CORS fetch 修复（2026-12-21）

## 现象
- 临时用管理器 API 安装 `ncm-better-mv 1.2.0`（install-local-binary）并 reload：loaded 6，errorCount 0；BetterMV 设置里显示「对齐包 未安装」。
- 点击「下载（约 490 MB）」后很快显示「安装失败：下载不完整，请重试」；`models` 空。

## 根因（OO 专属 fetch fallback）
- 直连 GitHub release 资产的 `fetch` 以 TypeError: Failed to fetch 失败（CORS），bootstrap 的 fetch fallback 走 `window.channel.call("network.fetch", ...)`。
- OpenOrpheus `app.asar` 的 `.vite/build/handler-xYXpYhBT.js` 把响应写成 `Buffer.from(o.rawBody).toString()`（UTF-8 文本）：二进制会被 U+FFFD 替换。探针：Range 2048 B 的 zip 得到 `blobLen: 1928`（charCode 65533）；随后 `new Response(String(blob))` 的字节数与清单 `size` 不符，插件报「下载不完整」。
- 官方 ExtraNCM 页面直接 fetch 可用，不经这个 text 化 fallback；因此这是 OO fetch 兼容缺口，不是插件 bug。

## 修复（未发版，待 alpha.10）
- `plugin/main.mjs`：新增 `netFetch` bridge op，在 main 侧用 `fetch` 取回原始字节并以 `bodyBase64` 返回（另外附 status/headers/size）。
- `plugin/bootstrap-multi.js`：CORS fallback 对 GET 先 `network.fetch` HEAD 取 content-type；octet-stream/zip/image/audio/video/font 等二进制走 `netFetch` → base64 → Uint8Array → Response；若 channel GET 的 content-length 与文本编码后字节数不符，也回退 `netFetch`。文本/JSON 继续走原 channel 路径。
- 记录计数：`bridgeNetFetchHeadHits` / `bridgeNetFetchCalls` / `bridgeNetFetchLengthMismatch`。
- 修 netFetch 首次实现的日志事故：`bridge ok` 会完整打印 result 的 bodyBase64，使 alpha.log 达 649,957,579 B；新增 `summarizeBridgeResult`（bodyBase64→长度，JSON >2000 截断），之后日志 210,863 B。旧日志归档在 `runtime/oo-better-mv-inspect/alpha-log-netfetch-oom-650mb.log`。
- adapter `npm test` 25 pass；`npm run check` 通过。

## 实测
- 修后同一下载：`正在下载 0 / 464 MB` → `464 / 464 MB` → `installed.json` version 2；aligner 共 573,045,408 B / 1103 文件；6 个 model 文件 size + sha256 与 aligner.json 全部一致；`mms_fa.onnx.001-.004`、`beat_this.onnx.001`、`beat_mel.npy` 均在位。
- 重启后 loaded 6、errorCount 0；设置显示「对齐包 已安装」；「重新检测」后仍已安装。
- 继续实际使用 `window.__betterMv.open()`：正在解码音频 → 正在识别节拍 → 正在对齐歌词。首次自动 word job 写回 `NoSuchFile ... Load model from ...modelsmms_fa.onnx`。
- 该错误是插件侧：manifest 把 mms 模型拆为 `.001-.004`；align.py `model_path()` 负责首次合并，但 `run_words` 把 `job.model` 传给 `session()`，而 `session` 的 `path = model or model_path()` 因此绕过合并（beat 路径则显式 `model_path()`）。官方也是同一插件源码/同一 align.py，按约定不给插件 bug 加兼容层。
- 诊断：手动 `align.model_path()` 合并 mms 后，`python.exe words-3/align.py ...job.json` exit 0 / 6189 ms，生成 1505 B words cache；UI 消费后「正在对齐歌词」消失，进入「正在准备画面… 90%」（未继续等最终成片）。
- 原始数据：主仓 `runtime/oo-compat/bettermv-aligner-round.json`。
