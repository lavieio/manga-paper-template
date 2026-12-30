/**
 * Vercel 项目配置（用 `vercel.ts` 而不是 `vercel.json`）。
 *
 * Vercel 只读仓根这份配置，而 `vercel.ts` **在构建时执行**、可以直接读环境变量：
 * 配置了评论（`manga-paper.config.ts` 的 `comments`）就把对应域名写进 CSP 白名单，
 * 配了 GA4（`PUBLIC_GA_MEASUREMENT_ID`）就放行 gtag.js 与采集端点。
 * 静态的 `vercel.json` 做不到这件事（Vercel 也不插值 env），
 * 用 TS 就不用把任何生成物提交进 git。
 *
 * 同一份策略还会渲染成 `dist/_headers` 给 Cloudflare Pages / Netlify 用；
 * 唯一来源是 `src/utils/deploy/deploy-policy.ts`：两个出口（本文件与 `dist/_headers`）必须逐条一致。
 *
 * 刻意不装 `@vercel/config`：这里只用 config 的原始形状（与 `vercel.json` 同构），
 * 装了只是编辑器里多一层类型提示。
 */
import userConfig from "./manga-paper.config.ts";
import { collectPostRedirects } from "./src/plugins/private-slugs.ts";
import { resolveCommentsConfig } from "./src/utils/content/comments.ts";
import { resolveEngagementConfig } from "./src/utils/content/engagement.ts";
import {
  buildHeaderRules,
  toVercelHeaders,
  toVercelRedirects,
} from "./src/utils/deploy/deploy-policy.ts";
import { loadEnvFiles } from "./src/utils/env/load-env.ts";

// Vercel 构建时环境变量已经注入（优先级更高），这里负责本机 / 其他 CI 退回读 .env
loadEnvFiles();

const comments = resolveCommentsConfig(userConfig.comments, {
  defaultLang: userConfig.site.lang,
});
const engagement = resolveEngagementConfig(userConfig.engagement);

export const config = {
  // 把部署设置写死，免得依赖面板里点的 preset；本文件即唯一来源
  framework: "astro",
  buildCommand: "npm run build",
  outputDirectory: "dist",
  /**
   * 尾斜杠是规范形式：产物里每个页面都是 `<path>/index.html`，sitemap 与站内链接也一律带尾斜杠。
   * 不设的话 Vercel 默认 `false`，会把 `/posts/` 308 成 `/posts`——
   * 与 Cloudflare Pages（保留尾斜杠）不一致，canonical 与 sitemap 也跟着对不上。
   */
  trailingSlash: true,
  headers: toVercelHeaders(
    buildHeaderRules({
      remark42Host: comments.provider === "remark42" ? comments.host : undefined,
      giscusEnabled: comments.provider === "giscus",
      gaMeasurementId: process.env.PUBLIC_GA_MEASUREMENT_ID,
      viewsProvider: engagement.views.provider,
      newsletterActionOrigin: engagement.newsletter.actionOrigin,
    }),
  ),
  redirects: toVercelRedirects(collectPostRedirects()),
};
