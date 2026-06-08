/**
 * Mermaid Diagram Zoom — Click-to-fullscreen with zoom controls
 * Works with MkDocs Material's Mermaid rendering (handles Shadow DOM)
 */

(function () {
  "use strict";

  var currentZoom = 1;
  var ZOOM_STEP = 0.2;
  var ZOOM_MIN = 0.3;
  var ZOOM_MAX = 4;

  // ── Create overlay + controls (once) ──
  var overlay = document.createElement("div");
  overlay.className = "diagram-overlay";
  overlay.innerHTML = '<div class="diagram-overlay__content"></div>';

  var controls = document.createElement("div");
  controls.className = "diagram-zoom-controls";
  controls.innerHTML = [
    '<button data-zoom="out" title="Zoom out (−)">−</button>',
    '<span class="zoom-level">100%</span>',
    '<button data-zoom="in" title="Zoom in (+)">+</button>',
    '<button data-zoom="reset" title="Reset zoom (0)">↺</button>',
    '<button data-zoom="close" title="Close (Esc)">✕</button>',
  ].join("");

  document.body.appendChild(overlay);
  document.body.appendChild(controls);

  var contentEl = overlay.querySelector(".diagram-overlay__content");
  var zoomLabel = controls.querySelector(".zoom-level");

  function setZoom(level) {
    currentZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, level));
    contentEl.style.transform = "scale(" + currentZoom + ")";
    zoomLabel.textContent = Math.round(currentZoom * 100) + "%";
  }

  // Helper: find SVG inside an element, checking Shadow DOM
  function findSvg(el) {
    // Direct SVG child
    var svg = el.querySelector("svg");
    if (svg) return svg;

    // Check Shadow DOM (MkDocs Material renders Mermaid in Shadow roots)
    if (el.shadowRoot) {
      svg = el.shadowRoot.querySelector("svg");
      if (svg) return svg;
    }

    // Check children's shadow roots
    var children = el.querySelectorAll("*");
    for (var i = 0; i < children.length; i++) {
      if (children[i].shadowRoot) {
        svg = children[i].shadowRoot.querySelector("svg");
        if (svg) return svg;
      }
    }
    return null;
  }

  function openOverlay(sourceEl) {
    var svg = findSvg(sourceEl);
    contentEl.innerHTML = "";

    if (svg) {
      var clone = svg.cloneNode(true);
      // Remove fixed dimensions so it fills the overlay
      clone.removeAttribute("width");
      clone.removeAttribute("height");
      clone.style.maxWidth = "92vw";
      clone.style.maxHeight = "85vh";
      clone.style.width = "auto";
      clone.style.height = "auto";
      clone.style.minWidth = "60vw";
      clone.style.display = "block";
      clone.style.margin = "0 auto";
      clone.style.background = "var(--md-default-bg-color, #1e1e2e)";
      clone.style.borderRadius = "12px";
      clone.style.padding = "32px";
      clone.style.border = "1px solid rgba(255,255,255,0.1)";
      contentEl.appendChild(clone);
    } else {
      // Fallback: show a message
      contentEl.innerHTML =
        '<div style="color:#fff;padding:2rem;text-align:center;">Diagram is rendering... Try again in a moment.</div>';
    }

    currentZoom = 1;
    setZoom(1);
    overlay.classList.add("active");
    document.body.style.overflow = "hidden";
  }

  function closeOverlay() {
    overlay.classList.remove("active");
    document.body.style.overflow = "";
    contentEl.innerHTML = "";
  }

  // ── Overlay click to close ──
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay || e.target === contentEl) {
      closeOverlay();
    }
  });

  // ── Zoom controls ──
  controls.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    e.stopPropagation();
    var action = btn.dataset.zoom;
    if (action === "in") setZoom(currentZoom + ZOOM_STEP);
    else if (action === "out") setZoom(currentZoom - ZOOM_STEP);
    else if (action === "reset") setZoom(1);
    else if (action === "close") closeOverlay();
  });

  // ── Keyboard shortcuts ──
  document.addEventListener("keydown", function (e) {
    if (!overlay.classList.contains("active")) return;
    if (e.key === "Escape") closeOverlay();
    else if (e.key === "+" || e.key === "=") setZoom(currentZoom + ZOOM_STEP);
    else if (e.key === "-" || e.key === "_") setZoom(currentZoom - ZOOM_STEP);
    else if (e.key === "0") setZoom(1);
  });

  // ── Mouse wheel zoom ──
  overlay.addEventListener(
    "wheel",
    function (e) {
      e.preventDefault();
      setZoom(currentZoom + (e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP));
    },
    { passive: false }
  );

  // ── Attach click handlers to Mermaid containers ──
  function attachClickHandlers() {
    var containers = document.querySelectorAll("pre.mermaid, .mermaid");
    containers.forEach(function (el) {
      if (el.dataset.zoomBound) return;

      // Check if this element has a rendered SVG (direct or in shadow)
      var svg = findSvg(el);
      if (!svg) return;

      el.dataset.zoomBound = "true";
      el.addEventListener("click", function (evt) {
        evt.stopPropagation();
        openOverlay(el);
      });
    });
  }

  // ── Init: retry multiple times for async Mermaid rendering ──
  function init() {
    [500, 1500, 3000, 5000, 8000].forEach(function (delay) {
      setTimeout(attachClickHandlers, delay);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Watch for dynamic DOM changes (MkDocs instant navigation)
  new MutationObserver(function () {
    setTimeout(attachClickHandlers, 800);
  }).observe(document.body, { childList: true, subtree: true });
})();
