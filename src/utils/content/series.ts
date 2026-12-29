import type { BlogPost, DatedPost } from "./posts.ts";

/** 系列名称（去掉首尾空白；未设置返回 null） */
export function getSeries(post: BlogPost): string | null {
  const value = post.data.series?.trim();
  return value ? value : null;
}

function slugOf(post: DatedPost): string {
  return post.id.split("/").pop() ?? post.id;
}

export interface SeriesSummary {
  readonly name: string;
  readonly count: number;
  /** 按阅读顺序排列的系列文章 */
  readonly posts: readonly DatedPost[];
  /** 阅读顺序第一篇 */
  readonly first: DatedPost;
  /** 发布日期最新的一篇（同日期取阅读顺序靠后者） */
  readonly latest: DatedPost;
}

export interface SeriesContext {
  readonly name: string;
  readonly posts: readonly DatedPost[];
  readonly index: number;
  readonly total: number;
  readonly prev: DatedPost | null;
  readonly next: DatedPost | null;
}

/**
 * 系列内排序：
 * 1. 均有 seriesOrder → 按 seriesOrder 升序；
 * 2. 仅一方有 seriesOrder → 有 order 的排在前面；
 * 3. 均无或相等 → 按发布日期升序（从第一篇读到最新篇），同日期按 slug 兜底。
 */
export function compareSeriesPosts(a: DatedPost, b: DatedPost): number {
  const orderA = a.data.seriesOrder;
  const orderB = b.data.seriesOrder;

  if (orderA !== undefined && orderB !== undefined && orderA !== orderB) {
    return orderA - orderB;
  }
  if (orderA !== undefined && orderB === undefined) return -1;
  if (orderA === undefined && orderB !== undefined) return 1;

  const dateDiff = a.data.date.getTime() - b.data.date.getTime();
  if (dateDiff !== 0) return dateDiff;

  return slugOf(a).localeCompare(slugOf(b));
}

function findLatestPost(ordered: readonly DatedPost[]): DatedPost {
  let latest = ordered[0];
  for (let i = 1; i < ordered.length; i += 1) {
    const candidate = ordered[i];
    if (candidate.data.date.getTime() >= latest.data.date.getTime()) {
      latest = candidate;
    }
  }
  return latest;
}

/** 系列汇总：按文章数倒序，同数量按中文名称排序 */
export function summarizeSeries(posts: readonly DatedPost[]): readonly SeriesSummary[] {
  const groups = new Map<string, DatedPost[]>();
  for (const post of posts) {
    const name = getSeries(post);
    if (!name) continue;
    const group = groups.get(name);
    if (group) group.push(post);
    else groups.set(name, [post]);
  }

  return [...groups.entries()]
    .map(([name, items]) => {
      const ordered = [...items].sort(compareSeriesPosts);
      return {
        name,
        count: ordered.length,
        posts: ordered,
        first: ordered[0],
        latest: findLatestPost(ordered),
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh-Hans-CN"));
}

/** 获取文章在所属系列中的上下文（目录、当前位置、上下篇）；非系列返回 null */
export function getSeriesContext(
  posts: readonly DatedPost[],
  current: DatedPost,
): SeriesContext | null {
  const name = getSeries(current);
  if (!name) return null;

  const ordered = posts
    .filter((post) => getSeries(post) === name)
    .sort(compareSeriesPosts);
  const index = ordered.findIndex((post) => post.id === current.id);
  if (index < 0) return null;

  return {
    name,
    posts: ordered,
    index,
    total: ordered.length,
    prev: ordered[index - 1] ?? null,
    next: ordered[index + 1] ?? null,
  };
}
