import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, join } from "node:path";
import sharp from "sharp";

/**
 * 构建期本地位图优化（Sharp）：
 * 为 `public/` 下的 PNG / JPEG / WebP 生成多尺寸 AVIF + WebP 变体，
 * 按源文件 SHA-256 缓存在 `.cache/images/`，并写入 `manifest.json` 供部署脚本拷入 `dist/_images/`。
 */
export const RESPONSIVE_WIDTHS: readonly number[] = [480, 960, 1440];
export const DEFAULT_IMAGE_SIZES = "(max-width: 960px) 100vw, 900px";
export const IMAGE_CACHE_DIR = ".cache/images";
export const IMAGE_MANIFEST_FILE = "manifest.json";
export const IMAGE_URL_PREFIX = "/_images/";

const OPTIMIZABLE_EXTS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const WEBP_QUALITY = 82;
const AVIF_QUALITY = 60;
const HASH_LENGTH = 10;

export interface OptimizeOptions {
  readonly publicDir?: string;
  readonly cacheDir?: string;
  readonly widths?: readonly number[];
  readonly sizes?: string;
}

export interface OptimizedImage {
  readonly width: number;
  readonly height: number;
  readonly sizes: string;
  readonly avifSrcset: string;
  readonly webpSrcset: string;
  readonly originalSrc: string;
  readonly files: readonly string[];
}

export function isOptimizableRaster(src: string): boolean {
  if (!src.startsWith("/") || src.startsWith("//")) return false;
  const clean = src.split(/[?#]/, 1)[0];
  return OPTIMIZABLE_EXTS.has(extname(clean).toLowerCase());
}

export function selectWidths(
  originalWidth: number,
  breakpoints: readonly number[] = RESPONSIVE_WIDTHS,
): number[] {
  if (originalWidth <= 0) return [];
  const chosen = breakpoints.filter((w) => w < originalWidth);
  chosen.push(originalWidth);
  return [...new Set(chosen)].sort((a, b) => a - b);
}

function safeSlug(fileName: string): string {
  const stem = basename(fileName, extname(fileName));
  return stem.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "img";
}

function recordManifest(cacheDir: string, files: readonly string[]): void {
  const manifestPath = join(cacheDir, IMAGE_MANIFEST_FILE);
  let existing: string[] = [];
  if (existsSync(manifestPath)) {
    try {
      const parsed = JSON.parse(readFileSync(manifestPath, "utf8")) as unknown;
      if (Array.isArray(parsed)) existing = parsed.map(String);
    } catch {
      existing = [];
    }
  }
  const merged = [...new Set([...existing, ...files])].sort();
  writeFileSync(manifestPath, JSON.stringify(merged, null, 2));
}

async function ensureVariant(
  sourceBuffer: Buffer,
  targetPath: string,
  width: number,
  format: "webp" | "avif",
): Promise<void> {
  if (existsSync(targetPath)) return;
  const pipeline = sharp(sourceBuffer).resize({ width, withoutEnlargement: true });
  const encoded =
    format === "avif"
      ? pipeline.avif({ quality: AVIF_QUALITY })
      : pipeline.webp({ quality: WEBP_QUALITY });
  await encoded.toFile(targetPath);
}

export async function optimizePublicImage(
  src: string,
  options: OptimizeOptions = {},
): Promise<OptimizedImage | null> {
  if (!isOptimizableRaster(src)) return null;
  const cleanSrc = src.split(/[?#]/, 1)[0];
  const publicDir = options.publicDir ?? "public";
  const cacheDir = options.cacheDir ?? IMAGE_CACHE_DIR;
  const filePath = join(publicDir, cleanSrc);
  if (!existsSync(filePath)) return null;

  const buffer = readFileSync(filePath);
  const metadata = await sharp(buffer).metadata();
  if (!metadata.width || !metadata.height) return null;

  const widths = selectWidths(metadata.width, options.widths ?? RESPONSIVE_WIDTHS);
  const hash = createHash("sha256").update(buffer).digest("hex").slice(0, HASH_LENGTH);
  const slug = safeSlug(cleanSrc);

  mkdirSync(cacheDir, { recursive: true });
  const files: string[] = [];
  const avifEntries: string[] = [];
  const webpEntries: string[] = [];

  for (const width of widths) {
    const avifName = `${slug}-${width}.${hash}.avif`;
    const webpName = `${slug}-${width}.${hash}.webp`;
    await ensureVariant(buffer, join(cacheDir, avifName), width, "avif");
    await ensureVariant(buffer, join(cacheDir, webpName), width, "webp");
    files.push(avifName, webpName);
    avifEntries.push(`${IMAGE_URL_PREFIX}${avifName} ${width}w`);
    webpEntries.push(`${IMAGE_URL_PREFIX}${webpName} ${width}w`);
  }

  recordManifest(cacheDir, files);
  return {
    width: metadata.width,
    height: metadata.height,
    sizes: options.sizes ?? DEFAULT_IMAGE_SIZES,
    avifSrcset: avifEntries.join(", "),
    webpSrcset: webpEntries.join(", "),
    originalSrc: cleanSrc,
    files,
  };
}
