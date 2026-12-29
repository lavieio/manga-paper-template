/**
 * 剪贴板写入工具：优先 Clipboard API（HTTPS / localhost），
 * 失败或非安全上下文时回退到 `document.execCommand("copy")`。
 */

export interface CopyResult {
  readonly ok: boolean;
  readonly via?: "clipboard" | "execCommand";
  readonly reason?: string;
}

export async function copyText(text: string): Promise<CopyResult> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, via: "clipboard" };
    } catch (err) {
      console.warn("[clipboard] Clipboard API 失败，改用 execCommand：", err);
    }
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok ? { ok: true, via: "execCommand" } : { ok: false, reason: "execCommand 返回 false" };
  } catch (err) {
    return { ok: false, reason: String(err) };
  }
}
