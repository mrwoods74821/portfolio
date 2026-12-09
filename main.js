// Scroll-driven parallax: layers sink into a stacked deck.
// Layer i's top edge lands at i*22vh. Each layer travels on its own
// time window (farther layers dock first) so the deck opens top-down
// instead of every image crawling over every other one.
(function () {
  const layers = Array.from(document.querySelectorAll(".layer"));
  const hero = document.querySelector(".hero");
  const BAND_VH = 88 / Math.max(1, layers.length - 1);
  // start/finish times per layer: sky fixed; farther layers dock first,
  // closer layers hold their composed spot until it is their turn
  const START = [0, 0, 0.1, 0.2, 0.55];
  const FINISH = [0, 0.3, 0.5, 0.8, 1];
  const maxScroll = () =>
    Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

  // initial top edges, measured before any transform is applied
  const tops0 = layers.map((el) => el.getBoundingClientRect().top);

  let ticking = false;

  function update() {
    ticking = false;
    const p = Math.min(1, Math.max(0, window.scrollY / maxScroll()));
    const vh = window.innerHeight / 100;
    layers.forEach((el, i) => {
      const slot = i * BAND_VH * vh;
      const start = START[i] !== undefined ? START[i] : 0;
      const finish = FINISH[i] !== undefined ? FINISH[i] : 1;
      let local = finish <= start ? 1 : (p - start) / (finish - start);
      local = Math.min(1, Math.max(0, local));
      local = local * local * (3 - 2 * local); // smoothstep
      el.style.setProperty("--ty", ((slot - tops0[i]) * local).toFixed(1) + "px");
    });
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
