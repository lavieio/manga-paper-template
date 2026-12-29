import type { PrivacyConfig } from "../../types/config.ts";

/** 访客统计同意偏好的 localStorage 键名 */
export const CONSENT_STORAGE_KEY = "mangapaper:analytics-consent";

/** 隐私偏好变更事件名（window 上派发，detail 为 ConsentChoice | null） */
export const CONSENT_EVENT_NAME = "mangapaper:consent-changed";

export type ConsentChoice = "granted" | "denied";

export interface ResolvedPrivacyConfig {
  /** 启用 GA4 时是否先征求访客同意再加载 gtag.js */
  readonly consent: boolean;
  /** 是否在页脚显示 /privacy/ 入口链接 */
  readonly showFooterLink: boolean;
}

export function resolvePrivacyConfig(input?: PrivacyConfig): ResolvedPrivacyConfig {
  return {
    consent: Boolean(input?.consent),
    showFooterLink: Boolean(input?.showFooterLink),
  };
}

export function parseConsentChoice(value: string | null | undefined): ConsentChoice | null {
  if (value === "granted" || value === "denied") return value;
  return null;
}
