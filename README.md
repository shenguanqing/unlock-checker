# Unlock Checker

流媒体与 AI 服务区域可用性检测工具，支持 Node.js 命令行和 [Stash](https://stash.ws/) 面板。

## 支持的服务

| 服务 | 检测内容 | 示例输出 |
| --- | --- | --- |
| Apple | Apple 落地区域 | `🇺🇸US` |
| Netflix | 完整解锁 / 仅自制剧 / 不可用 | `已完整解锁，🇭🇰HK` |
| Disney+ | 已解锁 / 即将登陆 / 不可用 | `已解锁，🇭🇰HK` |
| Prime Video | 已解锁 / 不可用 | `已解锁，🇯🇵JP` |
| YouTube Premium | Premium 可用性与落地区域 | `已解锁，🇺🇸US` |
| TikTok | 已解锁 / 不可用 | `已解锁，🇺🇸US` |
| Bilibili | 港澳台 / 大陆限定内容可用性 | `港澳台 已解锁 · 大陆 已解锁` |
| Spotify | 已解锁 / 不可用 | `已解锁，🇺🇸US` |
| ChatGPT | Web / iOS 独立可用性与落地区域 | `Web + iOS 已解锁，🇺🇸US` |
| Gemini | 已解锁 / 不可用 | `已解锁，🇺🇸USA` |
| Claude | 已解锁 / 不可用 | `已解锁，🇺🇸US` |
| Muse AI | 已解锁 / 需人机验证 / 不可用 | `已解锁，🇺🇸US` |

## 使用

### Node.js 命令行

需要 Node.js 18 或更高版本，无需安装第三方依赖。

检测单项服务：

```bash
node cli/check.js netflix
node cli/check.js chatgpt
```

检测全部服务：

```bash
node cli/check.js all
```

执行 `npm link` 后，也可以使用全局命令 `ucheck` 或 `unlock-check`：

```bash
ucheck netflix
ucheck all
```

Node.js 模式下单次请求默认 20 秒超时，可以通过环境变量调整：

```bash
CHECK_TIMEOUT_MS=30000 node cli/check.js netflix
```

### Stash 面板

在 Stash 覆写配置中新建远程覆写，并粘贴以下地址：

```text
https://raw.githubusercontent.com/shenguanqing/unlock-checker/refs/heads/main/override/panel.stoverride
```

脚本提供器默认每 `86400` 秒（24 小时）更新一次。检测结果异常时，可以在 Stash 中手动刷新对应面板。

`连接失败` 表示请求失败、响应无法读取或返回内容无法识别，不一定代表对应服务明确不可用。

## 项目结构

```text
.
├── cli/              # Node.js 命令行入口
├── override/         # 自动生成的 Stash 面板配置
├── scripts/          # Stash 面板构建脚本
├── src/
│   ├── checks/       # 检测逻辑源码
│   ├── runtimes/     # 运行环境适配
│   └── services.js   # 服务与面板元数据
└── test/             # 结构和构建一致性测试
```

`src/checks` 是唯一的检测逻辑源码，Stash 面板直接加载其中的脚本。`override/panel.stoverride` 是自动生成的面板配置，不应直接修改。

## 开发

修改检测逻辑或服务配置后，重新生成面板并运行测试：

```bash
npm run build
npm run preview
npm test
```

执行 `npm run preview` 会在根目录生成 `preview.html`，可在浏览器中直接预览 Stash 3 列卡片效果并实时调试背景色。

如果仓库地址发生变化，修改 `package.json` 中的 `config.rawBaseUrl`，再重新构建面板即可更新全部脚本提供器 URL。

## 检测说明

| 文件 | 检测方式 | 主要状态 |
| --- | --- | --- |
| `apple.js` | Apple GCC 地区接口，识别出口 IP 的 Apple 落地区域 | 地区 / 检测失败 |
| `netflix.js` | Fast.com CDN 地区快速路径 + Netflix 标题页回退检测 | 完整解锁 / 仅自制剧 / 不可用 / 连接失败 |
| `disneyplus.js` | BAMTech device → token → GraphQL 三步认证 + 落地页兜底 | 已解锁 / 即将登陆 / 不可用 / 连接失败 |
| `primevideo.js` | Prime Video 页面 `isServiceRestricted` / `currentTerritory` 字段解析 | 已解锁 / 不可用 / 连接失败 |
| `youtube.js` | YouTube Premium 页面特征与地区字段解析 | 已解锁 / 不可用 / 连接失败 |
| `tiktok.js` | TikTok trace 主检测 + 主页回退检测 | 已解锁 / 不可用 / 连接失败 |
| `bilibili.js` | Bilibili PGC playurl API，并行检测港澳台与大陆限定内容 | 分区已解锁 / 不可用 / 连接失败 |
| `spotify.js` | Spotify `country-selector` API 跳转及响应内容解析 | 已解锁 / 不可用 / 连接失败 |
| `chatgpt.js` | OpenAI trace 地区检测 + Web / iOS 独立状态检测 | 已解锁 / 地区不支持 / ISP 不支持 / 已封锁 / 连接失败 |
| `gemini.js` | Gemini 页面特征匹配 + 完整 ISO-3166 地区转换 | 已解锁 / 不可用 / 连接失败 |
| `claude.js` | Claude trace 地区提取 + 封锁列表匹配 | 已解锁 / 不可用 / 连接失败 |
| `muse.js` | `muse.ai` 反爬网关与状态码检测 + Cloudflare trace 地区提取 | 已解锁 / 需人机验证 / 不可用 / 连接失败 |

## 参考来源

除 `apple.js` 外，现有检测脚本均根据 [clash-verge-rev](https://github.com/clash-verge-rev/clash-verge-rev) `dev` 分支中的 [`clash-verge-media-unlock`](https://github.com/clash-verge-rev/clash-verge-rev/tree/dev/crates/clash-verge-media-unlock/src) Rust 检测逻辑改写。原项目采用 GPL-3.0 许可证。

## 许可证

本项目采用 [GNU General Public License v3.0](LICENSE) 许可证发布。

## 免责声明

- 本项目为非官方工具，与所检测的任何平台均无隶属、合作或背书关系；相关名称和商标归各自权利人所有。
- 检测结果仅反映执行时的网络连通性和区域识别情况，不代表账号、订阅、内容或服务功能一定可用，也不构成平台的官方判断。
- 检测过程会向相关第三方服务发送网络请求，可能暴露出口 IP、请求头及其他常规连接信息，请使用者自行评估相关隐私和网络风险。
- 本项目不要求账号登录，不获取用户凭据，也不下载受保护内容；部分检测依赖无需登录即可访问的网络端点或页面，这些端点可能随时变更、限制访问或停止服务。
- 本项目按“现状”提供，不对准确性、完整性、可用性、适销性或特定用途适用性作任何明示或默示保证。
- 在适用法律允许的最大范围内，作者不对因使用或无法使用本项目而产生的任何直接、间接、附带或后果性损失承担责任。
- 使用者应自行确保其使用行为符合所在地法律法规、网络服务提供商规则以及相关平台的服务条款。
