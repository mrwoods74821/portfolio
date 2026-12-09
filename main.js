// The collage is a fixed 220.4vw design canvas; this block scales it
// uniformly (--art-k from its top edge) so its TOP sits at the top of
// the page and its rubble BOTTOM lands exactly on the bottom of the
// page, no matter how tall the deck grows. Runs before the opening
// logic because the start anchor needs the scale factor.
(function () {
  const art = document.querySelector(".art");
  const scene = document.querySelector(".scene");
  function fitArt() {
    if (!art || !scene) return;
    const design = window.innerWidth * 2.204;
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

// The visit opens on the second-to-bottom image (the wall), one
// viewport above the rubble. This block runs FIRST so the opening
// position exists before any hero/appear logic reads scrollY.
// The FIRST scroll gesture glides all the way to the top, then this
// feature switches off for good and scrolling is completely free.
// The start hint fades on that first gesture and never returns until
// reload.
(function () {
  const DURATION_MS = 700;
  const NAV_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
  let off = false;
  let userActed = false;
  let gliding = false;
  const hint = document.querySelector(".hint");

  const prefersReducedMotion =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function scrollToStart() {
    if (!userActed) {
      if (window.__fitArt) window.__fitArt();
      // measure against the scene (the art), not the whole page: the
      // flat #121918 below-fold band lives *after* the bottom image
      const sceneEl = document.querySelector(".scene");
      const max = (sceneEl ? sceneEl.offsetHeight : document.documentElement.scrollHeight) - window.innerHeight;
      // open on the wall with the rubble below it, exactly as before
      // the deck existed: the window's bottom sits 40% into the
      // rubble band (rubble image is 49.7vw tall, scaled with the
      // collage by --art-k)
      const rubble = window.innerWidth * 0.497 * (window.__artK || 1);
      window.scrollTo(0, Math.max(0, Math.round(max - rubble * 0.6)));
    }
  }

  // While the glide owns the scroll position, native scroll input must
  // not touch it: an un-prevented wheel delta lands on top of the
  // glide's scrollTo and the page visibly jumps (jitter). These
  // listeners stay attached for the life of the page but only act
  // during the glide; afterwards all input scrolls freely.
  window.addEventListener("wheel", function (e) {
    if (gliding && e.cancelable) e.preventDefault();
  }, { passive: false });
  window.addEventListener("touchmove", function (e) {
    if (gliding && e.cancelable) e.preventDefault();
  }, { passive: false });
  window.addEventListener("keydown", function (e) {
    if (gliding && NAV_KEYS.includes(e.key) && e.cancelable) e.preventDefault();
  });

  function markUser(e) {
    if (!userActed) userActed = true;
    if (off) return;
    if (e && e.type === "keydown") {
      if (!NAV_KEYS.includes(e.key)) return;
    }
    if (e && e.cancelable) e.preventDefault(); // also neutralizes the activating gesture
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
      if (window.__driftUpdate) window.__driftUpdate();
      return;
    }
    gliding = true;
    const t0 = performance.now();
    let expected = from; // where we last told the page to be
    function step(now) {
      const p = Math.min(1, (now - t0) / DURATION_MS);
      const eased = 1 - Math.pow(1 - p, 3);
      // If a stray wheel delta still moved the page despite
      // preventDefault (compositor races), fold that delta into the
      // path instead of snapping back against it. The user's input is
      // honoured; the schedule (700ms, ease-out) is unchanged.
      const y = window.scrollY;
      if (y !== expected) from = Math.max(0, from + (y - expected));
      const target = Math.round(from * (1 - eased));
      expected = target;
      window.scrollTo(0, target);
      // apply the layer drift in THIS frame from THIS scroll position;
      // waiting for the scroll event would paint the transform up to
      // 40px stale on the opening (fastest) frames of the glide
      if (window.__driftUpdate) window.__driftUpdate();
      if (p < 1) {
        requestAnimationFrame(step);
      } else {
        gliding = false;
      }
    }
    requestAnimationFrame(step);
  }

  window.addEventListener("wheel", markUser, { passive: false });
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
  const railsEl = Array.prototype.slice.call(document.querySelectorAll(".rail"));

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
    // map drift over the SCENE range, not the whole page: the flat
    // #121918 below-fold band after the bottom image must not push the
    // collage past its approved full drift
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
    // rails fade out before the hero zone: near the top of the page the
    // thumbnails disappear entirely, so nothing overlaps the PORTFOLIO
    const railFade = Math.max(0, Math.min(1, (sy - innerHeight * 0.45) / (innerHeight * 0.4)));
    railsEl.forEach(function (r) {
      r.style.opacity = String(railFade);
      r.style.pointerEvents = railFade > 0.05 ? "auto" : "none";
    });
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
