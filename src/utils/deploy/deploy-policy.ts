/**
 * 部署层策略的唯一来源：安全响应头。
 *
 * 同一份策略有两个出口，因为两个平台看的地方不同：
 * - `dist/_headers`：Cloudflare Pages / Netlify 读**发布目录**里的这个文件，
 *   由 `scripts/build-deploy-config.ts` 生成；
 * - `vercel.ts`：Vercel 只认仓根的配置文件，但它支持 TypeScript——那份**在 Vercel 构建时执行**，
 *   直接读环境变量，所以仓库里不需要提交任何生成物。
 *
 * 响应头要跟着配置与 env 走：配置了评论（`manga-paper.config.ts` 的 `comments`）就把对应域名加进 CSP 白名单；
 * 配了 GA4（`PUBLIC_GA_MEASUREMENT_ID`）就放行 gtag.js 与采集端点——
 * 静态文件自己没办法知道这件事，所以 CF 侧必须生成而不是手写。
 * CSP 目前是 Report-Only（只上报不拦），观察期结束、白名单补齐后再去掉 -Report-Only 强制。
 */
import { GA_COLLECT_ORIGINS, GA_SCRIPT_ORIGIN, parseGaMeasurementId } from "../env/analytics.ts";
import { BUSUANZI_ORIGIN, VERCOUNT_ORIGIN } from "../content/engagement.ts";
import type { ViewsProvider } from "../../types/config.ts";
import type { RedirectRule } from "../content/aliases.ts";

export interface VercelRedirectRule {
  readonly source: string;
  readonly destination: string;
  readonly permanent: true;
}

export const REPORT_ONLY_CSP = "Content-Security-Policy-Report-Only";
export const ENFORCING_CSP = "Content-Security-Policy";
/** Giscus 评论源：script / connect / frame 都指向同一个域名 */
export const GISCUS_ORIGIN = "https://giscus.app";
/** 带内容哈希的资源目录：可以永久缓存 */
export const ASTRO_ASSETS_SOURCE = "/_astro/*";
/** 自托管字体子集：文件名带内容哈希 */
export const FONT_ASSETS_SOURCE = "/fonts/*";
/**
 * 字体允许跨源读取：remark42 的评论区是跨源 iframe，它那边的主题 CSS 要能 `@font-face`
 * 到我们的 woff2（不带 `Access-Control-Allow-Origin` 字体就会被 CORS 拦掉）。
 * 字体是公开静态资源，开 `*` 没有信息泄漏风险。
 */
export const FONT_CORS_HEADER: HeaderEntry = { name: "Access-Control-Allow-Origin", value: "*" };
/**
 * Pagefind 的索引与分片：文件名由**内容**算出来（实测：给一篇文章加一句话重编，
 * 这 19 个文件的名字全变、且没有任何同名文件换了内容），搜索时由 `pagefind-entry.json`
 * 按哈希去取，所以可以永久缓存。
 * **只有这两层**——`pagefind.js`、`pagefind-ui.css`、`pagefind-worker.js` 与
 * `pagefind-entry.json` 是固定文件名，升级 Pagefind 就换内容，immutable 会让老浏览器
 * 长期用旧运行时（可能与新索引格式不兼容），那些留给平台默认的 `must-revalidate`。
 */
export const PAGEFIND_HASHED_SOURCES = ["/pagefind/index/*", "/pagefind/fragment/*"] as const;
/**
 * 所有可以 `immutable` 的路径：响应头的两个出口（`dist/_headers` 与 `vercel.ts`）
 * 与产物断言共用这一份，新增哈希目录只改这里，免得策略与断言漂移。
 */
export const IMMUTABLE_SOURCES: readonly string[] = [ASTRO_ASSETS_SOURCE, FONT_ASSETS_SOURCE, ...PAGEFIND_HASHED_SOURCES];
export const GLOBAL_SOURCE = "/*";
export const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";
/** 安全头里必须始终存在的几项（产物断言按这个清单核） */
export const REQUIRED_HEADERS = [
  "Strict-Transport-Security",
  "X-Content-Type-Options",
  "Referrer-Policy",
  "X-Frame-Options",
  REPORT_ONLY_CSP,
] as const;

export interface HeaderEntry {
  readonly name: string;
  readonly value: string;
}

/** 一条 `_headers` 规则：路径（splat 写法）+ 该路径下的头 */
export interface HeaderRule {
  readonly source: string;
  readonly headers: readonly HeaderEntry[];
}

