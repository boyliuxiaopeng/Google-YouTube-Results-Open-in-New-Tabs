# Google 和 YouTube 结果在新标签中打开

在新标签页中打开 Google 搜索结果，以及 YouTube 视频、Shorts、直播、播放列表和频道链接。

[![version](https://img.shields.io/badge/version-2.0.0-blue)](./google-youtube-tabs.user.js)
[![license](https://img.shields.io/badge/license-MIT-green)](./LICENSE)

---

## 功能

| 站点 | 支持打开的链接类型 |
|------|-------------------|
| Google 搜索 | 所有搜索结果（自动解析 `/url` 重定向） |
| YouTube | 视频 `/watch`、Shorts `/shorts/*`、直播 `/live/*`、剪辑 `/clip/*`、播放列表 `/playlist`、频道 `/@handle`、`/channel/*`、`/c/*`、`/user/*` |

### 智能排除

脚本不会接管以下区域的点击，避免误操作：

- **Google**：导航栏、菜单、搜索工具条、底部链接等 UI 区域
- **YouTube**：左侧导航、顶部菜单、弹出菜单、移动端工具栏等 UI 区域

### 尊重用户操作

- 按住 `Ctrl` / `Cmd` / `Shift` / `Alt` 点击 → 保留浏览器原生行为
- 鼠标中键 / 右键点击 → 不接管
- 链接设置了 `download` 属性 → 不接管
- 链接设置了 `target="_blank"` → 不接管

---

## 安装

1. 安装脚本管理器：[Tampermonkey](https://www.tampermonkey.net/)（推荐）或 [Violentmonkey](https://violentmonkey.github.io/)
2. [点击安装本脚本](https://greasyfork.org/zh-CN/scripts/XXXXXX) 或手动导入 `google-youtube-tabs.user.js`

---

## 配置

脚本顶部 `CONFIG` 对象提供三个开关：

```javascript
const CONFIG = {
  respectModifiedClicks: true,  // 按住修饰键时保留原生行为
  openYouTubeChannels: true,    // 频道链接是否在新标签页打开
  openYouTubePlaylists: true,   // 播放列表链接是否在新标签页打开
};
```

---

## 兼容性

| 浏览器 | 状态 |
|--------|------|
| Chrome / Edge | ✅ |
| Firefox | ✅ |
| Safari | ✅ |
| 移动端（Kiwi / Firefox Android） | ✅ |

支持所有 Google 国家/地区域名（`google.com`、`google.co.uk`、`google.com.hk` 等）以及 YouTube 桌面版和移动网页版。

---

## 许可

MIT License

该脚本是在[phathur](https://greasyfork.org/zh-CN/scripts/586344-google-youtube-results-open-in-new-tabs)已有脚本的基础上更新的。
