// ==UserScript==
// @name         Google & YouTube Results Open in New Tabs
// @name:zh-CN   Google 和 YouTube 结果在新标签页打开
// @namespace    https://greasyfork.org/users/82488
// @homepageURL  https://github.com/boyliuxiaopeng/Google-YouTube-Results-Open-in-New-Tabs
// @version      2.3
// @description  Open Google search results and selected YouTube video, Shorts, live, playlist, and channel links in new tabs.
// @description:zh-CN  在新标签页中打开 Google 搜索结果，以及 YouTube 视频、Shorts、直播、播放列表和频道链接。
// @author       暖色浮余生
// @include      /^https:\/\/(?:www\.)?google\.com\/search(?:[/?]|$).*/
// @include      /^https:\/\/(?:www\.)?google\.cat\/search(?:[/?]|$).*/
// @include      /^https:\/\/(?:www\.)?google\.[a-z]{2}\/search(?:[/?]|$).*/
// @include      /^https:\/\/(?:www\.)?google\.(?:com|co)\.[a-z]{2}\/search(?:[/?]|$).*/
// @match        https://youtube.com/*
// @match        https://www.youtube.com/*
// @match        https://m.youtube.com/*
// @run-at       document-start
// @grant        GM_openInTab
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_addValueChangeListener
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @noframes
// @license      MIT
// ==/UserScript==

