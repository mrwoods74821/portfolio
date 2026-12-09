// Artwork scrolls naturally; each layer additionally drifts with scroll
// by its data-par factor (direct mapping, no easing => no drag feeling).
// The hero fades on scroll and replays its appear effect whenever the
// page returns to the top.
(function () {
  const layers = Array.from(document.querySelectorAll(".layer[data-par]"));
  const params = layers.map((el) => parseFloat(el.dataset.par) || 0);
  const hero = document.querySelector(".hero");
  let ticking = false;
  let wasAway = false;

  function reveal() {
    if (!hero) return;
    hero.classList.remove("reveal");
    void hero.offsetWidth; // restart the animation
    hero.classList.add("reveal");
  }

  function update() {
    ticking = false;
    const sy = window.scrollY;
    layers.forEach((el, i) => {
      el.style.transform = "translate3d(0, " + (sy * params[i]).toFixed(1) + "px, 0)";
    });
    if (hero) {
      hero.style.opacity = Math.max(0, 1 - sy / (window.innerHeight * 0.7));
      if (sy > window.innerHeight * 0.5) wasAway = true;
      else if (wasAway && sy <= 2) {
        wasAway = false;
        reveal();
      }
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
  reveal(); // play once on load
  update();
})();

// One-time courtesy scroll: the FIRST upward scroll deep on the page
// glides to the top, then this feature switches off for good and
// scrolling is completely free.
(function () {
  const DURATION_MS = 450;
  const IGNORE_JITTER = 2;
  const ARM_ABOVE = 40;
  let lastY = window.scrollY;
  let off = false;

  const prefersReducedMotion =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function cleanup() {
    off = true;
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("keydown", onKey);
  }

  function glideToTop() {
    cleanup();
    const from = window.scrollY;
    if (prefersReducedMotion || from <= 1) {
      window.scrollTo(0, 0);
      return;
    }
    const t0 = performance.now();
    function step(now) {
      const p = Math.min(1, (now - t0) / DURATION_MS);
      const eased = 1 - Math.pow(1 - p, 3);
      window.scrollTo(0, Math.round(from * (1 - eased)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function onScroll() {
    if (off) return;
    const y = window.scrollY;
    if (y < lastY - IGNORE_JITTER && lastY > ARM_ABOVE) glideToTop();
    lastY = y;
  }

  function onWheel(e) {
    if (off) return;
    if (e.deltaY < 0 && window.scrollY > ARM_ABOVE) glideToTop();
  }

  function onKey(e) {
    if (off) return;
    if (["ArrowUp", "PageUp", "Home"].includes(e.key) && window.scrollY > ARM_ABOVE) {
      glideToTop();
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("keydown", onKey);
})();
