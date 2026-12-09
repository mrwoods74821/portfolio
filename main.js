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

// The visit opens on the second-to-bottom image (the wall), one
// viewport above the rubble. The FIRST scroll gesture glides all the
// way to the top, then this feature switches off for good and
// scrolling is completely free. The start hint fades on that first
// gesture and never returns until reload.
(function () {
  const DURATION_MS = 700;
  let off = false;
  let userActed = false;
  const hint = document.querySelector(".hint");

  const prefersReducedMotion =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function scrollToStart() {
    if (!userActed) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      window.scrollTo(0, Math.max(0, Math.round(max - window.innerHeight * 0.65)));
    }
  }

  function markUser(e) {
    if (!userActed) userActed = true;
    if (off) return;
    if (e && e.type === "keydown") {
      const nav = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
      if (!nav.includes(e.key)) return;
    }
    if (hint) hint.classList.add("hidden");
    glideToTop();
  }

  function cleanup() {
    off = true;
    window.removeEventListener("wheel", markUser);
    window.removeEventListener("touchstart", markUser);
    window.removeEventListener("keydown", markUser);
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

  window.addEventListener("wheel", markUser, { passive: true });
  window.addEventListener("touchstart", markUser, { passive: true });
  window.addEventListener("keydown", markUser);

  // park at the opening view now, and again once every image has
  // loaded (image load grows the page; only if the user hasn't grabbed
  // scroll yet)
  scrollToStart();
  requestAnimationFrame(scrollToStart);
  window.addEventListener("load", scrollToStart);
  // safety net: late restorations can still land after load on some
  // browsers; re-anchor once shortly after, only if untouched
  setTimeout(scrollToStart, 400);
})();
