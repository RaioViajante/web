import { prefersReducedMotion } from "./reduced-motion";
import { attachTypedTitles, settleTypedTitles } from "./typed";

export function refreshPagePresentation() {
  document
    .querySelectorAll<HTMLElement>("[data-requested-path]")
    .forEach((node) => {
      if (node.textContent !== window.location.pathname)
        node.textContent = window.location.pathname;
    });
  if (prefersReducedMotion()) settleTypedTitles();
}

/** Page presentation for hosts without the four-site controls. */
export function startPageBehavior() {
  const stopTitles = attachTypedTitles();
  refreshPagePresentation();
  const observer = new MutationObserver(refreshPagePresentation);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    observer.disconnect();
    stopTitles();
  };
}
