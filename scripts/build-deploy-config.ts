#!/usr/bin/env node
/**
 * 生成 Cloudflare Pages / Netlify 要的部署配置（构建链）：
 * - `dist/_headers`：安全响应头（CSP 白名单按 `manga-paper.config.ts` 与 `.env` 现算）。
 *
 * Vercel 那边不需要生成物：仓根的 `vercel.ts` 在 Vercel 构建时执行、自己读配置与环境变量，
 * 同一份策略由 `src/utils/deploy/deploy-policy.ts` 渲染。
 *
 * 挂在 `npm run build` 的 `astro build` 之后（Astro 会清空 dist/）。
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import userConfig from "../manga-paper.config.ts";
import { collectPostRedirects } from "../src/plugins/private-slugs.ts";
import { resolveCommentsConfig } from "../src/utils/content/comments.ts";
import { IMAGE_CACHE_DIR, IMAGE_MANIFEST_FILE } from "../src/utils/image/optimize.ts";
import { loadEnvFiles } from "../src/utils/env/load-env.ts";
import {
  buildHeaderRules,
  cspOrigin,
  renderHeadersFile,
  renderRedirectsFile,
} from "../src/utils/deploy/deploy-policy.ts";
import { parseGaMeasurementId } from "../src/utils/env/analytics.ts";

const DIST = "dist";
const DIST_HEADERS = `${DIST}/_headers`;
const DIST_REDIRECTS = `${DIST}/_redirects`;

loadEnvFiles();

if (!existsSync(DIST)) {
  console.error(`[deploy] ${DIST}/ 不存在（先跑 astro build），未生成 ${DIST_HEADERS}`);
  process.exit(1);
}

const comments = resolveCommentsConfig(userConfig.comments, {
  defaultLang: userConfig.site.lang,
});

const remark42Host = comments.provider === "remark42" ? comments.host : undefined;
const remark42Origin = cspOrigin(remark42Host);
const giscusEnabled = comments.provider === "giscus";

const rawGa = process.env.PUBLIC_GA_MEASUREMENT_ID;
const gaMeasurementId = parseGaMeasurementId(rawGa);

if (rawGa?.trim() && !gaMeasurementId) {
  console.warn(`[deploy] PUBLIC_GA_MEASUREMENT_ID 格式非法（"${rawGa}"，应形如 G-XXXXXXXXXX），CSP 未放行 GA`);
}

writeFileSync(
  DIST_HEADERS,
  renderHeadersFile(buildHeaderRules({ remark42Host, giscusEnabled, gaMeasurementId: rawGa })),
);

const commentSummary =
  comments.provider === "giscus"
    ? "，CSP 已放行 Giscus"
    : remark42Origin
      ? `，CSP 已放行 remark42：${remark42Origin}`
      : "，未启用评论";

const redirects = collectPostRedirects();
if (redirects.length > 0) {
  writeFileSync(DIST_REDIRECTS, renderRedirectsFile(redirects));
} else {
  rmSync(DIST_REDIRECTS, { force: true });
}

function syncOptimizedImages(): number {
  const manifestPath = join(IMAGE_CACHE_DIR, IMAGE_MANIFEST_FILE);
  if (!existsSync(manifestPath)) return 0;
  let files: string[] = [];
  try {
    const parsed = JSON.parse(readFileSync(manifestPath, "utf8")) as unknown;
    if (Array.isArray(parsed)) files = parsed.map(String);
  } catch {
    return 0;
  }
  if (files.length === 0) return 0;
  const targetDir = join(DIST, "_images");
  mkdirSync(targetDir, { recursive: true });
  let copied = 0;
  for (const name of files) {
    const src = join(IMAGE_CACHE_DIR, name);
    if (!existsSync(src)) continue;
    copyFileSync(src, join(targetDir, name));
    copied += 1;
  }
  return copied;
}

const copiedImages = syncOptimizedImages();

console.log(
  `[deploy] 已生成 ${DIST_HEADERS}` +
    commentSummary +
    (gaMeasurementId ? `，CSP 已放行 GA4：${gaMeasurementId}` : "，未配置 GA4") +
    (copiedImages > 0 ? `；已同步优化图片 ${copiedImages} 个` : "") +
    (redirects.length > 0 ? `；已生成 ${DIST_REDIRECTS}（${redirects.length} 条 301）` : ""),
);