(function () {
  "use strict";

  const CONFIG = Object.freeze({
    /**
     * 按住 Ctrl、Command、Shift 或 Alt 时，
     * 保留浏览器原生点击行为。
     */
    respectModifiedClicks: true,
  });

  /**
   * 支持的 Google 搜索域名。
   *
   * 示例：
   * google.com
   * google.cn
   * google.co.uk
   * google.com.hk
   */
  const GOOGLE_HOST_RE =
    /^(?:www\.)?google\.(?:com|cat|[a-z]{2}|(?:com|co)\.[a-z]{2})$/i;

  /**
   * 支持的 YouTube 域名。
   */
  const YOUTUBE_HOST_RE = /^(?:www\.|m\.)?youtube\.com$/i;

  /**
   * YouTube 频道路径。
   *
   * 支持：
   * /@handle
   * /@handle/videos
   * /channel/UC...
   * /c/name
   * /user/name
   */
  const YOUTUBE_CHANNEL_PATH_RE =
    /^\/(?:@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)(?:\/|$)/i;

  /**
   * 允许处理的 URL 协议。
   */
  const HTTP_PROTOCOLS = new Set(["http:", "https:"]);

  /**
   * Google 搜索结果容器。
   */
  const GOOGLE_RESULT_CONTAINER_SELECTOR = "#search, #rso";

  /**
   * Google 搜索页中不应接管的界面区域。
   */
  const GOOGLE_EXCLUDED_SELECTOR = [
    '[role="navigation"]',
    '[role="menu"]',
    "form",
    "header",
    "g-menu",
    ".hdtb-mitem",
    "#foot",
  ].join(", ");

  /**
   * YouTube 中不应接管的导航、菜单、弹出层、迷你播放器和播放列表面板区域。
   *
   * 同时兼容桌面版和移动网页版。
   */
  const YOUTUBE_EXCLUDED_SELECTOR = [
    '[role="navigation"]',
    '[role="menu"]',
    // YouTube 桌面版导航、迷你播放器与播放列表侧边栏区域。
    "ytd-guide-renderer",
    "ytd-mini-guide-renderer",
    "ytd-masthead",
    "ytd-topbar-menu-button-renderer",
    "ytd-miniplayer",
    "ytd-playlist-panel-renderer",
    // YouTube 桌面版弹出菜单。
    "ytd-popup-container",
    "ytd-menu-popup-renderer",
    "tp-yt-paper-dialog",
    // YouTube 移动网页版导航与播放列表面板区域。
    "ytm-mobile-topbar-renderer",
    "ytm-pivot-bar-renderer",
    "ytm-menu",
    "ytm-playlist-panel-renderer",
  ].join(", ");

  /**
   * 不应被视为 Google 搜索结果的内部路径。
   */
  const GOOGLE_INTERNAL_PATHS = new Set([
    "/",
    "/search",
    "/webhp",
    "/preferences",
    "/advanced_search",
    "/setprefs",
  ]);

  /**
   * 可通过油猴菜单切换并持久化的设置项定义。
   * legacyStorageKey 用于无痛继承 v2.2 的旧版全局前后台设置。
   */
  const SETTINGS = Object.freeze({
    enableGoogle: {
      storageKey: "enable_google",
      defaultValue: true,
      getLabel(enabled, zh, dynamic) {
        if (!dynamic) {
          return zh
            ? "切换 Google 搜索新标签页打开（开 / 关）"
            : "Toggle Google Search in New Tab (ON / OFF)";
        }
        if (zh) {
          return enabled
            ? "Google 搜索新标签页打开：开启（点击切换）"
            : "Google 搜索新标签页打开：关闭（点击切换）";
        }
        return enabled
          ? "Google Search in New Tab: ON (Click to toggle)"
          : "Google Search in New Tab: OFF (Click to toggle)";
      },
    },
    googleOpenInBackground: {
      storageKey: "google_open_in_background",
      legacyStorageKey: "open_in_background",
      defaultValue: false,
      getLabel(enabled, zh, dynamic) {
        if (!dynamic) {
          return zh
            ? "切换 Google 新标签页打开方式（前台 / 后台）"
            : "Toggle Google New Tab Mode (Foreground / Background)";
        }
        if (zh) {
          return enabled
            ? "Google 新标签页打开方式：后台静默（点击切换）"
            : "Google 新标签页打开方式：前台激活（点击切换）";
        }
        return enabled
          ? "Google New Tab Mode: Background (Click to toggle)"
          : "Google New Tab Mode: Foreground (Click to toggle)";
      },
    },
    enableYouTube: {
      storageKey: "enable_youtube",
      defaultValue: true,
      getLabel(enabled, zh, dynamic) {
        if (!dynamic) {
          return zh
            ? "切换 YouTube 新标签页打开（开 / 关）"
            : "Toggle YouTube in New Tab (ON / OFF)";
        }
        if (zh) {
          return enabled
            ? "YouTube 新标签页打开：开启（点击切换）"
            : "YouTube 新标签页打开：关闭（点击切换）";
        }
        return enabled
          ? "YouTube in New Tab: ON (Click to toggle)"
          : "YouTube in New Tab: OFF (Click to toggle)";
      },
    },
    youtubeOpenInBackground: {
      storageKey: "youtube_open_in_background",
      legacyStorageKey: "open_in_background",
      defaultValue: false,
      getLabel(enabled, zh, dynamic) {
        if (!dynamic) {
          return zh
            ? "切换 YouTube 新标签页打开方式（前台 / 后台）"
            : "Toggle YouTube New Tab Mode (Foreground / Background)";
        }
        if (zh) {
          return enabled
            ? "YouTube 新标签页打开方式：后台静默（点击切换）"
            : "YouTube 新标签页打开方式：前台激活（点击切换）";
        }
        return enabled
          ? "YouTube New Tab Mode: Background (Click to toggle)"
          : "YouTube New Tab Mode: Foreground (Click to toggle)";
      },
    },
    openYouTubeChannels: {
      storageKey: "open_youtube_channels",
      defaultValue: true,
      getLabel(enabled, zh, dynamic) {
        if (!dynamic) {
          return zh
            ? "切换 YouTube 频道新标签页打开（开 / 关）"
            : "Toggle YouTube Channels in New Tab (ON / OFF)";
        }
        if (zh) {
          return enabled
            ? "YouTube 频道新标签页打开：开启（点击切换）"
            : "YouTube 频道新标签页打开：关闭（点击切换）";
        }
        return enabled
          ? "YouTube Channels in New Tab: ON (Click to toggle)"
          : "YouTube Channels in New Tab: OFF (Click to toggle)";
      },
    },
    openYouTubePlaylists: {
      storageKey: "open_youtube_playlists",
      defaultValue: true,
      getLabel(enabled, zh, dynamic) {
        if (!dynamic) {
          return zh
            ? "切换 YouTube 播放列表新标签页打开（开 / 关）"
            : "Toggle YouTube Playlists in New Tab (ON / OFF)";
        }
        if (zh) {
          return enabled
            ? "YouTube 播放列表新标签页打开：开启（点击切换）"
            : "YouTube 播放列表新标签页打开：关闭（点击切换）";
        }
        return enabled
          ? "YouTube Playlists in New Tab: ON (Click to toggle)"
          : "YouTube Playlists in New Tab: OFF (Click to toggle)";
      },
    },
  });

  let registeredMenuIds = [];
  let isMenuRegistered = false;
  let lastRenderedSnapshot = null;

  /**
   * 判断是否为修改键点击或非左键点击。
   */
  function isModifiedClick(event) {
    return (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    );
  }

  /**
   * 将字符串安全转换为 URL。
   */
  function toUrl(href) {
    if (!href) return null;
    try {
      return new URL(href, location.href);
    } catch {
      return null;
    }
  }

  /**
   * 判断 URL 是否使用 HTTP 或 HTTPS 协议。
   */
  function isHttpUrl(url) {
    return Boolean(url && HTTP_PROTOCOLS.has(url.protocol));
  }

  /**
   * 标准化主机名。
   */
  function normalizeHost(hostname) {
    return String(hostname).toLowerCase().replace(/^www\./, "");
  }

  /**
   * 标准化路径。将 /search/ 转换为 /search，根路径 "/" 保持不变。
   */
  function normalizePathname(pathname) {
    if (!pathname || pathname === "/") {
      return "/";
    }
    return pathname.replace(/\/+$/, "");
  }

  /**
   * 判断主机名是否为支持的 Google 搜索域名。
   */
  function isGoogleHost(hostname) {
    return GOOGLE_HOST_RE.test(hostname);
  }

  /**
   * 判断主机名是否为支持的 YouTube 域名。
   */
  function isYouTubeHost(hostname) {
    return YOUTUBE_HOST_RE.test(hostname);
  }

  /**
   * 判断目标 URL 是否属于当前 Google 域名。
   */
  function isCurrentGoogleHost(hostname) {
    return normalizeHost(hostname) === normalizeHost(location.hostname);
  }

  /**
   * 判断当前页面是否为 Google 搜索页。
   */
  function isGoogleSearchPage() {
    return (
      isGoogleHost(location.hostname) &&
      normalizePathname(location.pathname) === "/search"
    );
  }

  /**
   * 判断当前页面是否为 YouTube 页面。
   */
  function isYouTubePage() {
    return isYouTubeHost(location.hostname);
  }

  /**
   * 读取持久化布尔设置；若新键未初始化，则惰性回退到 v2.2 旧键。
   */
  function getSetting(key) {
    const schema = SETTINGS[key];
    if (!schema) {
      return false;
    }
    if (typeof GM_getValue !== "function") {
      return schema.defaultValue;
    }

    const value = GM_getValue(schema.storageKey, null);
    if (value !== null && value !== undefined) {
      return Boolean(value);
    }

    if (schema.legacyStorageKey) {
      const legacyValue = GM_getValue(schema.legacyStorageKey, null);
      if (legacyValue !== null && legacyValue !== undefined) {
        return Boolean(legacyValue);
      }
    }

    return schema.defaultValue;
  }

  /**
   * 写入持久化布尔设置。
   */
  function setSetting(key, value) {
    const schema = SETTINGS[key];
    if (!schema || typeof GM_setValue !== "function") {
      return;
    }
    GM_setValue(schema.storageKey, Boolean(value));
  }

  /**
   * 返回当前站点对应的完整设置键列表（第一项为该站点总开关）。
   */
  function getSiteSettingKeys() {
    if (isGoogleSearchPage()) {
      return ["enableGoogle", "googleOpenInBackground"];
    }
    if (isYouTubePage()) {
      return [
        "enableYouTube",
        "youtubeOpenInBackground",
        "openYouTubeChannels",
        "openYouTubePlaylists",
      ];
    }
    return [];
  }

  /**
   * 返回当前应当渲染的菜单键；支持动态注销且当前站点已关闭时折叠子项。
   */
  function getActiveMenuKeys(siteKeys, dynamic) {
    if (!siteKeys.length) {
      return [];
    }
    const masterKey = siteKeys[0];
    if (dynamic && !getSetting(masterKey)) {
      return [masterKey];
    }
    return siteKeys;
  }

  /**
   * 生成当前站点全部设置的状态快照，用于幂等判断是否需要重绘菜单。
   */
  function getSettingsSnapshot(siteKeys) {
    return siteKeys.map((key) => (getSetting(key) ? "1" : "0")).join("");
  }

  /**
   * 判断当前浏览器是否为中文环境。
   */
  function isZhLocale() {
    return /^zh\b/i.test(navigator.language || "");
  }

  /**
   * 判断当前脚本管理器是否支持动态注销菜单。
   */
  function canUnregisterMenu() {
    return typeof GM_unregisterMenuCommand === "function";
  }

  /**
   * 按当前站点上下文注册或整体刷新油猴菜单开关。
   */
  function registerMenus() {
    if (typeof GM_registerMenuCommand !== "function") {
      return;
    }

    const siteKeys = getSiteSettingKeys();
    if (!siteKeys.length) {
      return;
    }

    const dynamic = canUnregisterMenu();
    const currentSnapshot = getSettingsSnapshot(siteKeys);

    if (isMenuRegistered) {
      // 不支持注销菜单的管理器不再重复注册，防止菜单项叠加。
      if (!dynamic) {
        return;
      }

      // 当前站点相关设置未变化时跳过重绘，避免点击与监听重复触发。
      if (lastRenderedSnapshot === currentSnapshot) {
        return;
      }

      // 统一注销并按固定顺序重建，防止单项重注册导致菜单位置变动。
      for (const id of registeredMenuIds) {
        if (id !== null && id !== undefined) {
          GM_unregisterMenuCommand(id);
        }
      }
      registeredMenuIds = [];
    }

    const zh = isZhLocale();
    const activeKeys = getActiveMenuKeys(siteKeys, dynamic);

    for (const key of activeKeys) {
      const schema = SETTINGS[key];
      const enabled = getSetting(key);
      const id = GM_registerMenuCommand(
        schema.getLabel(enabled, zh, dynamic),
        () => {
          setSetting(key, !getSetting(key));
          registerMenus();
        }
      );
      registeredMenuIds.push(id);
    }

    isMenuRegistered = true;
    lastRenderedSnapshot = currentSnapshot;
  }

  /**
   * 仅监听当前站点相关存储键的变化，实现同站点多标签页菜单实时同步。
   */
  function watchStorageChanges() {
    if (typeof GM_addValueChangeListener !== "function") {
      return;
    }

    const storageKeys = new Set();
    for (const key of getSiteSettingKeys()) {
      const schema = SETTINGS[key];
      if (!schema) {
        continue;
      }
      storageKeys.add(schema.storageKey);
      if (schema.legacyStorageKey) {
        storageKeys.add(schema.legacyStorageKey);
      }
    }

    for (const storageKey of storageKeys) {
      GM_addValueChangeListener(storageKey, () => {
        registerMenus();
      });
    }
  }

  /**
   * 提取 YouTube URL 中的视频 ID。
   * 支持 /watch?v=ID、/live/ID 和 /shorts/ID。
   */
  function getYouTubeVideoId(url) {
    if (!url || !isYouTubeHost(url.hostname)) {
      return null;
    }

    const path = normalizePathname(url.pathname);

    if (path === "/watch") {
      return url.searchParams.get("v") || null;
    }

    const match = path.match(/^\/(?:live|shorts)\/([^/]+)(?:\/|$)/i);
    return match ? match[1] : null;
  }

  /**
   * 判断目标 URL 是否指向当前正在播放的同一个 YouTube 视频。
   * 用于放行评论区、简介、章节中的时间戳跳转（含 0:00 链接）。
   */
  function isCurrentYouTubeVideo(url) {
    const currentUrl = toUrl(location.href);
    const currentVideoId = getYouTubeVideoId(currentUrl);
    const targetVideoId = getYouTubeVideoId(url);
    return Boolean(
      currentVideoId && targetVideoId && currentVideoId === targetVideoId
    );
  }

  /**
   * 解析 Google /url 跳转链接。
   *
   * 示例：
   * https://www.google.com/url?q=https://example.com
   * 将返回：
   * https://example.com
   */
  function unwrapGoogleRedirect(url) {
    if (
      !isGoogleHost(url.hostname) ||
      normalizePathname(url.pathname) !== "/url"
    ) {
      return url;
    }

    const destination =
      url.searchParams.get("q") || url.searchParams.get("url");
    const destinationUrl = toUrl(destination);
    return isHttpUrl(destinationUrl) ? destinationUrl : null;
  }

  /**
   * 获取 Google 搜索结果的目标配置。
   */
  function getGoogleTarget(anchor, url) {
    if (!isGoogleSearchPage() || !getSetting("enableGoogle")) {
      return null;
    }

    /**
     * 只处理 Google 主搜索结果区域中的链接。
     */
    if (!anchor.closest(GOOGLE_RESULT_CONTAINER_SELECTOR)) {
      return null;
    }

    /**
     * 排除搜索导航、菜单、表单和底部链接。
     */
    if (anchor.closest(GOOGLE_EXCLUDED_SELECTOR)) {
      return null;
    }

    const destination = unwrapGoogleRedirect(url);
    if (!isHttpUrl(destination)) {
      return null;
    }

    /**
     * 排除 Google 自身的搜索、设置和导航链接。
     * 对所有支持的 Google 国家或地区域名生效，
     * 避免将跨 Google 域名的搜索导航误认为结果。
     */
    if (isGoogleHost(destination.hostname)) {
      const destinationPath = normalizePathname(destination.pathname);
      if (GOOGLE_INTERNAL_PATHS.has(destinationPath)) {
        return null;
      }
    }

    /**
     * 如果目标仍然是当前 Google 域名的 /url，
     * 但没有可用的真实目标，则不接管。
     */
    if (
      isCurrentGoogleHost(destination.hostname) &&
      normalizePathname(destination.pathname) === "/url"
    ) {
      return null;
    }

    return {
      url: destination.href,
      inBackground: getSetting("googleOpenInBackground"),
    };
  }

  /**
   * 解析命中的 YouTube 目标链接地址。
   */
  function resolveYouTubeTargetHref(anchor, url) {
    if (!isYouTubePage() || !getSetting("enableYouTube")) {
      return null;
    }

    if (!isYouTubeHost(url.hostname)) {
      return null;
    }

    if (!isHttpUrl(url)) {
      return null;
    }

    /**
     * 不处理导航栏、侧边栏、菜单、弹出窗口、迷你播放器和播放列表面板中的链接。
     */
    if (anchor.closest(YOUTUBE_EXCLUDED_SELECTOR)) {
      return null;
    }

    /**
     * 当前正在播放的同一视频（如评论区/简介时间戳、章节跳转等）
     * 不打开新标签页，保留 YouTube 原生进度跳转行为。
     */
    if (isCurrentYouTubeVideo(url)) {
      return null;
    }

    const path = normalizePathname(url.pathname);

    /**
     * 普通视频。
     * 示例：/watch?v=VIDEO_ID
     */
    if (path === "/watch" && Boolean(url.searchParams.get("v"))) {
      return url.href;
    }

    /**
     * Shorts。
     * 示例：/shorts/VIDEO_ID
     */
    if (/^\/shorts\/[^/]+(?:\/|$)/i.test(path)) {
      return url.href;
    }

    /**
     * 直播。
     * 示例：/live/VIDEO_ID
     */
    if (/^\/live\/[^/]+(?:\/|$)/i.test(path)) {
      return url.href;
    }

    /**
     * YouTube 剪辑。
     * 示例：/clip/CLIP_ID
     */
    if (/^\/clip\/[^/]+(?:\/|$)/i.test(path)) {
      return url.href;
    }

    /**
     * 播放列表。
     * 示例：/playlist?list=PLAYLIST_ID
     */
    if (
      getSetting("openYouTubePlaylists") &&
      path === "/playlist" &&
      Boolean(url.searchParams.get("list"))
    ) {
      return url.href;
    }

    /**
     * 频道主页和频道子页面。
     * 示例：/@channel, /@channel/videos, /channel/UC..., /c/channel, /user/channel
     */
    if (
      getSetting("openYouTubeChannels") &&
      YOUTUBE_CHANNEL_PATH_RE.test(path)
    ) {
      return url.href;
    }

    return null;
  }

  /**
   * 获取 YouTube 内容链接的目标配置。
   */
  function getYouTubeTarget(anchor, url) {
    const targetHref = resolveYouTubeTargetHref(anchor, url);
    if (!targetHref) {
      return null;
    }
    return {
      url: targetHref,
      inBackground: getSetting("youtubeOpenInBackground"),
    };
  }

  /**
   * 从点击事件中查找对应的链接元素。
   * 优先使用 composedPath()，
   * 以兼容 Shadow DOM 和复杂的页面组件结构。
   */
  function findAnchor(event) {
    if (typeof event.composedPath === "function") {
      for (const node of event.composedPath()) {
        if (
          node &&
          typeof node.matches === "function" &&
          node.matches("a[href]")
        ) {
          return node;
        }
      }
    }

    if (event.target && typeof event.target.closest === "function") {
      return event.target.closest("a[href]");
    }

    return null;
  }

  /**
   * 获取点击链接最终需要在新标签页打开的目标信息。
   */
  function getTarget(anchor) {
    if (!anchor) {
      return null;
    }

    /**
     * 排除空 href 或页内锚点链接（如 href="#"），
     * 防止在视频播放页被解析为当前页面 URL 而误开新标签页。
     */
    const rawHref = (anchor.getAttribute("href") || "").trim();
    if (!rawHref || rawHref.startsWith("#")) {
      return null;
    }

    /**
     * 尊重下载链接。
     */
    if (anchor.hasAttribute("download")) {
      return null;
    }

    /**
     * 尊重页面原本设置的 target。
     * _self 仍由本脚本处理；
     * _blank、_top、_parent 或命名窗口保留原始行为。
     */
    const anchorTarget = String(anchor.target || "").toLowerCase();
    if (anchorTarget && anchorTarget !== "_self") {
      return null;
    }

    const url = toUrl(anchor.href);
    if (!isHttpUrl(url)) {
      return null;
    }

    return getGoogleTarget(anchor, url) || getYouTubeTarget(anchor, url);
  }

  /**
   * 在新标签页中打开目标链接。
   */
  function openInNewTab(event) {
    /**
     * 不处理脚本模拟的点击。
     */
    if (!event.isTrusted) {
      return;
    }

    /**
     * 如果事件已被其他脚本取消，则不再接管。
     */
    if (event.defaultPrevented) {
      return;
    }

    /**
     * 尊重修改键点击（Ctrl/Cmd/Shift/Alt + 点击）。
     */
    if (CONFIG.respectModifiedClicks && isModifiedClick(event)) {
      return;
    }

    const anchor = findAnchor(event);
    const target = getTarget(anchor);

    if (target) {
      event.preventDefault();
      event.stopImmediatePropagation();
      GM_openInTab(target.url, target.inBackground);
    }
  }

  registerMenus();
  watchStorageChanges();

  /**
   * 在捕获阶段绑定点击事件，
   * 确保在其他脚本之前拦截。
   */
  document.addEventListener("click", openInNewTab, true);
})();
