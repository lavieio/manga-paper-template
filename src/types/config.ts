import type { StickerColor } from "../utils/content/category";

/**
 * 用户配置的类型契约。
 *
 * 使用者只需要改仓根的 `manga-paper.config.ts`；这个文件只放类型与 `defineConfig()`，
 * 不含任何运行时逻辑——套默认值、合并 env、固定对外形状是 `src/config.ts` 的事。
 */

/** 站点主人的一个入口（GitHub / 邮箱 / 社交账号 / 友链…） */
export interface Social {
  /** 显示文字 */
  readonly label: string;
  /** 跳转地址：`https://` 外链、`mailto:`，或以 `/` 开头的站内路径 */
  readonly url: string;
  /**
   * 图标，三种写法都认（判定见 `src/utils/social/links.ts` 的 `resolveIcon()`）：
   * - 内置名：`github` / `x` / `weibo` / `mail` / `rss` …（完整清单见 `SOCIAL_ICONS`）
   * - 站内图片：`/icons/weibo.svg`（文件放 `public/icons/` 下）
   * - 外链图片：`https://example.com/icon.png`
   *
   * 不填或名字不认识 → 通用外链图标。
   */
  readonly icon?: string;
  /** 主入口（墨底纸字）。一条里最多给一个；默认 false */
  readonly primary?: boolean;
}

/** 页脚的一条附加链接（ICP 备案、公安备案、自定义入口） */
export interface FooterLink {
  readonly label: string;
  readonly href: string;
}

/** 页脚文案与附加链接 */
export interface SiteFooterConfig {
  /**
   * 版权文案，支持一个 `{year}` 占位符；缺省为
   * `Copyright © {year} | All rights reserved.`。
   */
  readonly copyright?: string;
  /** 按数组顺序显示的附加链接 */
  readonly links?: readonly FooterLink[];
}

/** 站点身份、语言、时区与全局布局配置 */
export interface SiteIdentityConfig {
  readonly name: string;
  readonly tagline: string;
  readonly author: string;
  /** 一句话简介：关于页 meta description 的兜底，也是站点默认分享卡的第二行 */
  readonly bio: string;
  /**
   * 站点语言（BCP 47，例如 `zh-CN` / `en-US`），默认 `zh-CN`。
   * 用于 `<html lang>`、`og:locale`、RSS 与 JSON-LD 的 `inLanguage`；只影响语言元数据，不翻译界面文案。
   */
  readonly lang?: string;
  /** 日期展示时区（IANA，例如 `Asia/Shanghai`），默认 `Asia/Shanghai` */
  readonly timeZone?: string;
  /** favicon 路径，默认 `/favicon.svg`；支持站内绝对路径与 http(s) URL */
  readonly favicon?: string;
  /** 可选：作者头像（站内路径 `/...` 或 `https://` URL）；缺省时在文末作者卡片回落为印章 */
  readonly avatar?: string;
  /** 页头与默认分享卡的印章字，默认取站名首字；建议只写一个字符 */
  readonly sealText?: string;
  /** 页脚版权与附加链接；缺省沿用模板原来的版权文案，不附加链接 */
  readonly footer?: SiteFooterConfig;
}

export interface CategoryConfig {
  /** 可选：把分类固定到某个贴纸色；未列出的分类按名称稳定取色 */
  readonly colors?: Readonly<Record<string, StickerColor>>;
}

/** 文章分享渠道（全部走原生链接 / 浏览器 API，不引入第三方 SDK） */
export type ShareChannel = "copy" | "x" | "weibo" | "native";

/** 文章分享按钮配置 */
export interface PostShareConfig {
  /** 是否显示文章分享栏；默认 true */
  readonly enabled?: boolean;
  /** 显示的渠道及顺序；默认 ["copy", "x", "weibo", "native"] */
  readonly channels?: readonly ShareChannel[];
}

/** 评论服务提供方 */
export type CommentProvider = "none" | "remark42" | "giscus";

/** Giscus 讨论映射方式 */
export type GiscusMapping = "pathname" | "url" | "title" | "og:title";

/** Giscus 评论输入框位置 */
export type GiscusInputPosition = "top" | "bottom";

/** remark42 公开配置（自建 remark42 实例的前端公开参数） */
export interface Remark42Config {
  /** remark42 实例根地址，必须为合法的 http(s) URL（例如 `https://comments.example.com`） */
  readonly host: string;
  /** remark42 站点标识（site_id） */
  readonly siteId: string;
}

