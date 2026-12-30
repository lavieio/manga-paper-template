import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { buildAliasRedirects, type AliasEntry, type RedirectRule } from "../utils/content/aliases.ts";

/**
 * 构建配置期/验收脚本扫描内容目录，收集私密/草稿文章、lastmod 与 alias 301 重定向。
 * sitemap 与部署脚本拿不到 Astro 内容集合，因此在 config / 构建脚本阶段直接读文件。
 */
const CONTENT_DIR = "src/content/blog";

export interface HiddenPost {
  slug: string;
  title: string;
  description: string;
  isPrivate: boolean;
  isDraft: boolean;
}

const POST_EXT = /\.(?:md|mdx)$/i;

function walkMarkdown(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walkMarkdown(full));
    else if (POST_EXT.test(entry)) out.push(full);
  }
  return out;
}

function frontmatterOf(file: string): string | null {
  const match = readFileSync(file, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return match ? match[1] : null;
}

function unquote(value: string): string {
  return value.trim().replace(/^["']|["']$/g, "");
}

function field(frontmatter: string, name: string): string {
  const match = frontmatter.match(new RegExp(`^${name}:\\s*(.+)$`, "m"));
  return match ? unquote(match[1]) : "";
}

function slugOf(file: string, frontmatter: string): string {
  const custom = field(frontmatter, "slug");
  if (custom) return custom;
  return file.split(/[\\/]/).pop()!.replace(POST_EXT, "");
}

function listField(frontmatter: string, name: string): string[] {
  const inline = frontmatter.match(new RegExp(`^${name}:\\s*\\[(.*)\\]\\s*$`, "m"));
  if (inline) {
    return inline[1]
      .split(",")
      .map(unquote)
      .filter(Boolean);
  }
  const blockMatch = frontmatter.match(new RegExp(`^${name}:\\s*\\r?\\n((?:[ \\t]+-.*\\r?\\n?)+)`, "m"));
  if (!blockMatch) return [];
  return blockMatch[1]
    .split(/\r?\n/)
    .map((line) => line.replace(/^[ \t]+-\s*/, ""))
    .map(unquote)
    .filter(Boolean);
}

/** 所有 private: true 或 draft: true 的文章（含标题/摘要，供产物断言使用） */
export function collectHiddenPosts(contentDir: string = CONTENT_DIR): HiddenPost[] {
  const posts: HiddenPost[] = [];
  for (const file of walkMarkdown(contentDir)) {
    const frontmatter = frontmatterOf(file);
    if (!frontmatter) continue;
    const isPrivate = /^private:\s*true\s*$/m.test(frontmatter);
    const isDraft = /^draft:\s*true\s*$/m.test(frontmatter);
    if (!isPrivate && !isDraft) continue;
    posts.push({
      slug: slugOf(file, frontmatter),
      title: field(frontmatter, "title"),
      description: field(frontmatter, "description"),
      isPrivate,
      isDraft,
    });
  }
  return posts;
}

/** 仅 slug 列表（sitemap filter 用） */
export function collectHiddenSlugs(contentDir: string = CONTENT_DIR): string[] {
  return collectHiddenPosts(contentDir).map((post) => post.slug);
}

/** 公开非草稿文章的 `/posts/<slug>/` → lastmod ISO 字符串（优先 updated，缺省 date） */
export function collectPostLastmod(contentDir: string = CONTENT_DIR): Map<string, string> {
  const lastmod = new Map<string, string>();
  for (const file of walkMarkdown(contentDir)) {
    const frontmatter = frontmatterOf(file);
    if (!frontmatter) continue;
    const isPrivate = /^private:\s*true\s*$/m.test(frontmatter);
    const isDraft = /^draft:\s*true\s*$/m.test(frontmatter);
    if (isPrivate || isDraft) continue;
    const rawDate = field(frontmatter, "updated") || field(frontmatter, "date");
    if (!rawDate) continue;
    const parsed = new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) continue;
    const slug = slugOf(file, frontmatter).toLowerCase();
    lastmod.set(`/posts/${slug}/`, parsed.toISOString());
  }
  return lastmod;
}

/** 公开非草稿文章的 alias 301 重定向规则（私密与草稿绝不生成公开重定向） */
export function collectPostRedirects(contentDir: string = CONTENT_DIR): RedirectRule[] {
  const entries: AliasEntry[] = [];
  for (const file of walkMarkdown(contentDir)) {
    const frontmatter = frontmatterOf(file);
    if (!frontmatter) continue;
    const isPrivate = /^private:\s*true\s*$/m.test(frontmatter);
    const isDraft = /^draft:\s*true\s*$/m.test(frontmatter);
    if (isPrivate || isDraft) continue;
    const slug = slugOf(file, frontmatter);
    const aliases = listField(frontmatter, "aliases");
    entries.push({
      id: file,
      canonicalPath: `/posts/${encodeURIComponent(slug)}/`,
      aliases,
    });
  }
  return buildAliasRedirects(entries);
}

/** 内容目录里的全部 Markdown 数量（含隐藏），用于校验索引页数 */
export function countAllPosts(contentDir: string = CONTENT_DIR): number {
  return walkMarkdown(contentDir).length;
}
