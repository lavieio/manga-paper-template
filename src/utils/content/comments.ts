/**
 * 评论系统配置解析（纯逻辑，无 Astro/Vite 运行时依赖）。
 * 同时供 src/config.ts、scripts/build-deploy-config.ts、vercel.ts 与单元测试消费。
 */
import type {
  CommentProvider,
  CommentsConfig,
  GiscusConfig,
  GiscusInputPosition,
  GiscusMapping,
} from "../../types/config.ts";

export const COMMENT_PROVIDERS: readonly CommentProvider[] = ["none", "remark42", "giscus"];
export const GISCUS_MAPPINGS: readonly GiscusMapping[] = ["pathname", "url", "title", "og:title"];
export const GISCUS_INPUT_POSITIONS: readonly GiscusInputPosition[] = ["top", "bottom"];
export const DEFAULT_GISCUS_MAPPING: GiscusMapping = "pathname";
export const DEFAULT_GISCUS_INPUT_POSITION: GiscusInputPosition = "top";
export const DEFAULT_GISCUS_LANG = "zh-CN";

const REPO_PATTERN = /^[^/\s]+\/[^/\s]+$/;

export interface ResolvedGiscusConfig {
  readonly repo: string;
  readonly repoId: string;
  readonly category: string;
  readonly categoryId: string;
  readonly mapping: GiscusMapping;
  readonly strict: boolean;
  readonly reactionsEnabled: boolean;
  readonly inputPosition: GiscusInputPosition;
  readonly lang: string;
}

export type ResolvedCommentsConfig =
  | { readonly provider: "none" }
  | { readonly provider: "remark42"; readonly host: string; readonly siteId: string }
  | { readonly provider: "giscus"; readonly config: ResolvedGiscusConfig };

export interface CommentsEnv {
  readonly remark42Host?: string;
  readonly remark42SiteId?: string;
  readonly defaultLang?: string;
}

function requireText(value: string | undefined, field: string): string {
  const trimmed = value?.trim() ?? "";
  if (!trimmed) throw new Error(`[comments] ${field} 不能为空`);
  return trimmed;
}

function requireToken(value: string | undefined, field: string): string {
  const text = requireText(value, field);
  if (/\s/.test(text)) throw new Error(`[comments] ${field} 不能包含空白字符：「${text}」`);
  return text;
}

function resolveGiscus(
  raw: GiscusConfig | undefined,
  defaultLang: string | undefined,
): ResolvedGiscusConfig {
  if (!raw) throw new Error('[comments] provider 为 "giscus" 时必须配置 comments.giscus');

  const repo = requireText(raw.repo, "giscus.repo");
  if (!REPO_PATTERN.test(repo)) {
    throw new Error(`[comments] giscus.repo 必须形如 owner/repo：「${repo}」`);
  }

  const mapping = raw.mapping ?? DEFAULT_GISCUS_MAPPING;
  if (!GISCUS_MAPPINGS.includes(mapping)) {
    throw new Error(`[comments] 不支持的 giscus.mapping：「${String(mapping)}」`);
  }

  const inputPosition = raw.inputPosition ?? DEFAULT_GISCUS_INPUT_POSITION;
  if (!GISCUS_INPUT_POSITIONS.includes(inputPosition)) {
    throw new Error(`[comments] 不支持的 giscus.inputPosition：「${String(inputPosition)}」`);
  }

  const lang = raw.lang?.trim() || defaultLang?.trim() || DEFAULT_GISCUS_LANG;

  return {
    repo,
    repoId: requireToken(raw.repoId, "giscus.repoId"),
    category: requireText(raw.category, "giscus.category"),
    categoryId: requireToken(raw.categoryId, "giscus.categoryId"),
    mapping,
    strict: raw.strict ?? false,
    reactionsEnabled: raw.reactionsEnabled ?? true,
    inputPosition,
    lang,
  };
}

function resolveRemark42(env: CommentsEnv): ResolvedCommentsConfig {
  const host = env.remark42Host?.trim().replace(/\/+$/, "") ?? "";
  const siteId = env.remark42SiteId?.trim() ?? "";
  if (!host || !siteId) return { provider: "none" };
  return { provider: "remark42", host, siteId };
}

/** 解析评论配置：显式 provider 优先；缺省时若 remark42 env 齐备则自动兼容启用 */
export function resolveCommentsConfig(
  input: CommentsConfig | undefined,
  env: CommentsEnv = {},
): ResolvedCommentsConfig {
  const explicit = input?.provider;
  if (explicit !== undefined && !COMMENT_PROVIDERS.includes(explicit)) {
    throw new Error(
      `[comments] 不支持的评论 provider：「${String(explicit)}」（可选：${COMMENT_PROVIDERS.join(" / ")}）`,
    );
  }

  const hasRemark42Env = Boolean(env.remark42Host?.trim() && env.remark42SiteId?.trim());
  const provider: CommentProvider = explicit ?? (hasRemark42Env ? "remark42" : "none");

  if (provider === "none") return { provider: "none" };
  if (provider === "remark42") return resolveRemark42(env);
  return { provider: "giscus", config: resolveGiscus(input?.giscus, env.defaultLang) };
}
