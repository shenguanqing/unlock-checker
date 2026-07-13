# Unlock Checker

流媒体与 AI 服务区域可用性检测工具，同时支持 Node.js 命令行与 [Stash](https://stash.ws/) 面板。

------

## 面板预览

| 服务            | 检测内容                       | 示例输出                         |
| ----------------- | ------------------------------ | -------------------------------- |
| Apple             | Apple 落地区域                 | `🇺🇸US`                           |
| Netflix           | 完整解锁 / 仅自制剧 / 不可用   | `已完整解锁，🇭🇰HK`               |
| Disney+           | 已解锁 / 即将登陆 / 不可用     | `已解锁，🇭🇰HK`                   |
| Prime Video       | 已解锁 / 不可用                | `已解锁，🇯🇵JP`                   |
| YouTube Premium   | Premium 可用性与落地区域        | `已解锁，🇺🇸US`                   |
| TikTok            | 已解锁 / 不可用                | `已解锁，🇺🇸US`                   |
| Bilibili          | 港澳台 / 大陆限定内容可用性     | `港澳台 已解锁 · 大陆 已解锁`     |
| Spotify           | 已解锁 / 不可用                | `已解锁，🇺🇸US`                   |
| ChatGPT           | Web / iOS 独立可用性 + 落地区域 | `Web + iOS 已解锁，🇺🇸US`         |
| Gemini            | 已解锁 / 不可用                | `已解锁，🇺🇸USA`                  |
| Claude            | 已解锁 / 不可用                | `已解锁，🇺🇸US`                   |

------

## 使用方法

### Stash 面板

复制以下链接，在 Stash 覆写配置中新建远程覆写并粘贴：

```
https://raw.githubusercontent.com/shenguanqing/stash-panels/refs/heads/main/override/panel.stoverride
```

脚本提供器默认每 `86400` 秒（24 小时）更新一次。检测结果异常时，可在 Stash 中手动刷新对应面板。

`连接失败` 表示请求失败、响应无法读取或返回内容无法识别，不一定代表对应服务明确不可用。

### Node.js 命令行检测

需要 Node.js 18 或更高版本，无需安装第三方依赖。通过统一 CLI 运行单项检测：

```bash
node cli/check.js netflix
node cli/check.js chatgpt
```

一次检测全部服务：

```bash
node cli/check.js all
```

也可以继续直接运行 Stash 发布脚本：

```bash
node override/scripts/check-netflix.js
node override/scripts/check-disneyplus.js
```

执行 `npm link` 后，还可以使用全局命令：

```bash
unlock-check netflix
unlock-check all
```

Node 模式下单次请求默认 20 秒超时，可通过环境变量调整，例如：

```bash
CHECK_TIMEOUT_MS=30000 node override/scripts/check-netflix.js
```

------

## 项目结构

```text
├── src/
│   ├── checks/       # 唯一的检测逻辑源码
│   ├── runtimes/     # Node 等运行环境适配
│   └── services.js   # 服务 ID、名称与面板元数据
├── cli/              # Node.js 统一命令行入口
├── scripts/          # Stash 发布产物构建脚本
├── override/         # 自动生成的 Stash 面板与独立脚本
└── test/             # 结构和构建一致性测试
```

`src` 是唯一源码目录。`override` 中的文件用于兼容现有 Stash 远程地址，由构建命令自动生成，不应直接修改。

修改检测逻辑或服务注册表后运行：

```bash
npm run build
npm test
```

仓库未来改名时，只需修改 `package.json` 中的 `config.rawBaseUrl` 并重新构建，即可更新全部脚本提供器 URL。

------

## 脚本说明

| 文件                  | 检测方式 | 主要状态 |
| --------------------- | -------- | -------- |
| `check-apple.js`      | Apple GCC 地区接口，识别出口 IP 的 Apple 落地区域 | 地区 / 检测失败 |
| `check-netflix.js`    | Fast.com CDN 地区快速路径 + Netflix 标题页回退检测 | 完整解锁 / 仅自制剧 / 不可用 / 连接失败 |
| `check-disneyplus.js` | BAMTech device → token → GraphQL 三步认证 + 落地页兜底 | 已解锁 / 即将登陆 / 不可用 / 连接失败 |
| `check-primevideo.js` | Prime Video 页面 `isServiceRestricted` / `currentTerritory` 字段解析 | 已解锁 / 不可用 / 连接失败 |
| `check-youtube.js`    | YouTube Premium 页面特征与地区字段解析 | 已解锁 / 不可用 / 连接失败 |
| `check-tiktok.js`     | TikTok trace 主检测 + 主页回退检测 | 已解锁 / 不可用 / 连接失败 |
| `check-bilibili.js`   | Bilibili PGC playurl API，并行检测港澳台与大陆限定内容 | 分区已解锁 / 不可用 / 连接失败 |
| `check-spotify.js`    | Spotify `country-selector` API 跳转及响应内容解析 | 已解锁 / 不可用 / 连接失败 |
| `check-chatgpt.js`    | OpenAI trace 地区检测 + Web / iOS 独立状态检测 | 已解锁 / 地区不支持 / ISP 不支持 / 已封锁 / 连接失败 |
| `check-gemini.js`     | Gemini 页面特征匹配 + 完整 ISO-3166 地区转换 | 已解锁 / 不可用 / 连接失败 |
| `check-claude.js`     | Claude trace 地区提取 + 封锁列表匹配 | 已解锁 / 不可用 / 连接失败 |

------

## 参考来源

除 `check-apple.js` 外，现有检测脚本均参考 [clash-verge-rev](https://github.com/clash-verge-rev/clash-verge-rev) `dev` 分支 [`media_unlock_checker`](https://github.com/clash-verge-rev/clash-verge-rev/tree/7ca20fc4ede99aa4cc4fb0ff8519b0a2df2d9454/src-tauri/src/cmd/media_unlock_checker) 中对应的 Rust 检测逻辑改写。

------

## 免责声明

- 本项目为 **Vibe Coding** 产物，由 AI 辅助生成，代码质量与维护频率均不作任何保证。
- 本项目仅供学习与研究网络连通性检测技术，**严禁用于任何商业用途**。
- 脚本通过访问各平台公开端点进行检测，不涉及账号登录、内容下载或任何形式的破解行为。
- 使用本项目所产生的一切后果由使用者自行承担，作者不承担任何连带责任。
- 若各平台调整接口导致脚本失效，作者不保证及时更新与维护。
- 请在**合法合规**的前提下使用，并遵守所在地区的相关法律法规及各平台服务条款。
