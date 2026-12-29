/**
 * 旧链接 alias → 301 重定向规则（纯逻辑，无 Astro 运行时依赖）。
 * 供 src/utils/content/posts.ts、src/plugins/private-slugs.ts、部署脚本与单测共用。
 */

export interface RedirectRule {
  readonly source: string;
  readonly destination: string;
  readonly status: 301;
}

export interface AliasEntry {
  readonly id: string;
  readonly canonicalPath: string;
  readonly aliases: readonly string[];
}

function encodePathSegments(path: string): string {
  const parts = path.split("/").filter(Boolean);
  const encoded = parts.map((segment) => {
    let decoded = segment;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      /* 保留原值 */
    }
    return encodeURIComponent(decoded);
  });
  return `/${encoded.join("/")}${encoded.length > 0 ? "/" : ""}`;
}

/**
 * 归一 alias 路径：
 * - 裸 slug（如 `old-post`）→ `/posts/old-post/`
 * - 绝对路径（如 `/blog/old-post`）→ `/blog/old-post/`（各段 URL 编码）
 */
export function normalizeAliasPath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("[alias] alias 不能为空");
  if (/\s/.test(trimmed)) throw new Error(`[alias] alias 不能包含空白字符：「${trimmed}」`);
  if (trimmed.includes("?") || trimmed.includes("#") || trimmed.includes("..")) {
    throw new Error(`[alias] alias 含非法字符（? / # / ..）：「${trimmed}」`);
  }
  if (trimmed.startsWith("//")) {
    throw new Error(`[alias] alias 不能以 // 开头：「${trimmed}」`);
  }

  if (!trimmed.startsWith("/")) {
    if (trimmed.includes("/") || trimmed.includes("\\")) {
      throw new Error(`[alias] 相对 alias 不能包含斜杠：「${trimmed}」`);
    }
    return `/posts/${encodeURIComponent(trimmed)}/`;
  }
  return encodePathSegments(trimmed);
}

/** 校验并生成全部 301 重定向规则（拦自指、与规范地址撞车、跨文章重复） */
export function buildAliasRedirects(entries: readonly AliasEntry[]): RedirectRule[] {
  const canonicals = new Map<string, string>();
  for (const entry of entries) {
    canonicals.set(entry.canonicalPath, entry.id);
  }

  const seen = new Map<string, string>();
  const rules: RedirectRule[] = [];

  for (const entry of entries) {
    for (const rawAlias of entry.aliases) {
      const source = normalizeAliasPath(rawAlias);
      if (source === entry.canonicalPath) {
        throw new Error(`[alias] 文章 "${entry.id}" 的 alias "${rawAlias}" 指向了自身`);
      }
      const conflictCanonical = canonicals.get(source);
      if (conflictCanonical) {
        throw new Error(
          `[alias] 文章 "${entry.id}" 的 alias "${rawAlias}" 与文章 "${conflictCanonical}" 的 URL 冲突`,
        );
      }
      const prev = seen.get(source);
      if (prev) {
        throw new Error(`[alias] alias "${rawAlias}" 在 "${prev}" 与 "${entry.id}" 之间重复`);
      }
      seen.set(source, entry.id);
      rules.push({ source, destination: entry.canonicalPath, status: 301 });
    }
  }
  return rules;
}