/** Vercel 写的形状（`vercel.ts` 的 `headers` 字段就是它，只是路径用正则写法） */
export interface VercelHeaderRule {
  readonly source: string;
  readonly headers: readonly { readonly key: string; readonly value: string }[];
}

/**
 * 站点安全头 + 按 env 定制的 CSP。
 * @param env 原始 env 值；空值或非法值都不会被写进白名单（构建脚本会告警）
 */
export interface DeployPolicyEnv {
  readonly remark42Host?: string;
  readonly giscusEnabled?: boolean;
  readonly gaMeasurementId?: string;
  readonly viewsProvider?: ViewsProvider;
  readonly newsletterActionOrigin?: string | null;
}

export function buildHeaderRules(env: DeployPolicyEnv): HeaderRule[] {
  const gaEnabled = parseGaMeasurementId(env.gaMeasurementId) !== null;
  return [
    {
      source: GLOBAL_SOURCE,
      headers: [
        { name: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        { name: "X-Content-Type-Options", value: "nosniff" },
        { name: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { name: "X-Frame-Options", value: "DENY" },
        {
          name: "Permissions-Policy",
          value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
        },
        {
          name: REPORT_ONLY_CSP,
          value: buildCsp({
            remark42Origin: cspOrigin(env.remark42Host),
            giscusEnabled: Boolean(env.giscusEnabled),
            gaEnabled,
            viewsProvider: env.viewsProvider ?? "none",
            newsletterOrigin: cspOrigin(env.newsletterActionOrigin ?? undefined),
          }),
        },
      ],
    },
    ...IMMUTABLE_SOURCES.map((source) => ({
      source,
      headers: [
        { name: "Cache-Control", value: IMMUTABLE_CACHE },
        ...(source === FONT_ASSETS_SOURCE ? [FONT_CORS_HEADER] : []),
      ],
    })),
  ];
}

/** env 里可能是 `https://host/`、带路径或带端口；CSP 只认 origin */
export function cspOrigin(value: string | undefined): string | null {
  const trimmed = (value ?? "").trim();
  if (!trimmed) return null;

  try {
    return new URL(trimmed).origin;
  } catch {
    return null;
  }
}

/**
 * Cloudflare 边缘自动注入的 Web Analytics beacon（CF 面板里开了 Web Analytics / RUM 就会有）。
 * 它不由本站产物决定，所以无条件放行：不加进白名单，CSP 报告会一直刷违规、
 * Chrome Issues 面板也会报一条（best-practices 因此扣分）。它只发同源的 `/cdn-cgi/rum`，
 * 所以 connect-src 'self' 已经够用，不用再放行别的域名。
 */
export const CLOUDFLARE_INSIGHTS_ORIGIN = "https://static.cloudflareinsights.com";

/**
 * 指令集是「产物真实需要什么」的清单（字体已自托管，没有第三方来源）：
 * - `img-src https:`：文章里的外链图来自任意 https 域名（构建期只探测尺寸，不自托管）；
 * - `worker-src` + `'wasm-unsafe-eval'`：Pagefind 用 worker + WebAssembly 建索引；
 * - `'unsafe-inline'`：Astro 把小于 4KB 的客户端脚本内联进 HTML，且随内容变化；
 * - remark42：脚本、WebSocket 与 iframe 分别要 script-src / connect-src / frame-src；
 * - GA4：gtag.js 要 script-src，采集端点要 connect-src（img 向 `https:` 已放开）；
 * - Cloudflare Web Analytics：边缘注入的 beacon 要 script-src（见上）。
 */
interface CspOrigins {
  readonly remark42Origin: string | null;
  readonly giscusEnabled: boolean;
  readonly gaEnabled: boolean;
  readonly viewsProvider: ViewsProvider;
  readonly newsletterOrigin: string | null;
}

function buildCsp({
  remark42Origin,
  giscusEnabled,
  gaEnabled,
  viewsProvider,
  newsletterOrigin,
}: CspOrigins): string {
  const remark42 = remark42Origin ? ` ${remark42Origin}` : "";
  const giscus = giscusEnabled ? ` ${GISCUS_ORIGIN}` : "";
  const gaScript = gaEnabled ? ` ${GA_SCRIPT_ORIGIN}` : "";
  const gaCollect = gaEnabled ? ` ${GA_COLLECT_ORIGINS.join(" ")}` : "";
  const viewsScript =
    viewsProvider === "vercount"
      ? ` ${VERCOUNT_ORIGIN}`
      : viewsProvider === "busuanzi"
        ? ` ${BUSUANZI_ORIGIN}`
        : "";
  const viewsConnect = viewsProvider === "vercount" ? ` ${VERCOUNT_ORIGIN}` : "";
  const formActionExtra = newsletterOrigin ? ` ${newsletterOrigin}` : "";
  const frameOrigins = [
    ...(remark42Origin ? [remark42Origin] : []),
    ...(giscusEnabled ? [GISCUS_ORIGIN] : []),
  ];
  const directives = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' ${CLOUDFLARE_INSIGHTS_ORIGIN}${gaScript}${viewsScript}${remark42}${giscus}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: https:",
    `connect-src 'self'${gaCollect}${viewsConnect}${remark42}${giscus}`,
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    `form-action 'self'${formActionExtra}`,
    "frame-ancestors 'none'",
  ];
  if (frameOrigins.length > 0) directives.push(`frame-src 'self' ${frameOrigins.join(" ")}`);
  return directives.join("; ");
}

const HEADERS_DOC = [
  "# 安全响应头（Cloudflare Pages / Netlify 语法）",
  "# ⚠️ 本文件由 `node scripts/build-deploy-config.ts` 生成，改这里会被下次构建覆盖——",
  "#    要改策略请改 src/utils/deploy/deploy-policy.ts。",
  "# Vercel 不认这个文件：同一份策略在仓根的 vercel.ts 里（那份在 Vercel 构建时执行，不入 git）。",
  "#",
  "# CSP 目前是 Report-Only：只往控制台发报告、不拦任何资源。部署后观察报告、补齐白名单，",
  "# 再去掉 -Report-Only 强制。script-src 留 'unsafe-inline' 是因为 Astro 会把小于 4KB 的",
  "# 客户端脚本内联进 HTML 且随内容变化，写死 hash 必然漂移；更严的做法是 Astro 内置 security.csp。",
  "# 启用 remark42（comments.provider = 'remark42'）时，它的域名已自动写进 script-src / connect-src / frame-src；",
  "# 启用 Giscus（comments.provider = 'giscus'）时，https://giscus.app 已自动写进 script-src / connect-src / frame-src；",
  "# 配了 GA4（PUBLIC_GA_MEASUREMENT_ID）时，gtag.js 域名进 script-src、采集端点进 connect-src。",
  "# Cloudflare 的 Web Analytics beacon（static.cloudflareinsights.com）始终在 script-src 白名单里：",
  "# 它是 CF 在边缘注入的，不配 CSP 就会在报告与 Chrome Issues 里一直报违规。",
  "# 内容哈希命名的产物（/_astro/*、/fonts/*、/pagefind/index|fragment/*）配了 immutable 长缓存；",
  "# 其余路径（HTML、/pagefind 下固定文件名的运行时）不写规则，走平台默认。",
].join("\n");

/** `_headers`：路径行 + 两个空格缩进的头行 */
export function renderHeadersFile(rules: readonly HeaderRule[]): string {
  const body = rules
    .map((rule) => [rule.source, ...rule.headers.map((entry) => `  ${entry.name}: ${entry.value}`)].join("\n"))
    .join("\n\n");

  return `${HEADERS_DOC}\n\n${body}\n`;
}

export function toVercelHeaders(rules: readonly HeaderRule[]): VercelHeaderRule[] {
  return rules.map((rule) => ({
    source: toVercelSource(rule.source),
    headers: rule.headers.map((entry) => ({ key: entry.name, value: entry.value })),
  }));
}

/** splat → Vercel 的正则写法（语义一样，只是语法不同） */
export function toVercelSource(source: string): string {
  return source.split("*").join("(.*)");
}

const REDIRECTS_DOC = [
  "# 旧链接 alias 301 重定向（Cloudflare Pages / Netlify 语法）",
  "# ⚠️ 本文件由 `node scripts/build-deploy-config.ts` 生成，改这里会被下次构建覆盖——",
  "#    要增删规则请改对应文章的 frontmatter `aliases`。",
].join("\n");

/** `_redirects`：每行 `<source> <destination> 301` */
export function renderRedirectsFile(rules: readonly RedirectRule[]): string {
  const body = rules.map((rule) => `${rule.source} ${rule.destination} ${rule.status}`).join("\n");
  return `${REDIRECTS_DOC}\n\n${body}\n`;
}

export function toVercelRedirects(rules: readonly RedirectRule[]): VercelRedirectRule[] {
  return rules.map((rule) => ({
    source: rule.source,
    destination: rule.destination,
    permanent: true,
  }));
}
