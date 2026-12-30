/**
 * 阅读进度条纯计算逻辑（无 DOM / Astro 运行时依赖）：
 * 短文章（可滚动高度 < MIN_SCROLLABLE_PX）自动隐藏；进度比例严格钳制在 [0, 1]。
 */

export const MIN_SCROLLABLE_PX = 320;

export interface ReadingProgressState {
  readonly visible: boolean;
  readonly ratio: number;
}

export function computeReadingProgress(
  scrollY: number,
  scrollHeight: number,
  innerHeight: number,
): ReadingProgressState {
  const scrollable = scrollHeight - innerHeight;
  if (!Number.isFinite(scrollable) || scrollable < MIN_SCROLLABLE_PX) {
    return { visible: false, ratio: 0 };
  }
  const safeScrollY = Number.isFinite(scrollY) ? scrollY : 0;
  const ratio = Math.min(1, Math.max(0, safeScrollY / scrollable));
  return { visible: true, ratio };
}
