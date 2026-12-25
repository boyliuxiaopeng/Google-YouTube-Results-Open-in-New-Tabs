# Google & YouTube Results Open in New Tabs

<p>
  <img src="https://img.shields.io/badge/version-v2.3-blue" alt="Version v2.2" />
  <img src="https://img.shields.io/badge/license-MIT-green" alt="License MIT" />
  <img src="https://img.shields.io/badge/platform-Google%20%26%20YouTube-red" alt="Platform Google and YouTube" />
</p>

[中文说明](#中文说明) | [English](#english)

---

## 中文说明

一个轻量、精准的油猴脚本，用于在新标签页中打开 **Google 搜索结果** 以及 **YouTube** 中的视频、Shorts、直播、剪辑、播放列表和频道链接。基于捕获阶段单事件监听与 `composedPath()` 实现，无轮询、无高频 DOM 监听，完美适配 YouTube 单页应用（SPA）与 Shadow DOM 结构。

### ✨ 核心功能

- **Google 搜索结果新标签页打开**
  - 适配主流 Google 国家与地区搜索域名（如 `google.com`、`google.com.hk`、`google.co.uk`、`google.co.jp`、`google.cat` 等）。
  - 仅接管主搜索结果区域（`#search`、`#rso`），并自动解包 Google `/url?q=` / `/url?url=` 跳转链接，直达目标地址。
- **YouTube 内容链接新标签页打开**
  - 同时兼容桌面版（`www.youtube.com`）与移动网页版（`m.youtube.com`）。
  - 支持普通视频（`/watch?v=`）、Shorts（`/shorts/`）、直播（`/live/`）、剪辑（`/clip/`）、播放列表（`/playlist?list=`）以及各类频道主页与子页面（`/@handle`、`/channel/`、`/c/`、`/user/`）。
- **智能时间戳与章节放行**
  - 自动比对当前播放页面与目标链接的视频 ID（兼容 `/watch`、`/live`、`/shorts`），点击同一视频简介、评论区或章节中的时间戳（含 `0:00`）时保持在当前页跳转进度。
  - 不影响首页或推荐栏中“上次未看完”的视频（带 `&t=` 续播参数）在新标签页打开。
- **保留浏览器原生交互**
  - 按住 `Ctrl`、`Cmd`、`Shift` 或 `Alt` 点击，以及中键 / 右键点击时，完整保留浏览器原生行为。

### 🎛️ 油猴菜单配置

点击浏览器扩展栏中的脚本管理器图标即可随时调整设置。菜单会根据**当前所在站点动态展示**（Google 搜索页仅显示 Google 项，YouTube 页仅显示 YouTube 项），并根据浏览器语言自动适配中英文。所有配置通过 `GM_getValue` / `GM_setValue` 持久化保存，并通过 `GM_addValueChangeListener` 实现**同站点多标签页实时同步**。

#### Google 搜索页菜单

| 菜单项 | 默认值 | 说明 |
| --- | --- | --- |
| **Google 搜索新标签页打开** | `开启` | Google 搜索总开关；关闭后将自动折叠下方子项，恢复原生点击行为 |
| **Google 新标签页打开方式** | `前台激活` | 独立控制 Google 搜索结果在新标签页的打开方式（前台激活 / 后台静默） |

#### YouTube 页面菜单

| 菜单项 | 默认值 | 说明 |
| --- | --- | --- |
| **YouTube 新标签页打开** | `开启` | YouTube 总开关；关闭后将自动折叠下方全部子项，恢复原生点击行为 |
| **YouTube 新标签页打开方式** | `前台激活` | 独立控制 YouTube 链接在新标签页的打开方式（前台激活 / 后台静默） |
| **YouTube 频道新标签页打开** | `开启` | 控制点击频道主页及频道子页面链接时是否在新标签页打开 |
| **YouTube 播放列表新标签页打开** | `开启` | 控制点击独立播放列表（`/playlist?list=`）链接时是否在新标签页打开 |

> **兼容与迁移说明**：
> - 在 Tampermonkey、Violentmonkey、ScriptCat 等支持 `GM_unregisterMenuCommand` 的管理器中，切换后会按固定顺序实时刷新文案，并在关闭站点总开关时自动折叠子项；在不支持动态注销菜单的管理器中会自动降级为中性静态文案，避免菜单项重复叠加。
> - 从 v2.2 升级时，若尚未单独设置站点前后台模式，会自动继承旧版全局前后台偏好；在任一站点手动切换后即转为按站点独立保存。

### 🛡️ 排除区域与安全防护

为避免干扰正常的页面导航与播放控制，以下区域和链接**不会被脚本接管**：

- **通用链接防护**
  - 空 `href` 或页内锚点链接（`href="#"`、`href="#..."`）。
  - 带有 `download` 属性的下载链接。
  - 页面已显式声明非 `_self` 的 `target`（如 `_blank`、`_top`、`_parent` 或命名窗口）。
  - 非用户真实触发的脚本模拟点击（`!event.isTrusted`）及已被其他脚本取消的事件（`event.defaultPrevented`）。
  - 声明 `@noframes`，避免干扰 YouTube 直播聊天室等嵌入 `iframe`。
- **Google 搜索页排除项**
  - 主结果容器（`#search`、`#rso`）之外的所有链接。
  - 导航栏、菜单、表单、页眉与页脚区域：`[role="navigation"]`、`[role="menu"]`、`form`、`header`、`g-menu`、`.hdtb-mitem`、`#foot`。
  - Google 内部路径：`/`、`/search`、`/webhp`、`/preferences`、`/advanced_search`、`/setprefs`，以及无法解析出真实目标的 `/url` 链接。
- **YouTube 页面排除项**
  - **同一视频跳转**：当前正在播放视频的时间戳、章节与 `0:00` 链接。
  - **播放列表侧边栏 / 队列面板**：`ytd-playlist-panel-renderer`（桌面端）、`ytm-playlist-panel-renderer`（移动端），确保在播放列表内切歌时保持在当前标签页播放。
  - **迷你播放器**：`ytd-miniplayer`，点击恢复播放时不误开新标签页。
  - **导航、侧边栏与弹窗菜单**：`[role="navigation"]`、`[role="menu"]`、`ytd-guide-renderer`、`ytd-mini-guide-renderer`、`ytd-masthead`、`ytd-topbar-menu-button-renderer`、`ytd-popup-container`、`ytd-menu-popup-renderer`、`tp-yt-paper-dialog`、`ytm-mobile-topbar-renderer`、`ytm-pivot-bar-renderer`、`ytm-menu`。

### 📦 安装方式

1. 安装浏览器用户脚本管理器（推荐 [Tampermonkey](https://www.tampermonkey.net/)、[Violentmonkey](https://violentmonkey.github.io/) 或 [ScriptCat](https://docs.scriptcat.org/)）。
2. 选择以下任一方式安装脚本：
   - **Greasy Fork 安装**：前往 [作者 Greasy Fork 主页](https://greasyfork.org/users/82488)（或替换为脚本详情页直链）。
   - **GitHub 手动安装**：打开本仓库中的脚本 `.user.js` 文件，点击 **Raw** 按钮即可唤起安装。

### 📄 开源协议

本项目基于 [MIT License](LICENSE) 开源。

---

## English

A lightweight, precision userscript that opens **Google Search results** and selected **YouTube** video, Shorts, live, clip, playlist, and channel links in new tabs. Built on a single capture-phase click listener with `composedPath()` support—zero polling, zero heavy DOM observers, and full compatibility with YouTube's SPA architecture and Shadow DOM.

### ✨ Features

- **Google Search Results in New Tabs**
  - Supports major Google regional domains (`google.com`, `google.com.hk`, `google.co.uk`, `google.co.jp`, `google.cat`, etc.).
  - Scoped strictly to main search result containers (`#search`, `#rso`) and automatically unwraps `/url?q=` / `/url?url=` redirects to open clean destination URLs.
- **YouTube Links in New Tabs**
  - Works seamlessly on both desktop (`www.youtube.com`) and mobile web (`m.youtube.com`).
  - Covers standard videos (`/watch?v=`), Shorts (`/shorts/`), live streams (`/live/`), clips (`/clip/`), playlists (`/playlist?list=`), and channel pages (`/@handle`, `/channel/`, `/c/`, `/user/`).
- **Smart Timestamp & Chapter Detection**
  - Matches target video IDs against the currently playing video across `/watch`, `/live`, and `/shorts`. Clicking timestamps or chapters (including `0:00`) in descriptions and comments stays in the current tab to seek natively.
  - Preserves new-tab opening for other recommended videos carrying `&t=` resume parameters.
- **Native Browser Behavior Preserved**
  - Respects modifier clicks (`Ctrl`, `Cmd`, `Shift`, `Alt`) as well as middle-click and right-click actions.

### 🎛️ Userscript Menu Settings

Click your userscript manager icon anytime to configure preferences. Menus render **contextually per site** (only Google options on Google Search; only YouTube options on YouTube) and automatically adapt to English or Chinese locales. All settings persist via `GM_getValue` / `GM_setValue` and stay **synced in real time across tabs of the same site** via `GM_addValueChangeListener`.

#### Google Search Menu

| Menu Toggle | Default | Description |
| --- | --- | --- |
| **Google Search in New Tab** | `ON` | Master switch for Google Search; turning it off collapses the sub-option and restores native clicks |
| **Google New Tab Mode** | `Foreground` | Independently switch Google Search results between foreground and background new tabs |

#### YouTube Menu

| Menu Toggle | Default | Description |
| --- | --- | --- |
| **YouTube in New Tab** | `ON` | Master switch for YouTube; turning it off collapses all YouTube sub-options and restores native clicks |
| **YouTube New Tab Mode** | `Foreground` | Independently switch YouTube links between foreground and background new tabs |
| **YouTube Channels in New Tab** | `ON` | Control whether channel homepages and subpages open in new tabs |
| **YouTube Playlists in New Tab** | `ON` | Control whether standalone playlist links (`/playlist?list=`) open in new tabs |

> **Compatibility & Migration Notes**:
> - In managers supporting `GM_unregisterMenuCommand` (Tampermonkey, Violentmonkey, ScriptCat), menu labels refresh live in a fixed order and sub-options auto-collapse when a site's master switch is off. In managers without menu unregistration support, static neutral labels are used to prevent duplicate menu entries.
> - Upgrading from v2.2 automatically inherits your previous global foreground/background preference until you toggle a site-specific mode.

### 🛡️ Excluded Areas & Safeguards

To avoid interfering with normal navigation and playback controls, the following links and UI regions are **intentionally excluded**:

- **General Link Safeguards**
  - Empty `href` attributes and hash fragment anchors (`href="#"`, `href="#..."`).
  - Links with the `download` attribute.
  - Links specifying a non-`_self` `target` (`_blank`, `_top`, `_parent`, or named targets).
  - Untrusted synthetic clicks (`!event.isTrusted`) and already prevented events (`event.defaultPrevented`).
  - Uses `@noframes` to avoid interfering with embedded iframes such as YouTube live chat.
- **Google Search Exclusions**
  - Any link outside `#search` and `#rso`.
  - Navigation, menus, forms, headers, and footers: `[role="navigation"]`, `[role="menu"]`, `form`, `header`, `g-menu`, `.hdtb-mitem`, `#foot`.
  - Internal Google paths (`/`, `/search`, `/webhp`, `/preferences`, `/advanced_search`, `/setprefs`) and unresolvable `/url` redirects.
- **YouTube Exclusions**
  - **Same-Video Navigation**: Timestamps, chapter links, and `0:00` links pointing to the currently playing video ID.
  - **Playlist Queue Panels**: `ytd-playlist-panel-renderer` (desktop) and `ytm-playlist-panel-renderer` (mobile), keeping playlist track switching inside the current tab.
  - **Miniplayer**: `ytd-miniplayer`, allowing seamless restoration without opening a new tab.
  - **Navigation, Sidebars & Popups**: `[role="navigation"]`, `[role="menu"]`, `ytd-guide-renderer`, `ytd-mini-guide-renderer`, `ytd-masthead`, `ytd-topbar-menu-button-renderer`, `ytd-popup-container`, `ytd-menu-popup-renderer`, `tp-yt-paper-dialog`, `ytm-mobile-topbar-renderer`, `ytm-pivot-bar-renderer`, `ytm-menu`.

### 📦 Installation

1. Install a userscript manager such as [Tampermonkey](https://www.tampermonkey.net/), [Violentmonkey](https://violentmonkey.github.io/), or [ScriptCat](https://docs.scriptcat.org/).
2. Install the script via either option:
   - **Greasy Fork**: Visit the [author's Greasy Fork profile](https://greasyfork.org/users/82488) (or replace with the direct script page URL).
   - **GitHub Raw**: Open the `.user.js` file in this repository and click **Raw** to trigger installation.

### 📄 License

Released under the [MIT License](LICENSE).
