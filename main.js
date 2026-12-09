// Scroll-driven parallax: layers sink at depth-based rates.
// Closer layers (larger data-drop) sink faster, so they slide
// across the layers behind them as the page scrolls.
(function () {
  const layers = Array.from(document.querySelectorAll(".layer"));
  const hero = document.querySelector(".hero");
  const maxScroll = () =>
    Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  let ticking = false;

  function update() {
    ticking = false;
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll()));
    const vh = window.innerHeight / 100;
    for (const el of layers) {
      const drop = parseFloat(el.dataset.drop) || 0;
      el.style.setProperty("--ty", (p * drop * vh).toFixed(1) + "px");
    }
    if (hero) {
      hero.style.opacity = Math.max(0, 1 - window.scrollY / (window.innerHeight * 0.7));
    }
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  update();
})();

// Snap-back: any upward scroll at all jumps straight to the very top.
(function () {
  const TOLERANCE = 2;   // px of jitter ignored
  const ARM_ABOVE = 40;  // only engages once this far down the page
  let lastY = window.scrollY;
  let snapping = false;

  window.addEventListener("scroll", function () {
    const y = window.scrollY;
    if (snapping) {
      if (y === 0) snapping = false;
      lastY = y;
      return;
    }
    if (lastY > ARM_ABOVE && y < lastY - TOLERANCE) {
      snapping = true;
      window.scrollTo(0, 0); // instant
    }
    lastY = y;
  }, { passive: true });
})();
