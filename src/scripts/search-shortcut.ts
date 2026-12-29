/**
 * 全局搜索快捷键：
 * - `Ctrl/Cmd + K`（任意位置）或 `/`（非输入控件焦点时）
 * - 已在 `/search/` 时直接聚焦并选中搜索框；其余页面跳转到 `/search/`
 */

let bound = false;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

function openSearch(): void {
  const input = document.querySelector<HTMLInputElement>("[data-search-input]");
  if (input) {
    input.focus();
    input.select();
    return;
  }
  window.location.assign("/search/");
}

export function initSearchShortcut(): void {
  if (bound) return;
  bound = true;

  document.addEventListener("keydown", (event) => {
    if (event.defaultPrevented) return;
    const isCmdK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
    const isSlash =
      event.key === "/" &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.altKey &&
      !isEditableTarget(event.target);

    if (!isCmdK && !isSlash) return;
    event.preventDefault();
    openSearch();
  });
}
