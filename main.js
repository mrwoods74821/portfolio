// Artwork scrolls naturally; each layer additionally drifts with scroll
// by its data-par factor (direct mapping, no easing => no drag feeling).
// The hero fades on scroll.
(function () {
  const layers = Array.from(document.querySelectorAll(".layer[data-par]"));
  const params = layers.map((el) => parseFloat(el.dataset.par) || 0);
  const hero = document.querySelector(".hero");
  let ticking = false;

  function update() {
    ticking = false;
    const sy = window.scrollY;
    layers.forEach((el, i) => {
      el.style.transform = "translate3d(0, " + (sy * params[i]).toFixed(1) + "px, 0)";
    });
    if (hero) {
      hero.style.opacity = Math.max(0, 1 - sy / (window.innerHeight * 0.7));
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
