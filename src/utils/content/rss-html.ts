/**
 * RSS 全文 HTML 后处理（纯函数，无 Astro 运行时依赖）：
 * - 剔除 `<script>...</script>` 块（阅读器不应执行脚本）
 * - 把站内相对 `href="/..."` / `src="/..."`（非 `//`）转成绝对地址
 */

const SCRIPT_BLOCK = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const ROOT_RELATIVE_ATTR = /\b(href|src)="(\/(?!\/)[^"]*)"/gi;

export function absolutizeHtmlUrls(html: string, siteUrl: URL): string {
  const withoutScripts = html.replace(SCRIPT_BLOCK, "");
  return withoutScripts.replace(ROOT_RELATIVE_ATTR, (_match, attr: string, path: string) => {
    return `${attr}="${new URL(path, siteUrl).href}"`;
  });
}
