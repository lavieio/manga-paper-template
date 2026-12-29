import { EN_MESSAGES } from "./en.ts";
import { ZH_MESSAGES } from "./zh.ts";
import type { UiLocale, UiMessages } from "./types.ts";

export type { UiLocale, UiMessages };

/** 按 `site.lang`（BCP 47）选择界面语言：以 `en` 开头走英文，其余默认中文 */
export function resolveUiLocale(lang: string | undefined): UiLocale {
  const normalized = lang?.trim() ?? "";
  return /^en(?:-|$)/i.test(normalized) ? "en" : "zh";
}

export function getMessages(lang?: string): UiMessages {
  return resolveUiLocale(lang) === "en" ? EN_MESSAGES : ZH_MESSAGES;
}
