# stash-panels

适用于 [Stash](https://stash.ws/) 的流媒体与 AI 服务连通性检测面板脚本集合。

------

## 面板预览

| 服务        | 检测内容                       | 示例输出                 |
| ----------- | ------------------------------ | ------------------------ |
| Apple       | 落地区域                       | `🇺🇸US`                   |
| Netflix     | 已完整解锁 / 仅自制剧 / 不可用 | `已完整解锁，🇭🇰HK`       |
| Disney+     | 已解锁 / 即将登陆 / 不可用     | `已解锁，🇭🇰HK`           |
| Prime Video | 已解锁 / 不可用                | `已解锁，🇯🇵JP`           |
| YouTube     | 已解锁 / 不可用                | `已解锁，🇺🇸US`           |
| TikTok      | 已解锁 / 不可用                | `已解锁，🇺🇸US`           |
| Bilibili    | 港澳台解锁状态                 | `已解锁`                 |
| Spotify     | 已解锁 / 不可用                | `已解锁，🇺🇸US`           |
| ChatGPT     | Web / iOS 可用性 + 落地区域    | `Web + iOS 已解锁，🇺🇸US` |
| Gemini      | 已解锁 / 不可用                | `已解锁，🇺🇸US`           |
| Claude      | 已解锁 / 不可用                | `已解锁，🇺🇸US`           |

------

## 使用方法

复制以下链接，在 Stash 覆写配置中新建远程覆写并粘贴：

```
https://raw.githubusercontent.com/shenguanqing/stash-panels/refs/heads/main/override/panel.stoverride
```

------

## 脚本说明

| 文件                  | 检测端点                                                     |
| --------------------- | ------------------------------------------------------------ |
| `check-apple.js`      | Apple CDN 落地区域检测                                       |
| `check-netflix.js`    | Fast.com CDN 测速首选 + `netflix.com/title/` 状态及重定向区域提取 |
| `check-disney.js`     | BAMTech device → token → graphql 三步认证流程 + 落地页兜底   |
| `check-primevideo.js` | `primevideo.com/` 页面 `currentTerritory` 字段解析           |
| `check-youtube.js`    | `youtube.com/premium` 页面解析                               |
| `check-tiktok.js`     | `tiktok.com/cdn-cgi/trace` 提取区域 + 主页回退解析           |
| `check-bilibili.js`   | B站 pgc playurl API（港澳台 + 大陆限定番剧检测）             |
| `check-spotify.js`    | Spotify `country-selector` API 跳转及内容提取区域            |
| `check-chatgpt.js`    | OpenAI `cdn-cgi/trace` + `cookie_requirements` + iOS 端      |
| `check-gemini.js`     | `gemini.google.com` 页面特征字符串匹配                       |
| `check-claude.js`     | `claude.ai/cdn-cgi/trace` 通过 `loc` 提取区域并匹配支持列表  |

------

## 参考来源

各检测脚本的判定逻辑（除 `check-apple.js` 外）均对照 [clash-verge-rev](https://github.com/clash-verge-rev/clash-verge-rev) `dev` 分支的 [`media_unlock_checker`](https://github.com/clash-verge-rev/clash-verge-rev/tree/dev/src-tauri/src/cmd/media_unlock_checker) （Rust 实现）等价改写，仅移植检测逻辑本身，未移植其 Tauri 命令注册与并发调度部分。

------

## 免责声明

- 本项目为 **Vibe Coding** 产物，由 AI 辅助生成，代码质量与维护频率均不作任何保证。
- 本项目仅供学习与研究网络连通性检测技术，**严禁用于任何商业用途**。
- 脚本通过访问各平台公开端点进行检测，不涉及账号登录、内容下载或任何形式的破解行为。
- 使用本项目所产生的一切后果由使用者自行承担，作者不承担任何连带责任。
- 若各平台调整接口导致脚本失效，作者不保证及时更新与维护。
- 请在**合法合规**的前提下使用，并遵守所在地区的相关法律法规及各平台服务条款。