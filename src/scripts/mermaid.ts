/**
 * Mermaid 图表懒加载渲染器：
 * - 页面没有 `.mermaid-block` 时不加载 mermaid 包（首屏零负担）
 * - 使用 `securityLevel: "strict"`，渲染失败保留原始源码并提示错误
 * - 跟随 `<html data-theme>` 切换明暗主题重新渲染，并监听私密文章解锁事件
 */

type MermaidModule = typeof import("mermaid")["default"];

let mermaidPromise: Promise<MermaidModule> | null = null;
let renderCounter = 0;
let observerStarted = false;

function currentMermaidTheme(): "dark" | "neutral" {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "neutral";
}

function loadMermaid(): Promise<MermaidModule> {
  mermaidPromise ??= import("mermaid")
    .then((mod) => mod.default)
    .catch((err: unknown) => {
      mermaidPromise = null;
      throw err;
    });
  return mermaidPromise;
}

function showRenderError(block: HTMLElement, sourcePre: HTMLElement): void {
  sourcePre.hidden = false;
  block.querySelector(".mermaid-diagram")?.remove();
  if (block.querySelector(".mermaid-error")) return;
  const note = document.createElement("p");
  note.className = "mermaid-error";
  note.setAttribute("role", "status");
  note.textContent = "Mermaid 图表渲染失败，已保留原始源码。";
  block.prepend(note);
}

async function renderBlock(mermaid: MermaidModule, block: HTMLElement): Promise<void> {
  const sourcePre = block.querySelector<HTMLElement>("pre.mermaid-source");
  if (!sourcePre) return;
  const code = sourcePre.querySelector("code")?.textContent ?? sourcePre.textContent ?? "";
  if (!code.trim()) return;

  renderCounter += 1;
  const id = `mp-mermaid-${renderCounter}`;
  try {
    const { svg } = await mermaid.render(id, code);
    let container = block.querySelector<HTMLElement>(".mermaid-diagram");
    if (!container) {
      container = document.createElement("div");
      container.className = "mermaid-diagram";
      block.prepend(container);
    }
    container.innerHTML = svg;
    sourcePre.hidden = true;
    block.querySelector(".mermaid-error")?.remove();
  } catch (err) {
    console.warn("[mermaid] 渲染失败：", err);
    showRenderError(block, sourcePre);
  }
}

async function renderAll(blocks: HTMLElement[]): Promise<void> {
  if (blocks.length === 0) return;
  try {
    const mermaid = await loadMermaid();
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      theme: currentMermaidTheme(),
    });
    for (const block of blocks) {
      await renderBlock(mermaid, block);
    }
  } catch (err) {
    console.error("[mermaid] 加载失败：", err);
    for (const block of blocks) {
      const sourcePre = block.querySelector<HTMLElement>("pre.mermaid-source");
      if (sourcePre) showRenderError(block, sourcePre);
    }
  }
}

function startThemeObserver(): void {
  if (observerStarted) return;
  observerStarted = true;
  new MutationObserver(() => {
    const blocks = Array.from(document.querySelectorAll<HTMLElement>(".mermaid-block"));
    if (blocks.length > 0) void renderAll(blocks);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

export function initMermaid(): void {
  const initialBlocks = Array.from(document.querySelectorAll<HTMLElement>(".mermaid-block"));
  if (initialBlocks.length > 0) {
    startThemeObserver();
    void renderAll(initialBlocks);
  }

  document.addEventListener("mangapaper:private-unlocked", (event) => {
    const detail = (event as CustomEvent<{ article?: HTMLElement }>).detail;
    const scope = detail?.article ?? document;
    const blocks = Array.from(scope.querySelectorAll<HTMLElement>(".mermaid-block"));
    if (blocks.length === 0) return;
    startThemeObserver();
    void renderAll(blocks);
  });
}
