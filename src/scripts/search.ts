/**
 * Pagefind 搜索客户端逻辑：
 * - 支持 `?q=` / `?cat=` URL 双向同步（刷新、分享链接可复现）
 * - 支持按分类 chips 筛选（Pagefind filters）
 * - 支持 localStorage 最近搜索历史与清空按钮
 * - 安全红线：查询词 / 历史 / 状态提示一律走 DOM 文本节点，摘要只白名单 `<mark>`
 * - 不自动聚焦输入框（移动端不主动弹键盘，且满足 search-probe 约束）
 */
import { categoryColor, isStickerColor } from "../utils/content/category";
import {
  buildSearchUrl,
  parseSearchParams,
  pushSearchHistory,
} from "../utils/content/search";

const DEBOUNCE_MS = 300;
const MAX_RESULTS = 20;
const HISTORY_KEY = "mangapaper:search-history";
const DEFAULT_TIP = "支持标题与全文检索；按 / 或 Ctrl/⌘ + K 可快速唤起。";
const MARKED = /<mark[^>]*>([\s\S]*?)<\/mark>/gi;

interface PagefindResultData {
  url: string;
  excerpt: string;
  meta: { title?: string; category?: string; color?: string };
}

interface PagefindModule {
  options: (opts: { excerptLength?: number }) => Promise<void>;
  search: (
    query: string | null,
    opts?: { filters?: Record<string, string | string[]> },
  ) => Promise<{ results: { data: () => Promise<PagefindResultData> }[] }>;
}

interface Elements {
  input: HTMLInputElement;
  clearBtn: HTMLButtonElement;
  resultsEl: HTMLElement;
  stateEl: HTMLElement;
  tipEl: HTMLElement;
  historyEl: HTMLElement;
  chips: HTMLButtonElement[];
}

function queryElements(): Elements | null {
  const input = document.querySelector<HTMLInputElement>("[data-search-input]");
  const clearBtn = document.querySelector<HTMLButtonElement>("[data-search-clear]");
  const resultsEl = document.querySelector<HTMLElement>("[data-results]");
  const stateEl = document.querySelector<HTMLElement>("[data-state]");
  const tipEl = document.querySelector<HTMLElement>("[data-search-tip]");
  const historyEl = document.querySelector<HTMLElement>("[data-search-history]");
  if (!input || !clearBtn || !resultsEl || !stateEl || !tipEl || !historyEl) return null;
  const chips = [...document.querySelectorAll<HTMLButtonElement>("[data-filter-category]")];
  return { input, clearBtn, resultsEl, stateEl, tipEl, historyEl, chips };
}

function readHistory(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? "[]") as unknown;
    return Array.isArray(raw) ? raw.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function writeHistory(items: readonly string[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(items));
  } catch {
    /* 忽略无痕模式等存储异常 */
  }
}

function bold(text: string): HTMLElement {
  const el = document.createElement("b");
  el.textContent = text;
  return el;
}

function excerptNodes(html: string): DocumentFragment {
  const fragment = document.createDocumentFragment();
  let last = 0;
  for (const match of html.matchAll(MARKED)) {
    fragment.append(document.createTextNode(html.slice(last, match.index)));
    const mark = document.createElement("mark");
    mark.textContent = match[1];
    fragment.append(mark);
    last = match.index + match[0].length;
  }
  fragment.append(document.createTextNode(html.slice(last)));
  return fragment;
}

function hitCard(item: PagefindResultData): HTMLElement {
  const card = document.createElement("a");
  card.className = "hit";
  card.href = item.url;

  const head = document.createElement("div");
  head.className = "head";
  const category = item.meta.category ?? "";
  if (category) {
    const sticker = document.createElement("span");
    const color = isStickerColor(item.meta.color) ? item.meta.color : categoryColor(category);
    sticker.className = `sticker ${color}`;
    sticker.textContent = category;
    head.append(sticker);
  }
  const title = document.createElement("h2");
  title.textContent = item.meta.title ?? item.url;
  head.append(title);

  const snippet = document.createElement("p");
  snippet.className = "snip";
  snippet.append(excerptNodes(item.excerpt));

  card.append(head, snippet);
  return card;
}

