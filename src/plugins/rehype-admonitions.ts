/**
 * GitHub 风格提示块（Admonition）rehype 插件（零额外依赖）：
 * 支持 `[!NOTE]` / `[!TIP]` / `[!IMPORTANT]` / `[!WARNING]` / `[!CAUTION]` / `[!DANGER]`，
 * 可在标记行后追加自定义标题（例如 `> [!TIP] 小技巧`）。
 * 标题一律作为 HAST text 节点插入，杜绝 HTML 注入；内部 Markdown 嵌套原样保留。
 */

export type AdmonitionType = "note" | "tip" | "important" | "warning" | "caution";

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

interface AdmonitionMeta {
  readonly type: AdmonitionType;
  readonly defaultTitle: string;
  readonly iconPath: string;
}

const ADMONITION_META: Readonly<Record<string, AdmonitionMeta>> = {
  NOTE: {
    type: "note",
    defaultTitle: "备注",
    iconPath: "M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm.75 3.5a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM7.25 7h1.5v4.5h-1.5V7Z",
  },
  TIP: {
    type: "tip",
    defaultTitle: "提示",
    iconPath: "M8 1.2a4.8 4.8 0 0 0-3 8.55V11a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1V9.75A4.8 4.8 0 0 0 8 1.2ZM6.5 13h3v1.25h-3V13Z",
  },
  IMPORTANT: {
    type: "important",
    defaultTitle: "重要",
    iconPath: "M2.5 2h11a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1H6.8L3.5 14v-2.5H2.5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1Zm4.75 2.25v3.5h1.5v-3.5h-1.5Zm0 4.5v1.5h1.5v-1.5h-1.5Z",
  },
  WARNING: {
    type: "warning",
    defaultTitle: "注意",
    iconPath: "M8.87 1.8a1 1 0 0 0-1.74 0L1.14 12.5a1 1 0 0 0 .87 1.5h11.98a1 1 0 0 0 .87-1.5L8.87 1.8ZM7.25 5.5h1.5v4h-1.5v-4Zm0 5h1.5v1.5h-1.5v-1.5Z",
  },
  CAUTION: {
    type: "caution",
    defaultTitle: "警告",
    iconPath: "M5.3 1h5.4L15 5.3v5.4L10.7 15H5.3L1 10.7V5.3L5.3 1Zm1.95 3.5v4.5h1.5V4.5h-1.5Zm0 5.5v1.5h1.5V10h-1.5Z",
  },
  DANGER: {
    type: "caution",
    defaultTitle: "警告",
    iconPath: "M5.3 1h5.4L15 5.3v5.4L10.7 15H5.3L1 10.7V5.3L5.3 1Zm1.95 3.5v4.5h1.5V4.5h-1.5Zm0 5.5v1.5h1.5V10h-1.5Z",
  },
};

const MARKER_REGEX = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|DANGER)\](?:[ \t]+([^\r\n]+))?(?:\r?\n|$)/i;

function iconNode(iconPath: string): HastNode {
  return {
    type: "element",
    tagName: "span",
    properties: { className: ["admonition-icon"], "aria-hidden": "true" },
    children: [
      {
        type: "element",
        tagName: "svg",
        properties: { viewBox: "0 0 16 16", width: "16", height: "16", fill: "currentColor" },
        children: [{ type: "element", tagName: "path", properties: { d: iconPath }, children: [] }],
      },
    ],
  };
}

function firstElementChild(node: HastNode): { index: number; element: HastNode } | null {
  const children = node.children ?? [];
  for (let i = 0; i < children.length; i += 1) {
    if (children[i].type === "element") return { index: i, element: children[i] };
  }
  return null;
}

function parseFirstParagraph(paragraph: HastNode): { meta: AdmonitionMeta; title: string; rest: HastNode[] } | null {
  const children = paragraph.children ?? [];
  const first = children[0];
  if (!first || first.type !== "text" || typeof first.value !== "string") return null;

  const match = MARKER_REGEX.exec(first.value);
  if (!match) return null;
  const meta = ADMONITION_META[match[1].toUpperCase()];
  if (!meta) return null;

  const title = match[2]?.trim() || meta.defaultTitle;
  const remainder = first.value.slice(match[0].length);
  const rest = children.slice(1);
  if (rest[0]?.type === "element" && rest[0].tagName === "br" && !remainder) {
    rest.shift();
  }
  if (remainder) rest.unshift({ type: "text", value: remainder });
  return { meta, title, rest };
}

function transformBlockquote(node: HastNode): HastNode | null {
  if (node.tagName !== "blockquote") return null;
  const first = firstElementChild(node);
  if (!first || first.element.tagName !== "p") return null;

  const parsed = parseFirstParagraph(first.element);
  if (!parsed) return null;

  const bodyChildren: HastNode[] = [];
  if (parsed.rest.length > 0) {
    bodyChildren.push({ ...first.element, children: parsed.rest });
  }
  const allChildren = node.children ?? [];
  for (let i = first.index + 1; i < allChildren.length; i += 1) {
    bodyChildren.push(allChildren[i]);
  }

  return {
    type: "element",
    tagName: "aside",
    properties: {
      className: ["admonition", `admonition-${parsed.meta.type}`],
      role: "note",
      "aria-label": parsed.title,
    },
    children: [
      {
        type: "element",
        tagName: "div",
        properties: { className: ["admonition-title"] },
        children: [
          iconNode(parsed.meta.iconPath),
          {
            type: "element",
            tagName: "span",
            properties: { className: ["admonition-label"] },
            children: [{ type: "text", value: parsed.title }],
          },
        ],
      },
      ...(bodyChildren.length > 0
        ? [
            {
              type: "element",
              tagName: "div",
              properties: { className: ["admonition-body"] },
              children: bodyChildren,
            },
          ]
        : []),
    ],
  };
}

function walk(node: HastNode): void {
  const children = node.children;
  if (!children) return;
  for (let i = 0; i < children.length; i += 1) {
    const replaced = transformBlockquote(children[i]);
    if (replaced) {
      children[i] = replaced;
      walk(replaced);
      continue;
    }
    walk(children[i]);
  }
}

export default function rehypeAdmonitions() {
  return (tree: HastNode): void => {
    walk(tree);
  };
}
