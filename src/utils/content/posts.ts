import { getCollection, type CollectionEntry } from "astro:content";
import { buildAliasRedirects } from "./aliases.ts";
import { getSeries } from "./series.ts";

export { getSeries };

export type BlogPost = CollectionEntry<"blog">;

/** 发布时间倒序后，date 一定存在的文章类型 */
export type DatedPost = BlogPost & { data: BlogPost["data"] & { date: Date } };

/**
 * slug = frontmatter 显式 slug ?? 文件名主体（不含目录与扩展名）。
 * 目录只作组织用途，不进 URL，因此全站 slug 必须唯一、合规。
 */
export function getPostSlug(post: BlogPost): string {
  const custom = post.data.slug?.trim();
  if (custom) return custom;
  return post.id.split("/").pop() ?? post.id;
}

/** 分类 = frontmatter 显式值 ?? 文章所在一级子目录名 */
export function getCategory(post: BlogPost): string {
  const dir = post.id.split("/");
  return post.data.category ?? (dir.length > 1 ? dir[0] : "");
}

/** 纯数字 slug 会与 /posts/[page] 分页路由撞车；特殊字符会破坏路由 */
const SLUG_FORBIDDEN = /^\d+$|[\\/?#]/;
const TAXONOMY_FORBIDDEN = /[/?#]/;

let printedCategories = false;

/** 校验可选的系列元数据：禁空白、禁路由特殊字符、seriesOrder 必须配套 series */
function assertValidSeries(post: BlogPost): void {
  const rawSeries = post.data.series;
  if (rawSeries !== undefined) {
    const series = rawSeries.trim();
    if (!series) {
      throw new Error(`[content] 文章 "${post.id}" 的 series 不能为空白`);
    }
    if (TAXONOMY_FORBIDDEN.test(series)) {
      throw new Error(`[content] 文章 "${post.id}" 的系列 "${series}" 含非法字符 / ? #`);
    }
  }
  if (post.data.seriesOrder !== undefined && !rawSeries?.trim()) {
    throw new Error(`[content] 文章 "${post.id}" 设置了 seriesOrder 但未填写 series`);
  }
}

/** 构建期硬校验：任何违规直接抛错中止构建 */
function assertValidPost(post: BlogPost): void {
  const slug = getPostSlug(post);
  if (SLUG_FORBIDDEN.test(slug)) {
    throw new Error(
      `[content] 文章 "${post.id}" 的 slug "${slug}" 非法：纯数字会与分页路由冲突，且不允许包含 / \\ ? #`,
    );
  }
  const category = getCategory(post);
  if (!category) {
    throw new Error(
      `[content] 文章 "${post.id}" 缺少分类：根目录文章必须写 category，或移入一级子目录`,
    );
  }
  if (TAXONOMY_FORBIDDEN.test(category)) {
    throw new Error(`[content] 文章 "${post.id}" 的分类 "${category}" 含非法字符 / ? #`);
  }
  for (const tag of post.data.tags) {
    if (TAXONOMY_FORBIDDEN.test(tag)) {
      throw new Error(`[content] 文章 "${post.id}" 的标签 "${tag}" 含非法字符 / ? #`);
    }
  }
  assertValidSeries(post);
}

/** 同一 slug 出现在不同文章会造成 URL 冲突；同时校验公开文章 aliases */
function assertUniqueSlugs(posts: BlogPost[]): void {
  const seen = new Map<string, string>();
  for (const post of posts) {
    const slug = getPostSlug(post);
    const prev = seen.get(slug);
    if (prev) {
      throw new Error(`[content] slug 冲突："${prev}" 与 "${post.id}" 会生成相同 URL /posts/${slug}`);
    }
    seen.set(slug, post.id);
  }
  const aliasEntries = posts
    .filter((post) => !post.data.private && !post.data.draft)
    .map((post) => ({
      id: post.id,
      canonicalPath: postUrl(post),
      aliases: post.data.aliases,
    }));
  buildAliasRedirects(aliasEntries);
}

/**
 * 文章缺 date 时的构建/开发期兜底：用当前日期填充并发出警告。
 * 生产构建只对已发布文章执行；草稿只在开发环境走到这里。
 * 正常流程下 date 由钩子注入，警告只会出现在「写完还没提交」的预览期。
 */
function fillMissingDate(post: BlogPost): DatedPost {
  if (post.data.date) return post as DatedPost;
  console.warn(`[content] "${post.id}" 缺少 date，构建期用当前日期兜底（提交后由钩子注入）`);
  return { ...post, data: { ...post.data, date: new Date() } };
}

/** 首次构建时打印 distinct category 清单，笔误一眼可见 */
function printDistinctCategories(posts: BlogPost[]): void {
  if (printedCategories) return;
  printedCategories = true;
  const categories = [...new Set(posts.map(getCategory))].sort();
  console.log(`[content] distinct categories: ${categories.join(" / ")}`);
}

/**
 * 唯一的「已发布文章」入口：默认排除 draft；开发环境保留草稿，便于本地预览。
 * 列表/归档/标签/分类/RSS/OG 一律走这里。
 * 私密文章默认排除；仅详情页路由需要时用 { includePrivate: true } 取全量。
 */
export interface PublishedPostOptions {
  /** 详情页路由取全量时包含私密文章；默认 false */
  includePrivate?: boolean;
  /**
   * 开发环境是否包含草稿；默认 true。生产构建始终排除。
   * 传 false 可在 dev 中临时关闭草稿预览（测试用）。
   */
  includeDrafts?: boolean;
}

export async function getPublishedPosts(
  options: PublishedPostOptions = {},
): Promise<DatedPost[]> {
  const includeDrafts = import.meta.env.DEV && options.includeDrafts !== false;
  const all = await getCollection("blog");
  all.forEach(assertValidPost);
  assertUniqueSlugs(all);
  const published = all
    .filter((p) => (includeDrafts || !p.data.draft) && (options.includePrivate || !p.data.private))
    .map(fillMissingDate);
  printDistinctCategories(published);
  return published.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** 全部私密文章（不含草稿），按发布时间倒序——供 /private 加密入口页使用 */
export async function getPrivatePosts(): Promise<DatedPost[]> {
  const all = await getCollection("blog");
  all.forEach(assertValidPost);
  assertUniqueSlugs(all);
  return all
    .filter((p) => p.data.private && !p.data.draft)
    .map(fillMissingDate)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

/** tag/category 进入 URL 的唯一编码方式 */
export function toUrlSegment(value: string): string {
  return encodeURIComponent(value);
}

/*
 * 站内地址一律带尾斜杠：产物里每个页面都是 `<path>/index.html`，sitemap 也是这个形状。
 * 两个平台（Cloudflare Pages 默认、Vercel 的 trailingSlash: true）都以此为准，站内就不产生跳转。
 * 分页页面的地址 = 第 1 页地址 + 编号 + "/"，所以这几个构造函数返回的都以 "/" 结尾。
 */

/** 文章详情地址 */
export function postUrl(post: BlogPost): string {
  return `/posts/${getPostSlug(post)}/`;
}

/** 分类页第 1 页的地址（第 2 页起 `<base>N/`） */
export function categoryUrl(category: string): string {
  return `/category/${toUrlSegment(category)}/`;
}

/** 标签页第 1 页的地址（第 2 页起 `<base>N/`） */
export function tagUrl(tag: string): string {
  return `/tags/${toUrlSegment(tag)}/`;
}

/** 系列页第 1 页的地址（第 2 页起 `<base>N/`） */
export function seriesUrl(series: string): string {
  return `/series/${toUrlSegment(series)}/`;
}

export interface SiteStats {
  posts: number;
  categories: number;
  tags: number;
}

/** 全站统计（首页统计条与关于页共用）：文章 / 分类 / 标签数 */
export function siteStats(posts: DatedPost[]): SiteStats {
  return {
    posts: posts.length,
    categories: new Set(posts.map(getCategory)).size,
    tags: new Set(posts.flatMap((post) => post.data.tags)).size,
  };
}
