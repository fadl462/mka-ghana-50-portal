/* Remove the public entries notice ribbon shown above “Explore entries”. */
(() => {
  const notice = "Community likes are for appreciation only. Official competition results are determined by the appointed judges.";

  function removeNotice() {
    for (const el of document.querySelectorAll("body *")) {
      if (el.children.length > 3) continue;
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      if (!text.includes(notice)) continue;

      let target = el;
      // Move to the nearest compact wrapper so the whole ribbon disappears.
      for (let i = 0; i < 4 && target.parentElement; i++) {
        const r = target.getBoundingClientRect();
        if (r.height >= 20 && r.height <= 110 && r.width > 300) break;
        target = target.parentElement;
      }
      target.remove();
      return;
    }
  }

  const boot = () => {
    removeNotice();
    const observer = new MutationObserver(removeNotice);
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 10000);
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
