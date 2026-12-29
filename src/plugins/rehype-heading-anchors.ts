/**
 * 构建期给带 id 的 h2 / h3 / h4 追加可聚焦的 `#` 锚点链接。
 *
 * - 符号 `#` 与复制成功态 `✓` 由 CSS `::before` 绘制，避免污染 `heading.textContent`、
 *   私密文章客户端 TOC 与 Pagefind 摘要。
 * - 命中条件只看 `h2` / `h3` / `h4` 且存在非空 `properties.id`。
 */

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const HEADING_TAGS = new Set(["h2", "h3", "h4"]);
const ANCHOR_CLASS = "heading-anchor";

function plainText(node: HastNode): string {
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(plainText).join("");
}

function hasAnchor(node: HastNode): boolean {
  return (node.children ?? []).some((child) => {
    const classes = child.properties?.className;
    return Array.isArray(classes) && classes.includes(ANCHOR_CLASS);
  });
}

function createAnchor(id: string, text: string): HastNode {
  const hash = `#${id}`;
  const label = text ? `复制「${text}」小节链接` : "复制小节链接";
  return {
    type: "element",
    tagName: "a",
    properties: {
      className: [ANCHOR_CLASS],
      href: hash,
      "aria-label": label,
      "data-heading-anchor": hash,
    },
    children: [],
  };
}

function visit(node: HastNode): void {
  const children = node.children;
  if (!children) return;
  for (const child of children) {
    const id = typeof child.properties?.id === "string" ? child.properties.id.trim() : "";
    if (child.tagName && HEADING_TAGS.has(child.tagName) && id && !hasAnchor(child)) {
      const labelText = plainText(child).trim();
      child.children = [...(child.children ?? []), createAnchor(id, labelText)];
      continue;
    }
    visit(child);
  }
}

export default function rehypeHeadingAnchors() {
  return (tree: HastNode): void => {
    visit(tree);
  };
}
