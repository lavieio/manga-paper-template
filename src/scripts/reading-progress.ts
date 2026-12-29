/**
 * 文章顶部阅读进度条控制器：
 * - 支持 CSS Scroll-Driven Animation（`animation-timeline: scroll()`）的浏览器零 scroll 监听
 * - 不支持的浏览器退回 passive scroll + rAF 更新 `scaleX(...)`
 * - 短文章与 `prefers-reduced-motion: reduce` 下自动隐藏；监听私密文章解锁事件重新评估
 */
import { computeReadingProgress } from "../utils/ui/reading-progress";

export function initReadingProgress(): void {
  const container = document.querySelector<HTMLElement>("[data-reading-progress]");
  const bar = document.querySelector<HTMLElement>("[data-reading-progress-bar]");
  if (!container || !bar) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion) {
    container.hidden = true;
    return;
  }

  const supportsScrollTimeline =
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline", "scroll()");

  let ticking = false;

  const update = () => {
    ticking = false;
    const state = computeReadingProgress(
      window.scrollY,
      document.documentElement.scrollHeight,
      window.innerHeight,
    );
    container.hidden = !state.visible;
    if (!supportsScrollTimeline) {
      bar.style.transform = `scaleX(${state.ratio})`;
    }
  };

  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  };

  update();
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  document.addEventListener("mangapaper:private-unlocked", () => {
    window.requestAnimationFrame(update);
  });

  if (!supportsScrollTimeline) {
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
  }
}
