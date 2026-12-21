const CHROME_DOCS_BASE = "https://developer.chrome.com/docs/extensions";
const MDN_DOCS_BASE = "https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/API";

export type ExtensionDocSource = "chrome" | "mdn";
export type ExtensionDocSection =
  | "all"
  | "overview"
  | "permissions"
  | "methods"
  | "events"
  | "types"
  | "examples";

export interface ProjectDocContext {
  manifest?: Record<string, unknown> | null;
  entryNames?: string[];
  targetBrowser?: string;
}

export interface ExtensionDocQuery {
  api?: string;
  query?: string;
  source?: ExtensionDocSource;
  section?: ExtensionDocSection;
  maxChars?: number;
  project?: ProjectDocContext;
}

export interface ProjectCheckResult {
  requiredPermissions: string[];
  requiredHostPermissions: string[];
  missingPermissions: string[];
  missingHostPermissions: string[];
  recommendedEntry: string | null;
  hasRecommendedEntry: boolean | null;
  addfoxConfigSnippet: string | null;
}

export interface ExtensionDocResult {
  url: string;
  title: string;
  api: string | null;
  source: ExtensionDocSource;
  section: ExtensionDocSection;
  matchedTopics: string[];
  mv3Notes: string[];
  firefoxCompatibility: string | null;
  projectCheck: ProjectCheckResult | null;
  content: string;
  truncated: boolean;
  cached: boolean;
}

interface TopicEntry {
  api: string;
  chromePath: string;
  mdnPath?: string;
  keywords: string[];
  permissions?: string[];
  hostPermissions?: string[];
  recommendedEntry?: { name: string; path: string };
  mv3Notes?: string[];
  firefoxCompatibility?: string;
}

