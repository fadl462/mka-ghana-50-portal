/*
 * MKA Ghana @ 50 — remove the public entries disclaimer ribbon.
 * Include this script on the public entries page only.
 */
(() => {
  const exactNotice =
    "Community likes are for appreciation only. Official competition results are determined by the appointed judges.";

  const normalize = (value) => (value || "").replace(/\s+/g, " ").trim();

  function removeDisclaimerRibbon() {
    const nodes = document.querySelectorAll("body *");

    for (const node of nodes) {
      // Work from the smallest element containing the disclaimer text.
      if (node.children.length > 2) continue;

      const text = normalize(node.textContent);
      if (!text || !text.includes(exactNotice)) continue;

      let candidate = node;
      let bestMatch = null;

      // Find the compact, wide banner wrapper around the text.
      for (let level = 0; level < 7 && candidate; level++, candidate = candidate.parentElement) {
        const rect = candidate.getBoundingClientRect();
        if (
          rect.width >= window.innerWidth * 0.65 &&
          rect.height >= 24 &&
          rect.height <= 100
        ) {
          bestMatch = candidate;
          break;
        }
      }

      // Fallback: remove the nearest small wrapper, never the whole page.
      if (!bestMatch) {
        bestMatch = node;
        for (let i = 0; i < 4 && bestMatch.parentElement; i++) {
          const r = bestMatch.getBoundingClientRect();
          if (r.height >= 24 && r.height <= 100 && r.width >= window.innerWidth * 0.5) break;
          bestMatch = bestMatch.parentElement;
        }
      }

      if (bestMatch && bestMatch !== document.body && bestMatch !== document.documentElement) {
        bestMatch.remove();
        return true;
      }
    }
    return false;
  }

  function start() {
    removeDisclaimerRibbon();

    // The entries page may render its notice after the initial HTML.
    const observer = new MutationObserver(() => removeDisclaimerRibbon());
    observer.observe(document.body, { childList: true, subtree: true });

    // Recheck briefly for delayed client-side rendering, then stop.
    let attempts = 0;
    const timer = window.setInterval(() => {
      removeDisclaimerRibbon();
      attempts += 1;
      if (attempts >= 20) {
        window.clearInterval(timer);
        observer.disconnect();
      }
    }, 500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