/** Giscus 公开配置（来自 https://giscus.app 生成的片段，全部为公开值） */
export interface GiscusConfig {
  /** GitHub 仓库，形如 `owner/repo` */
  readonly repo: string;
  /** GitHub 仓库 ID（data-repo-id） */
  readonly repoId: string;
  /** Discussions 分类名（data-category） */
  readonly category: string;
  /** Discussions 分类 ID（data-category-id） */
  readonly categoryId: string;
  /** 页面与 Discussion 的映射方式；默认 `pathname` */
  readonly mapping?: GiscusMapping;
  /** 是否开启严格标题匹配；默认 `false` */
  readonly strict?: boolean;
  /** 是否启用主帖表情回应；默认 `true` */
  readonly reactionsEnabled?: boolean;
  /** 评论框位置；默认 `top` */
  readonly inputPosition?: GiscusInputPosition;
  /** 界面语言（如 `zh-CN` / `en`）；默认跟随 `site.lang` */
  readonly lang?: string;
}

/** 评论系统配置（单选一个 provider；缺省为 `"none"`） */
export interface CommentsConfig {
  readonly provider?: CommentProvider;
  /** provider 为 `"remark42"` 时必填 */
  readonly remark42?: Remark42Config;
  /** provider 为 `"giscus"` 时必填 */
  readonly giscus?: GiscusConfig;
}

/** RSS 订阅源配置 */
export interface RssConfig {
  /** 是否在 RSS 中输出文章正文 HTML（默认 `false`，保持仅输出摘要） */
  readonly fullText?: boolean;
}

/** 隐私说明与 Cookie / 统计同意配置 */
export interface PrivacyConfig {
  /** 启用 GA4 时是否先征求访客同意再加载 gtag.js；默认 `false` */
  readonly consent?: boolean;
  /** 是否在页脚显示「隐私说明」链接（`/privacy/`）；默认 `false` */
  readonly showFooterLink?: boolean;
}

/** 单篇阅读量统计提供方（全部默认关闭） */
export type ViewsProvider = "none" | "vercount" | "busuanzi";

/** 文章点赞提供方（默认关闭；`local` 仅保存于访客浏览器 localStorage） */
export type LikesProvider = "none" | "local";

/** Newsletter 订阅表单提供方（纯原生 HTML 表单，零 JS SDK） */
export type NewsletterProvider = "none" | "buttondown" | "custom";

/** Newsletter 订阅配置 */
export interface NewsletterConfig {
  readonly provider?: NewsletterProvider;
  /** provider 为 `"buttondown"` 时必填 */
  readonly buttondown?: {
    readonly username: string;
  };
  /** provider 为 `"custom"` 时必填 */
  readonly custom?: {
    /** 表单提交地址，必须为合法的 `https://` URL */
    readonly action: string;
    /** 邮箱字段 name 属性；默认 `"email"` */
    readonly emailField?: string;
  };
}

/** 可选互动组件配置（访问量 / 点赞 / Newsletter），默认全部为 `"none"` */
export interface EngagementConfig {
  readonly views?: {
    readonly provider?: ViewsProvider;
  };
  readonly likes?: {
    readonly provider?: LikesProvider;
  };
  readonly newsletter?: NewsletterConfig;
}

export interface MangaPaperConfig {
  /** 站点身份与文案 */
  readonly site: SiteIdentityConfig;
  /** 分类贴纸色等可选覆盖 */
  readonly categories?: CategoryConfig;
  /** 内容组织 */
  readonly posts: {
    /** 列表分页每页篇数 */
    readonly perPage: number;
    /** 首页「最近更新」条数 */
    readonly recentCount: number;
    /** 可选：文章分享按钮配置（默认启用全部原生渠道） */
    readonly share?: PostShareConfig;
    /** 可选：是否在公开文章末尾显示作者卡片；默认 true */
    readonly authorCard?: boolean;
    /** 可选：正文外链是否新窗口打开并附加 rel="noopener noreferrer"；默认 true */
    readonly externalLinksNewTab?: boolean;
    /** 可选：代码块默认是否显示行号（单块也可用 `showLineNumbers` 开关）；默认 false */
    readonly codeLineNumbers?: boolean;
  };
  /**
   * 站点主人的入口列表，顺序即展示顺序。
   *
   * 用于首页贴纸条与文末作者卡片（不会显示在关于页）；RSS 由模板固定追加在末尾，
   * 不写在这里（见 `src/config.ts` 的 `homeSocials`）。
   */
  readonly socials: readonly Social[];
  /** 可选：评论系统配置（`none` / `"remark42"` / `"giscus"`，单选） */
  readonly comments?: CommentsConfig;
  /** 可选：RSS 订阅源配置 */
  readonly rss?: RssConfig;
  /** 可选：隐私说明与 GA4 同意横幅配置 */
  readonly privacy?: PrivacyConfig;
  /** 可选：互动组件配置（访问量 / 点赞 / Newsletter），默认全部关闭 */
  readonly engagement?: EngagementConfig;
}

/** 与 Astro 的 `defineConfig` 同一个手势：只为类型提示与将来的配置校验留一个入口 */
export function defineConfig(config: MangaPaperConfig): MangaPaperConfig {
  return config;
}
