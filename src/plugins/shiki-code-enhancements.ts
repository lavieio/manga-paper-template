/**
 * Shiki 代码块增强 transformer（零额外依赖）：
 * - `title="src/foo.ts"` / `title='src/foo.ts'`：写入 `data-title`，由 `rehype-code-copy` 渲染为转义文本标题栏
 * - `{2,4-6}`：行高亮（给对应 `.line` 加 `.highlighted`）
 * - `// [!code ++]`、`// [!code --]`（兼容 `#`、块注释、HTML 注释）：diff 标记并剥离注释指令
 * - `showLineNumbers` / `lineNumbers` 或全局 `defaultLineNumbers`：开启 CSS 计数器行号
 *
 * 所有状态按 transformer 上下文对象保存在 `WeakMap` 中，不依赖全局可变状态。
 */

export type DiffKind = "add" | "remove";

export interface CodeMeta {
  readonly title: string | null;
  readonly highlightedLines: ReadonlySet<number>;
  readonly showLineNumbers: boolean;
}

export interface StrippedDiffResult {
  readonly code: string;
  readonly diffs: ReadonlyMap<number, DiffKind>;
}

interface HastElement {
  type: string;
  tagName: string;
  properties: Record<string, unknown>;
}

interface TransformerContext {
  readonly options: {
    readonly meta?: {
      readonly __raw?: string;
    };
  };
}

interface CodeTransformer {
  readonly name: string;
  preprocess(this: TransformerContext, code: string): string;
  pre(this: TransformerContext, node: HastElement): void;
  line(this: TransformerContext, node: HastElement, lineNumber: number): void;
}

const MAX_TITLE_LENGTH = 160;
const TITLE_DOUBLE = /\btitle="([^"]*)"/;
const TITLE_SINGLE = /\btitle='([^']*)'/;
const LINE_RANGE_BLOCK = /\{([\d,\s-]+)\}/;
const LINE_NUMBERS_FLAG = /\b(?:showLineNumbers|lineNumbers)\b/;
const DIFF_PATTERNS: readonly { readonly regex: RegExp; readonly kind: DiffKind }[] = [
  { regex: /[ \t]*(?:\/\/|#)[ \t]*\[!code \+\+\][ \t]*$/, kind: "add" },
  { regex: /[ \t]*(?:\/\/|#)[ \t]*\[!code --\][ \t]*$/, kind: "remove" },
  { regex: /[ \t]*\/\*[ \t]*\[!code \+\+\][ \t]*\*\/[ \t]*$/, kind: "add" },
  { regex: /[ \t]*\/\*[ \t]*\[!code --\][ \t]*\*\/[ \t]*$/, kind: "remove" },
  { regex: /[ \t]*<!--[ \t]*\[!code \+\+\][ \t]*-->[ \t]*$/, kind: "add" },
  { regex: /[ \t]*<!--[ \t]*\[!code --\][ \t]*-->[ \t]*$/, kind: "remove" },
];

export function parseLineRanges(spec: string): Set<number> {
  const lines = new Set<number>();
  for (const rawPart of spec.split(",")) {
    const part = rawPart.trim();
    if (!part) continue;
    const range = part.match(/^(\d+)\s*-\s*(\d+)$/);
    if (range) {
      const start = Number.parseInt(range[1], 10);
      const end = Number.parseInt(range[2], 10);
      const [lo, hi] = start <= end ? [start, end] : [end, start];
      for (let num = Math.max(1, lo); num <= hi; num += 1) lines.add(num);
      continue;
    }
    const single = part.match(/^(\d+)$/);
    if (!single) continue;
    const num = Number.parseInt(single[1], 10);
    if (num >= 1) lines.add(num);
  }
  return lines;
}

export function parseCodeMeta(rawMeta: string | undefined): CodeMeta {
  const raw = rawMeta?.trim() ?? "";
  if (!raw) {
    return { title: null, highlightedLines: new Set(), showLineNumbers: false };
  }
  const titleMatch = TITLE_DOUBLE.exec(raw) ?? TITLE_SINGLE.exec(raw);
  const titleText = titleMatch?.[1].trim() ?? "";
  const title = titleText ? titleText.slice(0, MAX_TITLE_LENGTH) : null;
  const rangeMatch = LINE_RANGE_BLOCK.exec(raw);
  const highlightedLines = rangeMatch ? parseLineRanges(rangeMatch[1]) : new Set<number>();
  const showLineNumbers = LINE_NUMBERS_FLAG.test(raw);
  return { title, highlightedLines, showLineNumbers };
}

export function stripDiffMarkers(code: string): StrippedDiffResult {
  const diffs = new Map<number, DiffKind>();
  const lines = code.split(/\r?\n/);
  const cleaned = lines.map((line, idx) => {
    for (const pattern of DIFF_PATTERNS) {
      if (!pattern.regex.test(line)) continue;
      diffs.set(idx + 1, pattern.kind);
      return line.replace(pattern.regex, "");
    }
    return line;
  });
  return { code: cleaned.join("\n"), diffs };
}

function addClasses(node: HastElement, ...names: string[]): void {
  const current = node.properties.className;
  const list = Array.isArray(current)
    ? current.map(String)
    : typeof current === "string"
      ? current.split(/\s+/).filter(Boolean)
      : [];
  for (const name of names) {
    if (!list.includes(name)) list.push(name);
  }
  node.properties.className = list;
}

interface TransformState {
  readonly meta: CodeMeta;
  readonly diffs: ReadonlyMap<number, DiffKind>;
}

export interface CodeEnhancementOptions {
  readonly defaultLineNumbers?: boolean;
}

export function createCodeEnhancementTransformer(
  options: CodeEnhancementOptions = {},
): CodeTransformer {
  const defaultLineNumbers = Boolean(options.defaultLineNumbers);
  const states = new WeakMap<object, TransformState>();

  return {
    name: "mangapaper:code-enhancements",
    preprocess(code) {
      const meta = parseCodeMeta(this.options.meta?.__raw);
      const stripped = stripDiffMarkers(code);
      states.set(this, { meta, diffs: stripped.diffs });
      return stripped.code;
    },
    pre(node) {
      const state = states.get(this);
      const meta = state?.meta ?? parseCodeMeta(this.options.meta?.__raw);
      if (meta.title) node.properties["data-title"] = meta.title;
      if (meta.showLineNumbers || defaultLineNumbers) {
        node.properties["data-line-numbers"] = "true";
      }
      if (meta.highlightedLines.size > 0) addClasses(node, "has-highlighted");
      if (state && state.diffs.size > 0) addClasses(node, "has-diff");
    },
    line(node, lineNumber) {
      const state = states.get(this);
      if (!state) return;
      if (state.meta.highlightedLines.has(lineNumber)) addClasses(node, "highlighted");
      const diffKind = state.diffs.get(lineNumber);
      if (diffKind) addClasses(node, "diff", diffKind);
    },
  };
}
