/**
 * Mermaid 代码块转换插件（跑在 Shiki 之后、`rehypeCodeCopy` 之前）：
 * 将 `<pre><code class="language-mermaid">` 包装为 `.mermaid-block > pre.mermaid-source`，
 * 无 JS 或渲染失败时保留源码作为可读降级。
 */

interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

function classListOf(node: HastNode): string[] {
  const cls = node.properties?.className;
  if (Array.isArray(cls)) return cls.map(String);
  if (typeof cls === "string") return cls.split(/\s+/).filter(Boolean);
  return [];
}

function isMermaidPre(node: HastNode): boolean {
  if (node.tagName !== "pre") return false;
  const code = (node.children ?? []).find((child) => child.tagName === "code");
  if (!code) return false;
  const classes = classListOf(code);
  return classes.includes("language-mermaid") || classes.includes("lang-mermaid");
}

function transform(node: HastNode): void {
  const children = node.children;
  if (!children) return;
  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (isMermaidPre(child)) {
      const classes = classListOf(child);
      if (!classes.includes("mermaid-source")) classes.push("mermaid-source");
      child.properties = { ...(child.properties ?? {}), className: classes };
      children[i] = {
        type: "element",
        tagName: "div",
        properties: { className: ["mermaid-block"], "data-mermaid": "" },
        children: [child],
      };
      continue;
    }
    transform(child);
  }
}

export default function rehypeMermaid() {
  return (tree: HastNode): void => {
    transform(tree);
  };
}
