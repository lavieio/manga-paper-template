import type {
  EngagementConfig,
  LikesProvider,
  NewsletterProvider,
  ViewsProvider,
} from "../../types/config.ts";

export const VERCOUNT_SCRIPT_URL = "https://events.vercount.one/js";
export const VERCOUNT_ORIGIN = "https://events.vercount.one";
export const VERCOUNT_VALUE_ID = "vercount_value_page_pv";

export const BUSUANZI_SCRIPT_URL = "https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js";
export const BUSUANZI_ORIGIN = "https://busuanzi.ibruce.info";
export const BUSUANZI_VALUE_ID = "busuanzi_value_page_pv";

export const BUTTONDOWN_ORIGIN = "https://buttondown.com";
export const LIKES_STORAGE_KEY = "mangapaper:likes";

const USERNAME_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DEFAULT_EMAIL_FIELD = "email";

export interface ResolvedViewsConfig {
  readonly provider: ViewsProvider;
  readonly scriptUrl: string | null;
  readonly origin: string | null;
  readonly valueId: string | null;
}

export interface ResolvedLikesConfig {
  readonly provider: LikesProvider;
}

export interface ResolvedNewsletterConfig {
  readonly provider: NewsletterProvider;
  readonly action: string | null;
  readonly actionOrigin: string | null;
  readonly emailField: string;
}

export interface ResolvedEngagementConfig {
  readonly views: ResolvedViewsConfig;
  readonly likes: ResolvedLikesConfig;
  readonly newsletter: ResolvedNewsletterConfig;
}

function resolveViews(provider?: ViewsProvider): ResolvedViewsConfig {
  const mode = provider ?? "none";
  if (mode === "vercount") {
    return {
      provider: "vercount",
      scriptUrl: VERCOUNT_SCRIPT_URL,
      origin: VERCOUNT_ORIGIN,
      valueId: VERCOUNT_VALUE_ID,
    };
  }
  if (mode === "busuanzi") {
    return {
      provider: "busuanzi",
      scriptUrl: BUSUANZI_SCRIPT_URL,
      origin: BUSUANZI_ORIGIN,
      valueId: BUSUANZI_VALUE_ID,
    };
  }
  if (mode === "none") {
    return { provider: "none", scriptUrl: null, origin: null, valueId: null };
  }
  throw new Error(`[engagement] 不支持的 views.provider："${String(mode)}"（可选 none / vercount / busuanzi）`);
}

function resolveLikes(provider?: LikesProvider): ResolvedLikesConfig {
  const mode = provider ?? "none";
  if (mode === "none" || mode === "local") return { provider: mode };
  throw new Error(`[engagement] 不支持的 likes.provider："${String(mode)}"（可选 none / local）`);
}

function resolveNewsletter(input?: EngagementConfig["newsletter"]): ResolvedNewsletterConfig {
  const mode = input?.provider ?? "none";
  if (mode === "none") {
    return { provider: "none", action: null, actionOrigin: null, emailField: DEFAULT_EMAIL_FIELD };
  }
  if (mode === "buttondown") {
    const username = input?.buttondown?.username?.trim() ?? "";
    if (!USERNAME_PATTERN.test(username)) {
      throw new Error(
        `[engagement] newsletter.buttondown.username 非法："${username}"（仅允许字母、数字、下划线和连字符）`,
      );
    }
    return {
      provider: "buttondown",
      action: `${BUTTONDOWN_ORIGIN}/api/emails/embed-subscribe/${username}`,
      actionOrigin: BUTTONDOWN_ORIGIN,
      emailField: DEFAULT_EMAIL_FIELD,
    };
  }
  if (mode === "custom") {
    const rawAction = input?.custom?.action?.trim() ?? "";
    let parsed: URL;
    try {
      parsed = new URL(rawAction);
    } catch {
      throw new Error(`[engagement] newsletter.custom.action 不是合法 URL："${rawAction}"`);
    }
    if (parsed.protocol !== "https:") {
      throw new Error(`[engagement] newsletter.custom.action 必须使用 https://："${rawAction}"`);
    }
    const emailField = input?.custom?.emailField?.trim() || DEFAULT_EMAIL_FIELD;
    return {
      provider: "custom",
      action: parsed.href,
      actionOrigin: parsed.origin,
      emailField,
    };
  }
  throw new Error(`[engagement] 不支持的 newsletter.provider："${String(mode)}"（可选 none / buttondown / custom）`);
}

export function resolveEngagementConfig(input?: EngagementConfig): ResolvedEngagementConfig {
  return {
    views: resolveViews(input?.views?.provider),
    likes: resolveLikes(input?.likes?.provider),
    newsletter: resolveNewsletter(input?.newsletter),
  };
}
