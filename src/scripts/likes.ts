import { LIKES_STORAGE_KEY } from "../utils/content/engagement";

function readLikedSlugs(): string[] {
  try {
    const raw = window.localStorage.getItem(LIKES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function writeLikedSlugs(slugs: readonly string[]): void {
  try {
    window.localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify([...slugs]));
  } catch {
    // 隐私模式或禁用存储时仅维持当前页面状态
  }
}

function renderLikeButton(btn: HTMLButtonElement, liked: boolean): void {
  btn.setAttribute("aria-pressed", liked ? "true" : "false");
  btn.setAttribute("aria-label", liked ? (btn.dataset.ariaLiked ?? "") : (btn.dataset.ariaLike ?? ""));
  btn.classList.toggle("is-liked", liked);
  const label = btn.querySelector<HTMLElement>("[data-like-label]");
  if (label) label.textContent = liked ? (btn.dataset.labelLiked ?? "") : (btn.dataset.labelLike ?? "");
}

export function initLikes(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>("[data-like-btn]");
  if (buttons.length === 0) return;

  const initialSet = new Set(readLikedSlugs());
  buttons.forEach((btn) => {
    const slug = btn.dataset.likeSlug;
    if (!slug) return;
    renderLikeButton(btn, initialSet.has(slug));
    if (btn.dataset.likeBound === "1") return;
    btn.dataset.likeBound = "1";

    btn.addEventListener("click", () => {
      const next = new Set(readLikedSlugs());
      const nowLiked = !next.has(slug);
      if (nowLiked) next.add(slug);
      else next.delete(slug);
      writeLikedSlugs([...next]);
      renderLikeButton(btn, nowLiked);
    });
  });
}
