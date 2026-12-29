/**
 * 标题锚点点击复制：事件委托，兼容公开文章与私密文章解密后内容。
 * 无 JS 时退化为原生 `<a href="#id">` 跳转。
 */
import { copyText } from "./clipboard";

const COPIED_MS = 1600;
let bound = false;

export function initHeadingAnchors(): void {
  if (bound) return;
  bound = true;

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const link = target?.closest<HTMLAnchorElement>("[data-heading-anchor]");
    if (!link) return;

    const hash = link.dataset.headingAnchor;
    if (!hash) return;

    event.preventDefault();
    const url = `${window.location.origin}${window.location.pathname}${hash}`;
    window.history.replaceState(null, "", hash);

    void copyText(url).then((result) => {
      if (!result.ok) {
        console.warn("[heading-anchor] 复制小节链接失败：", result.reason);
        return;
      }
      link.classList.add("is-copied");
      window.clearTimeout(Number(link.dataset.resetTimer));
      const timer = window.setTimeout(() => {
        link.classList.remove("is-copied");
      }, COPIED_MS);
      link.dataset.resetTimer = String(timer);
    });
  });
}
