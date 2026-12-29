import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { imageSize } from "image-size";
import { loadEnvFiles } from "../utils/env/load-env.ts";
import {
  isRemoteHttpUrl,
  resolveRemoteSizes,
  type Size,
} from "../utils/image/remote-image-size.ts";
import {
  isOptimizableRaster,
  optimizePublicImage,
  type OptimizeOptions,
  type OptimizedImage,
} from "../utils/image/optimize.ts";

/**
 * 构建期给正文 <img> 补齐尺寸、加载优先级与本地 AVIF/WebP 多尺寸 `<picture>`：
 * - **尺寸**：站内图（src 以 / 开头）直接读 public/ 下的文件；外链图在构建期抓图头。
 * - **加载优先级**：首图 eager + `fetchpriority="high"`（仅 eager 时生效），其余 lazy。
 * - **优化**：生产构建下为 `public/` 位图（PNG/JPEG/WebP）生成缓存于 `.cache/images/` 的
 *   AVIF/WebP `srcset`，保留原始 `data-pswp-src` 给灯箱打开高清原图。
 */
export interface HastNode {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

export interface ImageSizeOptions {
  /** 外链尺寸探测：默认走网络 + 磁盘缓存；测试注入 stub，离线构建可设 SKIP_REMOTE_IMAGE_SIZE */
  probeRemote?: (url: string) => Promise<Size | null>;
  /** 尺寸缓存文件（默认 .astro/remote-image-sizes.json）；测试用临时文件，别污染本地缓存 */
  cacheFile?: string;
  /** 是否为 public/ 位图生成 AVIF/WebP <picture>（默认仅生产构建开启） */
  optimize?: boolean;
  /** 传递给 optimizePublicImage 的目录/断点选项（测试用） */
  optimizeOptions?: OptimizeOptions;
}

const PUBLIC_DIR = "public";
/** 告警里最多列几张示例，其余只报数量 */
const WARN_EXAMPLES = 3;
/** 离线/受限环境跳过外链抓取（这些图会走告警） */
const SKIP_ENV = "SKIP_REMOTE_IMAGE_SIZE";
const SKIP_OPTIMIZE_ENV = "ASTRO_OPTIMIZE_IMAGES";

// markdown 处理器跑在 Vite 之外（实测那里 import.meta.env 是 undefined），
// 所以构建期开关（如 SKIP_REMOTE_IMAGE_SIZE）要能放 .env 里就地生效。
loadEnvFiles();

interface VFileLike {
  readonly data?: {
    readonly astro?: {
      readonly localImagePaths?: readonly string[];
    };
  };
}

function shouldOptimize(options: ImageSizeOptions): boolean {
  if (options.optimize !== undefined) return options.optimize;
  if (process.env[SKIP_OPTIMIZE_ENV] === "0") return false;
  return !process.argv.includes("dev");
}

function localImageSize(src: string, publicDir: string): Size | null {
  if (!src.startsWith("/")) return null;
  const filePath = join(publicDir, src);
  if (!existsSync(filePath)) return null;
  try {
    const { width, height } = imageSize(readFileSync(filePath));
    return width && height ? { width, height } : null;
  } catch {
    return null;
  }
}

/** 作者写过的尺寸优先，只补空缺（布局用 width/height，灯箱用 data-pswp-*） */
function applySize(node: HastNode, size: Size): void {
  const props = node.properties!;
  props.width ??= size.width;
  props.height ??= size.height;
  props["data-pswp-width"] ??= size.width;
  props["data-pswp-height"] ??= size.height;
}

/** 首图 eager + fetchpriority="high"（不与 lazy 混用）；其余 lazy */
function applyLoading(node: HastNode, first: boolean): void {
  const props = node.properties!;
  props.loading ??= first ? "eager" : "lazy";
  props.decoding ??= "async";
  if (first && props.loading === "eager") {
    props.fetchpriority ??= "high";
  }
}

function hasSize(node: HastNode): boolean {
  const props = node.properties!;
  return props.width !== undefined || props["data-pswp-width"] !== undefined;
}

function wrapInPicture(img: HastNode, optimized: OptimizedImage): HastNode {
  const props = img.properties!;
  props["data-pswp-src"] ??= optimized.originalSrc;
  return {
    type: "element",
    tagName: "picture",
    properties: {},
    children: [
      {
        type: "element",
        tagName: "source",
        properties: { type: "image/avif", srcset: optimized.avifSrcset, sizes: optimized.sizes },
        children: [],
      },
      {
        type: "element",
        tagName: "source",
        properties: { type: "image/webp", srcset: optimized.webpSrcset, sizes: optimized.sizes },
        children: [],
      },
      img,
    ],
  };
}

/** 抓不到的图：说清楚后果与怎么办，别让人以为一切正常 */
function warnUnresolved(srcs: string[], skipped: boolean): void {
  if (srcs.length === 0) return;
  const examples = srcs.slice(0, WARN_EXAMPLES).map((src) => `\n      - ${src}`).join("");
  const rest = srcs.length > WARN_EXAMPLES ? `\n      …另有 ${srcs.length - WARN_EXAMPLES} 张` : "";
  const hint = skipped
    ? `      当前设了 ${SKIP_ENV}，本轮没有抓外链尺寸。`
    : "      外链图行不通多为网络失败/超时，或格式读不出；只支持站内 / 开头的路径与 http(s) 外链，\n" +
      `      相对路径、data: 之类的 src 构建期读不到。想跳过抓取可设 ${SKIP_ENV}=1。`;
  console.warn(
    `[image-size] ${srcs.length} 张图片拿不到构建期尺寸：${examples}${rest}\n` +
      "      后果：没有 width/height（可能布局抖动），灯箱要先等它加载完才能打开。\n" +
      hint +
      "\n      想彻底拿到构建期尺寸，可以把图片放进 public/ 用站内路径引用。",
  );
}

interface CollectedLocal {
  readonly parent: HastNode;
  readonly index: number;
  readonly node: HastNode;
  readonly src: string;
}

interface Collector {
  readonly remote: Array<{ node: HastNode; src: string }>;
  readonly localRaster: CollectedLocal[];
  readonly unresolved: string[];
  walkTree(node: HastNode): void;
}

function createCollector(astroLocalPaths: ReadonlySet<string>, publicDir: string): Collector {
  const remote: Array<{ node: HastNode; src: string }> = [];
  const localRaster: CollectedLocal[] = [];
  const unresolved: string[] = [];
  let imageCount = 0;

  function visitChild(parent: HastNode, index: number): void {
    const node = parent.children![index];
    if (node.type !== "element") return;
    if (node.tagName === "picture") {
      // 已手写或已包装的 <picture>，不重复包裹
      for (const child of node.children ?? []) {
        if (child.tagName === "img" && child.properties) {
          imageCount += 1;
          applyLoading(child, imageCount === 1);
        }
      }
      return;
    }
    if (node.tagName !== "img" || !node.properties) {
      walkTree(node);
      return;
    }

    imageCount += 1;
    applyLoading(node, imageCount === 1);
    const src = node.properties.src;
    if (typeof src !== "string") return;

    if (astroLocalPaths.has(decodeURI(src))) return;

    const local = localImageSize(src, publicDir);
    if (local) {
      applySize(node, local);
      if (isOptimizableRaster(src)) localRaster.push({ parent, index, node, src });
      return;
    }
    if (isRemoteHttpUrl(src)) {
      if (!hasSize(node)) remote.push({ node, src });
      return;
    }
    if (!hasSize(node)) unresolved.push(src);
  }

  function walkTree(node: HastNode): void {
    const children = node.children;
    if (!children) return;
    for (let i = 0; i < children.length; i += 1) visitChild(node, i);
  }

  return { remote, localRaster, unresolved, walkTree };
}

export default function rehypeImageSize(options: ImageSizeOptions = {}) {
  const publicDir = options.optimizeOptions?.publicDir ?? PUBLIC_DIR;
  return async (tree: HastNode, file?: VFileLike): Promise<void> => {
    const astroLocalPaths = new Set(file?.data?.astro?.localImagePaths ?? []);
    const collector = createCollector(astroLocalPaths, publicDir);
    collector.walkTree(tree);

    if (shouldOptimize(options) && collector.localRaster.length > 0) {
      for (const item of collector.localRaster) {
        const optimized = await optimizePublicImage(item.src, options.optimizeOptions);
        if (optimized) {
          item.parent.children![item.index] = wrapInPicture(item.node, optimized);
        }
      }
    }

    const skipped = Boolean(process.env[SKIP_ENV]);
    if (collector.remote.length > 0 && !skipped) {
      const sizes = await resolveRemoteSizes(
        collector.remote.map((item) => item.src),
        options.probeRemote,
        options.cacheFile,
      );
      for (const item of collector.remote) {
        const size = sizes.get(item.src);
        if (size && !hasSize(item.node)) applySize(item.node, size);
      }
    }

    for (const item of collector.remote) {
      if (!hasSize(item.node)) collector.unresolved.push(item.src);
    }
    warnUnresolved(collector.unresolved, skipped);
  };
}