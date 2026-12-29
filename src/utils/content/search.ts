/**
 * 搜索页 URL 参数与最近搜索历史的纯逻辑（零 DOM / Astro 依赖）。
 */

export const MAX_SEARCH_HISTORY = 6;
const QUERY_PARAM = "q";
const CATEGORY_PARAM = "cat";

export interface SearchState {
  readonly query: string;
  readonly category: string;
}

export function parseSearchParams(search: string): SearchState {
  const params = new URLSearchParams(search);
  return {
    query: params.get(QUERY_PARAM)?.trim() ?? "",
    category: params.get(CATEGORY_PARAM)?.trim() ?? "",
  };
}

export function buildSearchUrl(pathname: string, state: SearchState): string {
  const params = new URLSearchParams();
  const query = state.query.trim();
  const category = state.category.trim();
  if (query) params.set(QUERY_PARAM, query);
  if (category) params.set(CATEGORY_PARAM, category);
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function pushSearchHistory(history: readonly string[], query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return [...history];
  return [trimmed, ...history.filter((item) => item !== trimmed)].slice(0, MAX_SEARCH_HISTORY);
}
