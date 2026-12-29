import {
  CONSENT_EVENT_NAME,
  CONSENT_STORAGE_KEY,
  parseConsentChoice,
  type ConsentChoice,
} from "../utils/site/privacy";

function readConsent(): ConsentChoice | null {
  try {
    return parseConsentChoice(window.localStorage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeConsent(choice: ConsentChoice | null): void {
  try {
    if (choice === null) window.localStorage.removeItem(CONSENT_STORAGE_KEY);
    else window.localStorage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // 隐私模式或禁用存储时仅在当前会话生效
  }
  window.dispatchEvent(new CustomEvent<ConsentChoice | null>(CONSENT_EVENT_NAME, { detail: choice }));
}

function statusLabel(panel: HTMLElement, choice: ConsentChoice | null): string {
  if (choice === "granted") return panel.dataset.statusGranted ?? "granted";
  if (choice === "denied") return panel.dataset.statusDenied ?? "denied";
  return panel.dataset.statusUnset ?? "unset";
}

function syncConsentUI(message?: string): void {
  const choice = readConsent();
  const banner = document.querySelector<HTMLElement>("[data-consent-banner]");
  if (banner) banner.hidden = choice !== null;

  document.querySelectorAll<HTMLElement>("[data-consent-panel]").forEach((panel) => {
    const statusEl = panel.querySelector<HTMLElement>("[data-consent-status]");
    if (statusEl) statusEl.textContent = statusLabel(panel, choice);
    const liveEl = panel.querySelector<HTMLElement>("[data-consent-feedback]");
    if (liveEl && message !== undefined) liveEl.textContent = message;
  });
}

function bindConsentActions(root: ParentNode): void {
  const bind = (selector: string, next: ConsentChoice | null, feedbackKey: "saved" | "reset") => {
    root.querySelectorAll<HTMLButtonElement>(selector).forEach((btn) => {
      if (btn.dataset.consentBound === "1") return;
      btn.dataset.consentBound = "1";
      btn.addEventListener("click", () => {
        writeConsent(next);
        const panel = document.querySelector<HTMLElement>("[data-consent-panel]");
        const msg =
          feedbackKey === "reset" ? panel?.dataset.feedbackReset : panel?.dataset.feedbackSaved;
        syncConsentUI(msg);
      });
    });
  };

  bind("[data-consent-grant]", "granted", "saved");
  bind("[data-consent-deny]", "denied", "saved");
  bind("[data-consent-reset]", null, "reset");
}

export function initConsent(): void {
  bindConsentActions(document);
  syncConsentUI();
}