const KNOWN_TOPICS: TopicEntry[] = [
  {
    api: "tabs",
    chromePath: "/reference/api/tabs",
    mdnPath: "/tabs",
    keywords: ["tab", "tabs", "capturevisibletab", "screenshot", "截图", "标签页", "active tab"],
    permissions: ["tabs"],
    mv3Notes: [
      "Reading tab URL/title requires 'tabs' or 'activeTab' permission.",
      "chrome.tabs.executeScript was removed in MV3; use chrome.scripting.executeScript instead.",
    ],
    firefoxCompatibility: "Fully supported in Firefox via browser.tabs.",
  },
  {
    api: "storage",
    chromePath: "/reference/api/storage",
    mdnPath: "/storage",
    keywords: ["storage", "local", "sync", "session", "存储", "持久化", "缓存"],
    permissions: ["storage"],
    mv3Notes: [
      "Prefer chrome.storage over localStorage (unavailable in MV3 Service Workers).",
      "Use chrome.storage.session for ephemeral in-memory state across SW restarts.",
    ],
    firefoxCompatibility: "Fully supported in Firefox (storage.session since Firefox 115).",
  },
  {
    api: "runtime",
    chromePath: "/reference/api/runtime",
    mdnPath: "/runtime",
    keywords: ["runtime", "sendmessage", "onmessage", "oninstalled", "消息通信", "通信", "geturl"],
    permissions: [],
    mv3Notes: [
      "Register chrome.runtime.onMessage listeners synchronously at the top level of the Service Worker.",
      "Return true from onMessage listener (or return a Promise with webextension-polyfill) for async responses.",
    ],
    firefoxCompatibility: "Fully supported in Firefox via browser.runtime.",
  },
  {
    api: "action",
    chromePath: "/reference/api/action",
    mdnPath: "/action",
    keywords: ["action", "badge", "popup", "icon", "徽标", "弹窗", "图标"],
    permissions: [],
    recommendedEntry: { name: "popup", path: "app/popup/index.tsx" },
    mv3Notes: [
      "Replaces MV2 browserAction and pageAction under a unified 'action' manifest key.",
      "In Addfox, creating app/popup/index.tsx automatically wires action.default_popup.",
    ],
    firefoxCompatibility: "Supported in Firefox MV3 via browser.action.",
  },
  {
    api: "scripting",
    chromePath: "/reference/api/scripting",
    mdnPath: "/scripting",
    keywords: ["scripting", "executescript", "insertcss", "content script", "注入脚本", "动态注入"],
    permissions: ["scripting"],
    hostPermissions: ["<all_urls>"],
    mv3Notes: [
      "MV3 replacement for tabs.executeScript / tabs.insertCSS.",
      "Requires 'scripting' permission plus 'activeTab' or matching host_permissions.",
    ],
    firefoxCompatibility: "Supported in Firefox 102+ via browser.scripting.",
  },
  {
    api: "sidePanel",
    chromePath: "/reference/api/sidePanel",
    keywords: ["sidepanel", "side panel", "侧边栏"],
    permissions: ["sidePanel"],
    recommendedEntry: { name: "sidepanel", path: "app/sidepanel/index.tsx" },
    mv3Notes: [
      "Requires 'sidePanel' permission and 'side_panel.default_path' in manifest.",
      "In Addfox, creating app/sidepanel/index.tsx auto-wires side_panel.default_path.",
    ],
    firefoxCompatibility: "Chrome-only API; Firefox uses manifest 'sidebar_action' and browser.sidebarAction instead.",
  },
  {
    api: "contextMenus",
    chromePath: "/reference/api/contextMenus",
    mdnPath: "/contextMenus",
    keywords: ["contextmenu", "contextmenus", "context menu", "右键菜单", "菜单"],
    permissions: ["contextMenus"],
    mv3Notes: [
      "Create menu items inside chrome.runtime.onInstalled (not every SW wake) and assign explicit 'id' strings.",
    ],
    firefoxCompatibility: "Supported in Firefox via browser.menus / browser.contextMenus.",
  },
  {
    api: "declarativeNetRequest",
    chromePath: "/reference/api/declarativeNetRequest",
    mdnPath: "/declarativeNetRequest",
    keywords: ["declarativenetrequest", "dnr", "block", "redirect", "header", "拦截请求", "修改请求头", "网络拦截"],
    permissions: ["declarativeNetRequest"],
    hostPermissions: ["<all_urls>"],
    mv3Notes: [
      "MV3 replacement for blocking webRequest; rules run natively in the browser without waking the SW.",
      "Use 'declarativeNetRequestWithHostAccess' if modifying headers/redirecting only on granted hosts.",
    ],
    firefoxCompatibility: "Supported in Firefox 113+ (Firefox also retains blocking webRequest).",
  },
  {
    api: "alarms",
    chromePath: "/reference/api/alarms",
    mdnPath: "/alarms",
    keywords: ["alarm", "alarms", "timer", "schedule", "定时任务", "定时器"],
    permissions: ["alarms"],
    mv3Notes: [
      "Use chrome.alarms instead of setInterval/setTimeout in MV3 Service Workers (which suspend after ~30s idle).",
      "Minimum periodInMinutes in packed extensions is 0.5 minutes (30s) in Chrome 120+.",
    ],
    firefoxCompatibility: "Fully supported in Firefox via browser.alarms.",
  },
  {
    api: "offscreen",
    chromePath: "/reference/api/offscreen",
    keywords: ["offscreen", "audio", "dom parser", "clipboard", "离屏文档", "剪贴板"],
    permissions: ["offscreen"],
    mv3Notes: [
      "Only one offscreen document may be open at a time; check chrome.runtime.getContexts() before creating.",
      "Must specify valid 'reasons' (e.g. AUDIO_PLAYBACK, DOM_PARSER, CLIPBOARD) and a 'justification'.",
    ],
    firefoxCompatibility: "Chromium-only API; Firefox MV3 supports event pages / background.scripts directly.",
  },
  {
    api: "webRequest",
    chromePath: "/reference/api/webRequest",
    mdnPath: "/webRequest",
    keywords: ["webrequest", "request", "请求监听", "嗅探", "网络请求", "video sniff"],
    permissions: ["webRequest"],
    hostPermissions: ["<all_urls>"],
    mv3Notes: [
      "In MV3, chrome.webRequest is observational only (blocking requires enterprise policy; use declarativeNetRequest to block/modify).",
      "Requires both 'webRequest' in permissions and matching URL patterns in host_permissions.",
    ],
    firefoxCompatibility: "Fully supported in Firefox (including blocking mode).",
  },
  {
    api: "downloads",
    chromePath: "/reference/api/downloads",
    mdnPath: "/downloads",
    keywords: ["download", "downloads", "下载"],
    permissions: ["downloads"],
    mv3Notes: [
      "Requires 'downloads' permission; blob: URLs created in another tab cannot be downloaded directly from the Service Worker.",
    ],
    firefoxCompatibility: "Fully supported in Firefox via browser.downloads.",
  },
  {
    api: "cookies",
    chromePath: "/reference/api/cookies",
    mdnPath: "/cookies",
    keywords: ["cookie", "cookies"],
    permissions: ["cookies"],
    hostPermissions: ["<all_urls>"],
    mv3Notes: ["Requires both 'cookies' permission and host_permissions for target domains."],
    firefoxCompatibility: "Fully supported in Firefox via browser.cookies.",
  },
  {
    api: "bookmarks",
    chromePath: "/reference/api/bookmarks",
    mdnPath: "/bookmarks",
    keywords: ["bookmark", "bookmarks", "书签"],
    permissions: ["bookmarks"],
    firefoxCompatibility: "Fully supported in Firefox via browser.bookmarks.",
  },
  {
    api: "history",
    chromePath: "/reference/api/history",
    mdnPath: "/history",
    keywords: ["history", "历史记录"],
    permissions: ["history"],
    firefoxCompatibility: "Fully supported in Firefox via browser.history.",
  },
  {
    api: "notifications",
    chromePath: "/reference/api/notifications",
    mdnPath: "/notifications",
    keywords: ["notification", "notifications", "通知"],
    permissions: ["notifications"],
    firefoxCompatibility: "Fully supported in Firefox via browser.notifications.",
  },
  {
    api: "commands",
    chromePath: "/reference/api/commands",
    mdnPath: "/commands",
    keywords: ["command", "commands", "shortcut", "hotkey", "快捷键"],
    permissions: [],
    mv3Notes: ["Declare keyboard shortcuts under the 'commands' key in manifest.json."],
    firefoxCompatibility: "Fully supported in Firefox via browser.commands.",
  },
  {
    api: "windows",
    chromePath: "/reference/api/windows",
    mdnPath: "/windows",
    keywords: ["window", "windows", "窗口"],
    permissions: [],
    firefoxCompatibility: "Fully supported in Firefox via browser.windows.",
  },
  {
    api: "webNavigation",
    chromePath: "/reference/api/webNavigation",
    mdnPath: "/webNavigation",
    keywords: ["webnavigation", "navigation", "导航监听"],
    permissions: ["webNavigation"],
    firefoxCompatibility: "Fully supported in Firefox via browser.webNavigation.",
  },
  {
    api: "devtools",
    chromePath: "/reference/api/devtools",
    mdnPath: "/devtools",
    keywords: ["devtools", "panel", "开发者工具"],
    permissions: [],
    recommendedEntry: { name: "devtools", path: "app/devtools/index.tsx" },
    mv3Notes: ["In Addfox, creating app/devtools/index.tsx auto-wires devtools_page in manifest.json."],
    firefoxCompatibility: "Supported in Firefox via browser.devtools.",
  },
  {
    api: "permissions",
    chromePath: "/reference/api/permissions",
    mdnPath: "/permissions",
    keywords: ["permission", "permissions", "权限", "optional_permissions"],
    permissions: [],
    mv3Notes: ["chrome.permissions.request() must be called from a user gesture (e.g. button click)."],
    firefoxCompatibility: "Fully supported in Firefox via browser.permissions.",
  },
  {
    api: "i18n",
    chromePath: "/reference/api/i18n",
    mdnPath: "/i18n",
    keywords: ["i18n", "locale", "国际化", "多语言"],
    permissions: [],
    firefoxCompatibility: "Fully supported in Firefox via browser.i18n.",
  },
  {
    api: "identity",
    chromePath: "/reference/api/identity",
    mdnPath: "/identity",
    keywords: ["identity", "oauth", "login", "登录", "鉴权"],
    permissions: ["identity"],
    firefoxCompatibility: "Firefox supports launchWebAuthFlow, but not Chrome-specific getAuthToken.",
  },
  {
    api: "tabGroups",
    chromePath: "/reference/api/tabGroups",
    keywords: ["tabgroup", "tabgroups", "标签组"],
    permissions: ["tabGroups"],
    firefoxCompatibility: "Limited/experimental support in Firefox.",
  },
  {
    api: "omnibox",
    chromePath: "/reference/api/omnibox",
    mdnPath: "/omnibox",
    keywords: ["omnibox", "地址栏"],
    permissions: [],
    firefoxCompatibility: "Fully supported in Firefox via browser.omnibox.",
  },
  {
    api: "manifest",
    chromePath: "/reference/manifest",
    keywords: ["manifest", "manifest.json", "mv3", "manifest v3"],
    permissions: [],
    firefoxCompatibility: "Firefox MV3 uses background.scripts (or service_worker in newer versions) and browser_specific_settings.gecko.",
  },
];

