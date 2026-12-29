/**
 * 文章分享按钮交互：复制链接 + 原生系统分享（Web Share API）。
 * X / 微博按钮是纯 <a> 链接，无 JS 亦可用。
 */
import { copyText, type CopyResult } from "./clipboard";

const IDLE_LABEL = "复制链接";
const DONE_LABEL = "已复制";
const FAIL_LABEL = "复制失败";
const DONE_STATUS = "已复制文章链接";
const FAIL_STATUS = "复制失败，请手动复制地址栏链接";
const DONE_MS = 1800;
const FAIL_MS = 2800;

let bound = false;

function setStatus(btn: HTMLElement, message: string): void {
  const status = btn.closest(".post-share")?.querySelector<HTMLElement>("[data-share-status]");
  if (status) status.textContent = message;
}

function setCopyFeedback(btn: HTMLButtonElement, result: CopyResult): void {
  const label = btn.querySelector<HTMLElement>("[data-share-label]");
  if (label) label.textContent = result.ok ? DONE_LABEL : FAIL_LABEL;
  btn.classList.toggle("is-done", result.ok);
  btn.classList.toggle("is-fail", !result.ok);
  btn.setAttribute("aria-label", result.ok ? DONE_STATUS : FAIL_STATUS);
  setStatus(btn, result.ok ? DONE_STATUS : FAIL_STATUS);
  if (!result.ok) console.warn("[share] 复制链接失败：", result.reason);

  window.clearTimeout(Number(btn.dataset.resetTimer));
  const timer = window.setTimeout(() => {
    if (label) label.textContent = IDLE_LABEL;
    btn.classList.remove("is-done", "is-fail");
    btn.setAttribute("aria-label", "复制文章链接");
    setStatus(btn, "");
  }, result.ok ? DONE_MS : FAIL_MS);
  btn.dataset.resetTimer = String(timer);
}

async function handleNativeShare(btn: HTMLButtonElement): Promise<void> {
  if (typeof navigator.share !== "function") return;
  const title = btn.dataset.shareTitle ?? document.title;
  const text = btn.dataset.shareText ?? "";
  const url = btn.dataset.shareUrl ?? window.location.href;
  try {
    await navigator.share({ title, text, url });
    setStatus(btn, "");
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return;
    console.warn("[share] 系统分享失败：", err);
    setStatus(btn, "系统分享暂不可用，请尝试复制链接");
  }
}

export function revealNativeShareButtons(): void {
  if (typeof navigator.share !== "function") return;
  document.querySelectorAll<HTMLButtonElement>("[data-share-native]").forEach((btn) => {
    btn.hidden = false;
  });
}

export function initPostShare(): void {
  revealNativeShareButtons();
  if (bound) return;
  bound = true;

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const copyBtn = target?.closest<HTMLButtonElement>("[data-share-copy]");
    if (copyBtn) {
      const url = copyBtn.dataset.shareCopy ?? window.location.href;
      void copyText(url).then((result) => setCopyFeedback(copyBtn, result));
      return;
    }
    const nativeBtn = target?.closest<HTMLButtonElement>("[data-share-native]");
    if (nativeBtn) void handleNativeShare(nativeBtn);
  });
}
