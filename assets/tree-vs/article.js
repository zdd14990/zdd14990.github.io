(function () {
  "use strict";

  // Initial language selection and math layout can move a deep link by several screens.
  const hash = location.hash;
  if (!hash) return;
  const target = document.getElementById(hash.slice(1));
  if (!target || target.hidden) return;

  const controller = new AbortController();
  for (const type of ["wheel", "touchstart", "keydown", "pointerdown"]) {
    window.addEventListener(type, () => controller.abort(), { passive: true, signal: controller.signal });
  }
  window.addEventListener("load", async () => {
    await document.fonts.ready;
    requestAnimationFrame(() => {
      if (!controller.signal.aborted && location.hash === hash && !target.hidden) {
        target.scrollIntoView({ behavior: "instant", block: "start" });
      }
      controller.abort();
    });
  }, { once: true });
})();
