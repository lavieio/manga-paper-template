/**
 * 内部已解析配置：把仓根 `manga-paper.config.ts`（使用者唯一入口）套上默认值后的固定形状。
 *
 * 消费方一律从这里 import，不直接读用户配置——将来加默认值 / 校验只改这一处。
 * env 驱动的可选能力（GA4 / GSC / Vercel 观测）也在这里合并：它们是部署期与密钥，
 * 不进仓里的配置文件。
 */
import userConfig from "../manga-paper.config";
import { resolveCategoryColors } from "./utils/content/category";
import { resolveCommentsConfig, type ResolvedCommentsConfig } from "./utils/content/comments";
import { resolvePostShareConfig, type ResolvedPostShareConfig } from "./utils/content/share";
import { parseGaMeasurementId } from "./utils/env/analytics";
import { isEnabledFlag } from "./utils/env/env-flag";
import { resolveSiteConfig, type ResolvedSiteConfig } from "./utils/site/identity";
import { resolvePrivacyConfig, type ResolvedPrivacyConfig } from "./utils/site/privacy";
import { resolveEngagementConfig, type ResolvedEngagementConfig } from "./utils/content/engagement";
import { getMessages, resolveUiLocale, type UiLocale, type UiMessages } from "./utils/i18n/messages";
import { RSS_SOCIAL, resolveSocials } from "./utils/social/links";

/** 站点身份与文案：换站只改 manga-paper.config.ts 的 site；默认值与校验在 resolveSiteConfig */
export const site: ResolvedSiteConfig = resolveSiteConfig(userConfig.site);

/** UI 界面语言与字典（随 site.lang 自动切换 zh / en） */
export const uiLocale: UiLocale = resolveUiLocale(site.lang);
export const ui: UiMessages = getMessages(site.lang);

/** 内容组织：列表分页篇数与首页「最近更新」条数 */
export const posts = { ...userConfig.posts } as const;

/** RSS 订阅源配置：默认仅输出 frontmatter description 摘要 */
export const rssConfig = {
  fullText: userConfig.rss?.fullText ?? false,
} as const;

/** 隐私说明与 GA4 同意横幅配置 */
export const privacy: ResolvedPrivacyConfig = resolvePrivacyConfig(userConfig.privacy);

/** 可选互动组件配置（访问量 / 点赞 / Newsletter），默认全部关闭 */
export const engagement: ResolvedEngagementConfig = resolveEngagementConfig(userConfig.engagement);

/** 文章分享按钮配置：默认启用全部原生渠道 */
export const postShare: ResolvedPostShareConfig = resolvePostShareConfig(userConfig.posts.share);

/** 是否在公开文章末尾显示作者卡片 */
export const showAuthorCard: boolean = userConfig.posts.authorCard ?? true;

/** 作者卡片的社交入口（不含固定追加的 RSS） */
export const authorSocials = resolveSocials(userConfig.socials);

/** 分类贴纸色覆盖：未列出的分类由 categoryColor() 按名称稳定取色 */
export const categoryColors = resolveCategoryColors(userConfig.categories?.colors);

/**
 * 首页贴纸条的入口：socials + 固定的 RSS。
 * 固定项放在末尾，于是 socials 里的下标与报错里的「第 N 条」一致。
 */
export const homeSocials = resolveSocials([...userConfig.socials, RSS_SOCIAL]);

/** 评论系统：单选一个 provider（none / remark42 / giscus），全部配置来自 manga-paper.config.ts */
export const comments: ResolvedCommentsConfig = resolveCommentsConfig(userConfig.comments, {
  defaultLang: site.lang,
});

export const isCommentsEnabled = comments.provider !== "none";

/**
 * 访问统计（GA4）与搜索引擎验证（GSC）：全部从 env 读取，不设硬编码占位。
 * 两项都是可选的，未配置就整块不渲染，也不会写进 CSP。
 */
export const analytics = {
  /** GA4 Measurement ID（`PUBLIC_`，客户端可见）；未配置或格式非法一律视为未启用 */
  gaMeasurementId: parseGaMeasurementId(import.meta.env.PUBLIC_GA_MEASUREMENT_ID as string | undefined),
  /** GSC 的 HTML 标记验证 token（也可改用 DNS TXT 验证，那样无需本项） */
  gscVerification: (import.meta.env.PUBLIC_GSC_VERIFICATION as string | undefined)?.trim() || null,
} as const;

export const isAnalyticsEnabled = analytics.gaMeasurementId !== null;

/**
 * Vercel 平台原生观测（可选，仅 Vercel 部署可用）：Web Analytics + Speed Insights。
 * `onVercel` 不是用户配置项——由 `astro.config.mjs` 按构建环境的 `VERCEL=1` 注入，
 * 因此非 Vercel 平台（如 Cloudflare Pages）即使误设开关也不会输出 404 的 `/_vercel/*` 引用。
 */
export const vercelObservability = {
  /** Web Analytics：访问量 / 来源 / 页面，无 cookie、匿名 */
  analytics: isEnabledFlag(import.meta.env.PUBLIC_VERCEL_ANALYTICS as string | undefined),
  /** Speed Insights：真实用户 Core Web Vitals */
  speedInsights: isEnabledFlag(import.meta.env.PUBLIC_VERCEL_SPEED_INSIGHTS as string | undefined),
  /** 当前构建是否跑在 Vercel 上（构建期注入，不是用户配置） */
  onVercel: isEnabledFlag(import.meta.env.PUBLIC_ON_VERCEL as string | undefined),
} as const;

export const isVercelAnalyticsEnabled = vercelObservability.analytics && vercelObservability.onVercel;
export const isVercelSpeedInsightsEnabled = vercelObservability.speedInsights && vercelObservability.onVercel;
export const isVercelInsightsEnabled = isVercelAnalyticsEnabled || isVercelSpeedInsightsEnabled;

export type SiteConfig = ResolvedSiteConfig;
