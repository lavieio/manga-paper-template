/**
 * 构建期处理正文外部链接：
 * - 只命中 `http(s)` 且不同源的 `<a>`；相对路径、`#` 锚点、`mailto:`、`tel:`、同源链接保持原样。
 * - 补齐 `target="_blank"`（保留作者手写 `target`）、合并去重 `rel` 加入 `noopener noreferrer`、
 *   追加 `external-link` 类（由 CSS `::after` 绘制轻量 `↗` 图标，不污染 `textContent`）。
 */

interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

export interface ExternalLinksOptions {
  /** 本站 origin（如 `https://blog.example.com`），同源链接不视作外链 */
  readonly siteOrigin?: string | null;
  /** 是否启用外链新窗口处理；默认 true */
  readonly enabled?: boolean;
}

const HTTP_LINK = /^https?:\/\//i;
const EXTERNAL_CLASS = "external-link";
const REQUIRED_RELS = ["noopener", "noreferrer"] as const;

function isExternalHref(href: string, siteOrigin: string | null): boolean {
  if (!HTTP_LINK.test(href)) return false;
  try {
    const targetOrigin = new URL(href).origin;
    return !siteOrigin || targetOrigin !== siteOrigin;
  } catch {
    return false;
  }
}

function mergeList(existing: unknown, additions: readonly string[]): string[] {
  const base = Array.isArray(existing)
    ? existing.map(String)
    : typeof existing === "string"
      ? existing.split(/\s+/).filter(Boolean)
      : [];
  return [...new Set([...base, ...additions])];
}

function applyExternalAttrs(props: Record<string, unknown>): void {
  if (props.target === undefined) props.target = "_blank";
  props.rel = mergeList(props.rel, REQUIRED_RELS);
  props.className = mergeList(props.className, [EXTERNAL_CLASS]);
}

function visit(node: HastNode, siteOrigin: string | null): void {
  const children = node.children;
  if (!children) return;
  for (const child of children) {
    if (child.tagName === "a" && child.properties) {
      const href = typeof child.properties.href === "string" ? child.properties.href.trim() : "";
      if (isExternalHref(href, siteOrigin)) applyExternalAttrs(child.properties);
    }
    visit(child, siteOrigin);
  }
}

export default function rehypeExternalLinks(options: ExternalLinksOptions = {}) {
  const enabled = options.enabled ?? true;
  const siteOrigin = options.siteOrigin ?? null;
  return (tree: HastNode): void => {
    if (!enabled) return;
    visit(tree, siteOrigin);
  };
}