interface CacheEntry {
  expiresAt: number;
  title: string;
  text: string;
}

const CACHE_TTL_MS = 10 * 60 * 1000;
const docCache = new Map<string, CacheEntry>();

export function clearExtensionDocCache(): void {
  docCache.clear();
}

function normalizeApiName(raw: string): string {
  return raw
    .trim()
    .replace(/^(chrome|browser)\./i, "")
    .replace(/\(\)$/, "")
    .replace(/^\//, "");
}

function ensureEnglishChromeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "developer.chrome.com" && !parsed.searchParams.has("hl")) {
      parsed.searchParams.set("hl", "en");
      return parsed.toString();
    }
  } catch {
    // Keep original if unparseable
  }
  return url;
}

function findTopicsByQuery(query: string): TopicEntry[] {
  const lower = query.toLowerCase();
  const scored: { entry: TopicEntry; score: number }[] = [];

  for (const entry of KNOWN_TOPICS) {
    let score = 0;
    if (lower.includes(entry.api.toLowerCase())) score += 10;
    for (const kw of entry.keywords) {
      if (lower.includes(kw.toLowerCase())) {
        score += kw.length >= 5 ? 5 : 3;
      }
    }
    if (score > 0) scored.push({ entry, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.entry);
}

export function resolveExtensionDocUrl(input: ExtensionDocQuery): {
  url: string;
  api: string | null;
  source: ExtensionDocSource;
  matchedTopics: string[];
  topicEntry: TopicEntry | null;
} {
  const source: ExtensionDocSource = input.source === "mdn" ? "mdn" : "chrome";

  if (input.api && /^https?:\/\//i.test(input.api.trim())) {
    const rawUrl = input.api.trim();
    const parsed = new URL(rawUrl);
    if (
      parsed.hostname !== "developer.chrome.com" &&
      parsed.hostname !== "developer.mozilla.org"
    ) {
      throw new Error(
        `Only official developer.chrome.com and developer.mozilla.org URLs are allowed (got ${parsed.hostname}).`
      );
    }
    const finalUrl = ensureEnglishChromeUrl(rawUrl);
    return {
      url: finalUrl,
      api: null,
      source: parsed.hostname === "developer.mozilla.org" ? "mdn" : "chrome",
      matchedTopics: [],
      topicEntry: null,
    };
  }

  if (input.api && input.api.trim().length > 0) {
    const normalized = normalizeApiName(input.api);
    if (normalized.startsWith("manifest/")) {
      const key = normalized.slice("manifest/".length);
      return {
        url: ensureEnglishChromeUrl(`${CHROME_DOCS_BASE}/reference/manifest/${encodeURIComponent(key)}`),
        api: normalized,
        source: "chrome",
        matchedTopics: [normalized],
        topicEntry: null,
      };
    }
    const exact = KNOWN_TOPICS.find(
      (t) => t.api.toLowerCase() === normalized.toLowerCase()
    );
    if (exact) {
      if (source === "mdn" && exact.mdnPath) {
        return {
          url: `${MDN_DOCS_BASE}${exact.mdnPath}`,
          api: exact.api,
          source: "mdn",
          matchedTopics: [exact.api],
          topicEntry: exact,
        };
      }
      return {
        url: ensureEnglishChromeUrl(`${CHROME_DOCS_BASE}${exact.chromePath}`),
        api: exact.api,
        source: "chrome",
        matchedTopics: [exact.api],
        topicEntry: exact,
      };
    }

    const safeApi = normalized.replace(/[^a-zA-Z0-9_.-]/g, "");
    return {
      url:
        source === "mdn"
          ? `${MDN_DOCS_BASE}/${encodeURIComponent(safeApi)}`
          : ensureEnglishChromeUrl(`${CHROME_DOCS_BASE}/reference/api/${encodeURIComponent(safeApi)}`),
      api: safeApi,
      source,
      matchedTopics: [safeApi],
      topicEntry: null,
    };
  }

  if (input.query && input.query.trim().length > 0) {
    const matches = findTopicsByQuery(input.query);
    if (matches.length > 0) {
      const top = matches[0];
      const url =
        source === "mdn" && top.mdnPath
          ? `${MDN_DOCS_BASE}${top.mdnPath}`
          : ensureEnglishChromeUrl(`${CHROME_DOCS_BASE}${top.chromePath}`);
      return {
        url,
        api: top.api,
        source: source === "mdn" && top.mdnPath ? "mdn" : "chrome",
        matchedTopics: matches.slice(0, 5).map((m) => m.api),
        topicEntry: top,
      };
    }
  }

  return {
    url: ensureEnglishChromeUrl(`${CHROME_DOCS_BASE}/reference/api`),
    api: null,
    source: "chrome",
    matchedTopics: KNOWN_TOPICS.slice(0, 12).map((t) => t.api),
    topicEntry: null,
  };
}

function buildProjectCheck(
  topic: TopicEntry | null,
  project?: ProjectDocContext
): ProjectCheckResult | null {
  if (!topic || !project) return null;

  const manifest = project.manifest ?? {};
  const existingPerms = Array.isArray(manifest.permissions)
    ? manifest.permissions.filter((p): p is string => typeof p === "string")
    : [];
  const existingHosts = Array.isArray(manifest.host_permissions)
    ? manifest.host_permissions.filter((p): p is string => typeof p === "string")
    : [];

  const requiredPermissions = topic.permissions ?? [];
  const requiredHostPermissions = topic.hostPermissions ?? [];

  const missingPermissions = requiredPermissions.filter((p) => !existingPerms.includes(p));
  const missingHostPermissions =
    requiredHostPermissions.length > 0 && existingHosts.length === 0
      ? requiredHostPermissions
      : [];

  const recommendedEntry = topic.recommendedEntry?.path ?? null;
  const hasRecommendedEntry = topic.recommendedEntry
    ? (project.entryNames ?? []).includes(topic.recommendedEntry.name)
    : null;

  let addfoxConfigSnippet: string | null = null;
  if (missingPermissions.length > 0 || missingHostPermissions.length > 0) {
    const lines: string[] = [];
    if (missingPermissions.length > 0) {
      lines.push(
        `  permissions: [${[...existingPerms, ...missingPermissions].map((p) => JSON.stringify(p)).join(", ")}],`
      );
    }
    if (missingHostPermissions.length > 0) {
      lines.push(
        `  host_permissions: [${missingHostPermissions.map((p) => JSON.stringify(p)).join(", ")}],`
      );
    }
    addfoxConfigSnippet = `// In addfox.config.ts manifest:\n{\n${lines.join("\n")}\n}`;
  }

  return {
    requiredPermissions,
    requiredHostPermissions,
    missingPermissions,
    missingHostPermissions,
    recommendedEntry,
    hasRecommendedEntry,
    addfoxConfigSnippet,
  };
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&amp;/gi, "&");
}

function stripBoilerplate(text: string): string {
  // Trim everything before the first H1 heading if present (removes breadcrumbs / banners)
  const h1Index = text.search(/^#\s+/m);
  let cleaned = h1Index > 0 ? text.slice(h1Index) : text;

  // Remove common Chrome DevSite UI chrome lines
  cleaned = cleaned
    .replace(/^Stay organized with collections[\s\S]*?preferences\.\s*/gim, "")
    .replace(/^Save and categorize content based on your preferences\.\s*/gim, "")
    .replace(/^Except as otherwise noted[\s\S]*$/i, "")
    .replace(/^Send feedback\s*$/gim, "")
    .replace(/^On this page\s*$/gim, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return cleaned;
}

export function filterDocSection(text: string, section: ExtensionDocSection): string {
  if (section === "all") return text;

  const headingRegex = /^##\s+(.+)$/gm;
  const matches = Array.from(text.matchAll(headingRegex));
  if (matches.length === 0) return text;

  if (section === "overview") {
    const firstH2 = matches[0].index ?? text.length;
    return text.slice(0, firstH2).trim();
  }

  const sectionMatchers: Record<Exclude<ExtensionDocSection, "all" | "overview">, RegExp> = {
    permissions: /permission|manifest|availability|concepts|usage/i,
    methods: /method|function/i,
    events: /event/i,
    types: /type|propert/i,
    examples: /example|sample|usage/i,
  };

  const matcher = sectionMatchers[section];
  const chunks: string[] = [];

  for (let i = 0; i < matches.length; i++) {
    const title = matches[i][1] ?? "";
    if (!matcher.test(title)) continue;
    const start = matches[i].index ?? 0;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? text.length) : text.length;
    chunks.push(text.slice(start, end).trim());
  }

  return chunks.length > 0 ? chunks.join("\n\n") : text;
}

export function extractReadableDocText(html: string): { title: string; text: string } {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1]).replace(/\s+/g, " ").trim() : "";

  const articleMatch =
    html.match(/<article[^>]*>([\s\S]*?)<\/article>/i) ??
    html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
  let body = articleMatch ? articleMatch[1] : html;

  body = body
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<nav[\s\S]*?<\/nav>/gi, "")
    .replace(/<footer[\s\S]*?<\/footer>/gi, "")
    .replace(/<aside[\s\S]*?<\/aside>/gi, "")
    .replace(/<svg[\s\S]*?<\/svg>/gi, "")
    .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, "\n# $1\n")
    .replace(/<h2[^>]*>([\s\S]*?)<\/h2>/gi, "\n## $1\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
    .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, "\n#### $1\n")
    .replace(/<pre[^>]*>([\s\S]*?)<\/pre>/gi, "\n```\n$1\n```\n")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<(p|div|section|tr|br)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ");

  const rawText = decodeHtmlEntities(body)
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/^#\s*\n+/gm, "# ")
    .replace(/^##\s*\n+/gm, "## ")
    .replace(/^###\s*\n+/gm, "### ")
    .trim();

  return { title, text: stripBoilerplate(rawText) };
}

export async function queryOfficialExtensionDocs(
  input: ExtensionDocQuery,
  fetchImpl: typeof fetch = fetch
): Promise<ExtensionDocResult> {
  const maxChars = Math.min(Math.max(Number(input.maxChars) || 6000, 500), 16000);
  const section: ExtensionDocSection = input.section ?? "all";
  const resolved = resolveExtensionDocUrl(input);
  const projectCheck = buildProjectCheck(resolved.topicEntry, input.project);
  const mv3Notes = resolved.topicEntry?.mv3Notes ?? [];
  const firefoxCompatibility = resolved.topicEntry?.firefoxCompatibility ?? null;

  const now = Date.now();
  const cached = docCache.get(resolved.url);
  if (cached && cached.expiresAt > now) {
    const filtered = filterDocSection(cached.text, section);
    const truncated = filtered.length > maxChars;
    return {
      url: resolved.url,
      title: cached.title,
      api: resolved.api,
      source: resolved.source,
      section,
      matchedTopics: resolved.matchedTopics,
      mv3Notes,
      firefoxCompatibility,
      projectCheck,
      content: truncated ? `${filtered.slice(0, maxChars)}\n... [truncated]` : filtered,
      truncated,
      cached: true,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const res = await fetchImpl(resolved.url, {
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml,text/plain;q=0.9",
        "Accept-Language": "en-US,en;q=0.9",
        "User-Agent": "Addfox-MCP/1.0 (+https://github.com/addfox/addfox)",
      },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${resolved.url} (HTTP ${res.status})`);
    }
    const html = await res.text();
    const { title, text } = extractReadableDocText(html);
    docCache.set(resolved.url, {
      expiresAt: now + CACHE_TTL_MS,
      title,
      text,
    });
    const filtered = filterDocSection(text, section);
    const truncated = filtered.length > maxChars;
    return {
      url: resolved.url,
      title,
      api: resolved.api,
      source: resolved.source,
      section,
      matchedTopics: resolved.matchedTopics,
      mv3Notes,
      firefoxCompatibility,
      projectCheck,
      content: truncated ? `${filtered.slice(0, maxChars)}\n... [truncated]` : filtered,
      truncated,
      cached: false,
    };
  } finally {
    clearTimeout(timer);
  }
}
