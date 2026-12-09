// The collage is a fixed 220.4vw design canvas; this block scales it
// uniformly (--art-k from its top edge) so its TOP sits at the top of
// the page and its rubble BOTTOM lands exactly on the bottom of the
// page, no matter how tall the deck grows. Runs before the opening
// logic because the start anchor needs the scale factor.
(function () {
  const art = document.querySelector(".art");
  const scene = document.querySelector(".scene");
  // the rubble layer hangs below the canvas (see .art .rubble, -6vw);
  // include that drop in the design height so the rubble's REAL bottom
  // is what lands on the bottom of the page (no clipping at the end)
  const RUBBLE_DROP_VW = 6;
  function fitArt() {
    if (!art || !scene) return;
    const design = window.innerWidth * (2.204 + RUBBLE_DROP_VW / 100);
    const k = Math.max(1, scene.offsetHeight / design);
    window.__artK = k;
    art.style.setProperty("--art-k", String(k));
  }
  window.__fitArt = fitArt;
  fitArt();
  if ("ResizeObserver" in window) {
    new ResizeObserver(fitArt).observe(scene);
  }
  window.addEventListener("resize", fitArt);
  window.addEventListener("load", fitArt);
})();

// The page simply starts at the top (scrollRestoration is manual in
// the head); no opening view or glide anymore.

// Artwork scrolls naturally; each layer additionally drifts with scroll
// by its data-par factor (direct mapping, no easing => no drag feeling).
// The hero fades on scroll. Its appear effect plays ONCE, on the first
// arrival at the top of the page, and never again until reload.
(function () {
  const layers = Array.from(document.querySelectorAll(".layer[data-par]"));
  const params = layers.map((el) => parseFloat(el.dataset.par) || 0);
  const hero = document.querySelector(".hero");
  let ticking = false;
  let heroAppeared = false;

  function update() {
    ticking = false;
    const sy = window.scrollY;
    // The collage is bottom-pinned in the scene, so drift is mapped
    // across the WHOLE scroll range: 0 at the top of the page (the
    // approved hero view), the original full drift
    // (220.4vw - viewport height) at the very bottom (the approved
    // wall+rubble opening). Layers keep moving while the artwork is
    // in view, at any deck length.
    const cap = Math.max(0, innerWidth * 2.204 - innerHeight);
    // map drift over the SCENE range so the collage never exceeds its
    // approved full drift
    const sceneEl = document.querySelector(".scene");
    const max = Math.max(1, (sceneEl ? sceneEl.offsetHeight : document.documentElement.scrollHeight) - innerHeight);
    const eff = max > 0 ? (Math.min(Math.max(sy, 0), max) / max) * cap : 0;
    layers.forEach((el, i) => {
      el.style.transform = "translate3d(0, " + (eff * params[i]).toFixed(1) + "px, 0)";
    });
    if (hero) {
      hero.style.opacity = Math.max(0, 1 - sy / (window.innerHeight * 0.7));
      if (!heroAppeared && sy <= 2) {
        // the one-time appear effect, on first arrival at the top
        heroAppeared = true;
        hero.classList.add("reveal");
      }
    }
  }

  // the opening glide drives scrollTo itself and calls this back inside
  // the same animation frame, so scroll position and drift paint together
  window.__driftUpdate = update;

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

// Tab switching removed with the multi-panel deck layout.
