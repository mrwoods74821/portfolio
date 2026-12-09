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

// Scroll up at all => glide smoothly and quickly back to the very top.
(function () {
  const DURATION_MS = 450;          // full glide time to the top
  const IGNORE_JITTER = 2;          // px of jitter ignored
  const ARM_ABOVE = 40;             // only engages this far down the page
  let lastY = window.scrollY;
  let animId = null;

  const prefersReducedMotion =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function stopAnim() {
    if (animId !== null) {
      cancelAnimationFrame(animId);
      animId = null;
    }
  }

  function glideToTop() {
    stopAnim();
    const from = window.scrollY;
    if (prefersReducedMotion || from <= 1) {
      window.scrollTo(0, 0);
      return;
    }
    const t0 = performance.now();
    function step(now) {
      const p = Math.min(1, (now - t0) / DURATION_MS);
      const eased = 1 - Math.pow(1 - p, 3); // ease-out cubic: fast start, soft landing
      window.scrollTo(0, Math.round(from * (1 - eased)));
      if (p < 1) {
        animId = requestAnimationFrame(step);
      } else {
        animId = null;
        lastY = 0;
      }
    }
    animId = requestAnimationFrame(step);
  }

  window.addEventListener("scroll", function () {
    const y = window.scrollY;
    if (animId !== null) {
      // glide in progress: a deliberate downward input cancels it,
      // anything else is the glide's own scroll events
      lastY = y;
      return;
    }
    if (y < lastY - IGNORE_JITTER) {
      if (lastY > ARM_ABOVE) glideToTop();
      lastY = y;
    } else {
      lastY = y;
    }
  }, { passive: true });

  // catch upward wheel/keys even when jitter keeps them under the threshold
  window.addEventListener("wheel", function (e) {
    if (e.deltaY < 0 && window.scrollY > ARM_ABOVE && animId === null) {
      glideToTop();
    }
  }, { passive: true });

  window.addEventListener("keydown", function (e) {
    const up = ["ArrowUp", "PageUp", "Home"].includes(e.key);
    if (up && window.scrollY > ARM_ABOVE && animId === null) {
      glideToTop();
    }
  });
})();