export function initSearchPage(): void {
  const els = queryElements();
  if (!els) return;

  let pagefind: PagefindModule | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let activeCategory = "";

  const say = (...segments: (string | Node)[]) => {
    els.stateEl.replaceChildren(...segments);
    els.stateEl.hidden = false;
  };

  const syncChips = () => {
    for (const chip of els.chips) {
      const active = (chip.dataset.filterCategory ?? "") === activeCategory;
      chip.classList.toggle("is-active", active);
      chip.setAttribute("aria-pressed", String(active));
    }
  };

  const syncUrl = (query: string) => {
    const next = buildSearchUrl(window.location.pathname, { query, category: activeCategory });
    if (`${window.location.pathname}${window.location.search}` !== next) {
      window.history.replaceState(null, "", next);
    }
  };

  const renderHistory = () => {
    const items = readHistory();
    if (items.length === 0 || els.input.value.trim() || activeCategory) {
      els.historyEl.hidden = true;
      els.historyEl.replaceChildren();
      return;
    }
    const label = document.createElement("span");
    label.className = "history-lbl";
    label.textContent = "最近搜索：";
    const buttons = items.map((term) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "history-chip";
      btn.textContent = term;
      btn.addEventListener("click", () => {
        els.input.value = term;
        els.clearBtn.hidden = false;
        void runSearch(term, true);
      });
      return btn;
    });
    const clearAll = document.createElement("button");
    clearAll.type = "button";
    clearAll.className = "history-clear";
    clearAll.textContent = "清空历史";
    clearAll.addEventListener("click", () => {
      writeHistory([]);
      renderHistory();
    });
    els.historyEl.replaceChildren(label, ...buttons, clearAll);
    els.historyEl.hidden = false;
  };

  const loadPagefind = async (): Promise<PagefindModule | null> => {
    if (pagefind) return pagefind;
    try {
      const mod = (await import(
        /* @vite-ignore */ "/pagefind/pagefind.js"
      )) as unknown as PagefindModule;
      await mod.options({ excerptLength: 28 });
      pagefind = mod;
      return mod;
    } catch {
      say(
        "搜索索引未生成——请先运行 ",
        bold("npm run build"),
        "（Pagefind 索引在构建后产出，dev 模式不包含）。",
      );
      return null;
    }
  };

  const renderResults = (items: PagefindResultData[], query: string, total: number) => {
    if (items.length === 0) {
      els.resultsEl.hidden = true;
      if (query && activeCategory) {
        say("在「", bold(activeCategory), "」中没有命中「", bold(query), "」——换个词或取消筛选试试？");
      } else if (query) {
        say("没有命中「", bold(query), "」——换个词试试？");
      } else {
        say("「", bold(activeCategory), "」下暂无搜索结果。");
      }
      els.tipEl.textContent = "命中 0 篇";
      return;
    }
    els.stateEl.hidden = true;
    els.resultsEl.replaceChildren(...items.map(hitCard));
    els.resultsEl.hidden = false;
    els.tipEl.textContent =
      total > items.length ? `命中 ${total} 篇（显示前 ${items.length} 篇）` : `命中 ${total} 篇`;
  };

  const runSearch = async (rawQuery: string, saveHistory = false) => {
    const query = rawQuery.trim();
    els.clearBtn.hidden = rawQuery.length === 0;
    syncUrl(query);

    if (!query && !activeCategory) {
      els.resultsEl.hidden = true;
      els.stateEl.hidden = true;
      els.tipEl.textContent = DEFAULT_TIP;
      renderHistory();
      return;
    }

    els.historyEl.hidden = true;
    const mod = await loadPagefind();
    if (!mod) return;

    const filters = activeCategory ? { category: activeCategory } : undefined;
    const { results } = await mod.search(query || null, filters ? { filters } : undefined);
    const items = await Promise.all(results.slice(0, MAX_RESULTS).map((r) => r.data()));
    renderResults(items, query, results.length);

    if (saveHistory && query) {
      writeHistory(pushSearchHistory(readHistory(), query));
    }
  };

  els.input.addEventListener("input", () => {
    els.clearBtn.hidden = els.input.value.length === 0;
    clearTimeout(timer);
    timer = setTimeout(() => void runSearch(els.input.value), DEBOUNCE_MS);
  });

  els.input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      clearTimeout(timer);
      void runSearch(els.input.value, true);
    }
  });

  els.clearBtn.addEventListener("click", () => {
    els.input.value = "";
    els.clearBtn.hidden = true;
    clearTimeout(timer);
    void runSearch("");
    els.input.focus();
  });

  for (const chip of els.chips) {
    chip.addEventListener("click", () => {
      const next = chip.dataset.filterCategory ?? "";
      activeCategory = next === activeCategory ? "" : next;
      syncChips();
      clearTimeout(timer);
      void runSearch(els.input.value, Boolean(els.input.value.trim()));
    });
  }

  // 初始化：读取 ?q= / ?cat=（不自动聚焦输入框）
  const initial = parseSearchParams(window.location.search);
  activeCategory = initial.category;
  syncChips();
  if (initial.query) els.input.value = initial.query;
  els.clearBtn.hidden = els.input.value.length === 0;
  if (initial.query || initial.category) void runSearch(initial.query);
  else renderHistory();
}
