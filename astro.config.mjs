import { defineConfig } from "astro/config";
import { rehypeHeadingIds, unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import mdx from "@astrojs/mdx";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import rehypeImageSize from "./src/plugins/rehype-image-size.ts";
import rehypeCodeCopy from "./src/plugins/rehype-code-copy.ts";
import rehypeTableHeaders from "./src/plugins/rehype-table-headers.ts";
import rehypeTableScroll from "./src/plugins/rehype-table-scroll.ts";
import rehypeHeadingAnchors from "./src/plugins/rehype-heading-anchors.ts";
import rehypeExternalLinks from "./src/plugins/rehype-external-links.ts";
import rehypeAdmonitions from "./src/plugins/rehype-admonitions.ts";
import rehypeMermaid from "./src/plugins/rehype-mermaid.ts";
import { createCodeEnhancementTransformer } from "./src/plugins/shiki-code-enhancements.ts";
import userConfig from "./manga-paper.config.ts";
import { collectHiddenSlugs, collectPostLastmod } from "./src/plugins/private-slugs.ts";
import { loadEnvFiles } from "./src/utils/env/load-env.ts";
import { siteUrlOrPlaceholder } from "./src/utils/env/site-url.ts";

// Astro 文档：.env files are not loaded inside configuration files。
// 不先自己加载一遍，下面 process.env.SITE_URL 就永远读不到 .env 里的值，
// site 会静静落回占位域名（canonical / sitemap / RSS 全跟着错）。
loadEnvFiles();

// 把「是否在 Vercel 上构建」注入成 PUBLIC_ 变量（Vercel 构建期设 `VERCEL=1`）：
// 组件据此决定要不要挂载 Vercel 原生观测（`/_vercel/*` 同源脚本）——
// 非 Vercel 平台即使误设开关也不会输出 404 引用。
// Vite 的 loadEnv 会把 process.env 里 PUBLIC_ 前缀的键带进 import.meta.env，所以直接写 process.env。
process.env.PUBLIC_ON_VERCEL = process.env.VERCEL === "1" ? "1" : "";

// sitemap 排除项：私密/草稿文章、noindex 的 /private
const hiddenSlugs = collectHiddenSlugs();
const postLastmod = collectPostLastmod();
const SITEMAP_EXCLUDED = ["/private", "/search"];
const siteUrl = siteUrlOrPlaceholder(process.env.SITE_URL);
const siteOrigin = new URL(siteUrl).origin;
const externalLinksNewTab = userConfig.posts.externalLinksNewTab ?? true;
const codeLineNumbers = userConfig.posts.codeLineNumbers ?? false;

export default defineConfig({
  output: "static",
  // 唯一真源 env SITE_URL（canonical / sitemap / RSS）。
  // 没配就用占位域名兜底（dev / preview 照常跑）；
  // 拒绝占位域名的构建前检查在 scripts/preflight.ts，挂在 npm run build 链上。
  site: siteUrl,
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => {
        // 路径是百分号编码的（中文 slug），需解码后再与文件名比较
        const encoded = new URL(page).pathname.replace(/\/$/, "");
        let path = encoded;
        try {
          path = decodeURIComponent(encoded);
        } catch {
          /* 保留原值 */
        }
        if (SITEMAP_EXCLUDED.includes(path)) return false;
        return !hiddenSlugs.some((slug) => path === `/posts/${slug}`);
      },
      serialize: (item) => {
        let pathname = new URL(item.url).pathname;
        try {
          pathname = decodeURIComponent(pathname);
        } catch {
          /* 保留原值 */
        }
        const lastmod = postLastmod.get(pathname.toLowerCase());
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  build: {
    // 页面级 CSS 未压缩仅 6 KB 上下，默认 'auto' 的 4 KB 阈值不会内联，
    // 两个 <link rel="stylesheet"> 因此成为渲染阻塞请求；一律内联消掉这两个 RTT。
    inlineStylesheets: "always",
  },
  markdown: {
    syntaxHighlight: {
      type: "shiki",
      excludeLangs: ["mermaid"],
    },
    // Astro 7 默认 Sätteri；rehype 插件需声明 unified 处理器（官方回退路径）
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [
        rehypeImageSize,
        rehypeAdmonitions,
        rehypeMermaid,
        rehypeCodeCopy,
        [rehypeKatex, { throwOnError: false, strict: "ignore" }],
        rehypeTableHeaders,
        rehypeTableScroll,
        rehypeHeadingIds,
        rehypeHeadingAnchors,
        [rehypeExternalLinks, { siteOrigin, enabled: externalLinksNewTab }],
      ],
    }),
    shikiConfig: {
      // 暗色用 github-dark-default：dimmed 的注释色 #768390 在 #22272e 上只有 3.88:1，
      // 低于 AA（老版 github-dark 更差，3.05）；default 的注释是 6.15:1。
      // 代价是代码块底色由 #22272e 换成 #0d1117、配色整体更亮一些。
      themes: { light: "github-light", dark: "github-dark-default" },
      transformers: [
        createCodeEnhancementTransformer({ defaultLineNumbers: codeLineNumbers }),
      ],
    },
  },
});
