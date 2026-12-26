(function () {
  "use strict";

  var MIN_DISPLAY_SCALE = 0.75;
  var fitQueued = false;
  var resizeTimer = 0;
  var styleInjected = false;

  function ensureOverflowStyle() {
    if (styleInjected || !document.head) return;
    if (document.getElementById("zdd-mathjax-overflow-style")) {
      styleInjected = true;
      return;
    }
    var style = document.createElement("style");
    style.id = "zdd-mathjax-overflow-style";
    style.textContent = 'mjx-container[display="true"].is-math-overflow { overflow-x: auto; overflow-y: hidden; max-width: 100%; scrollbar-width: thin; }';
    document.head.appendChild(style);
    styleInjected = true;
  }

  function availableWidth(mjx) {
    var el = mjx.parentElement;
    while (el && el !== document.body) {
      var style = window.getComputedStyle(el);
      if (style.display !== "inline" && style.display !== "contents") {
        var w = el.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
        if (w > 0) return w;
      }
      el = el.parentElement;
    }
    return 0;
  }

  function fitDisplayMath(scope) {
    var root = scope && scope.querySelectorAll ? scope : document;
    var list = scope && scope.matches && scope.matches('mjx-container[display="true"]')
      ? [scope]
      : Array.prototype.slice.call(root.querySelectorAll('mjx-container[display="true"]'));
    if (!list.length) return;

    var visible = [];
    for (var i = 0; i < list.length; i += 1) {
      var mjx = list[i];
      if (!mjx.closest || !mjx.closest(".md-typeset, .zdd-code-note-body") || mjx.closest(".zdd-lab-output")) continue;
      if (mjx.offsetParent === null) continue;
      if (!mjx.hasAttribute("data-zdd-base-fs")) {
        var inlineFs = mjx.style.fontSize || "";
        var baseFs = inlineFs.indexOf("%") !== -1 ? parseFloat(inlineFs) : 100;
        if (!baseFs || isNaN(baseFs)) baseFs = 100;
        mjx.setAttribute("data-zdd-base-fs", String(baseFs));
        mjx.style.setProperty("--zdd-math-base", baseFs + "%");
      }
      if (mjx.hasAttribute("data-zdd-scaled")) {
        mjx.removeAttribute("data-zdd-scaled");
        mjx.style.removeProperty("--zdd-math-fit");
      }
      mjx.classList.remove("is-math-overflow");
      visible.push(mjx);
    }
    if (!visible.length) return;

    var toScale = [];
    for (var j = 0; j < visible.length; j += 1) {
      var node = visible[j];
      var availW = availableWidth(node);
      if (availW <= 0) continue;
      var mathEl = node.querySelector("mjx-math");
      var rectW = node.getBoundingClientRect().width;
      var mathW = mathEl ? mathEl.getBoundingClientRect().width : 0;
      var naturalW = Math.max(rectW, node.scrollWidth || 0, mathW);
      if (naturalW > availW + 0.5) {
        toScale.push({ mjx: node, availW: availW, naturalW: naturalW });
      }
    }
    if (!toScale.length) return;

    ensureOverflowStyle();
    var overflowCandidates = [];
    for (var k = 0; k < toScale.length; k += 1) {
      var item = toScale[k];
      var fit = Math.min(1, Math.max(MIN_DISPLAY_SCALE, (item.availW - 1) / item.naturalW));
      item.mjx.style.setProperty("--zdd-math-fit", fit.toFixed(4));
      item.mjx.setAttribute("data-zdd-scaled", "1");
      if (fit <= MIN_DISPLAY_SCALE + 1e-4) {
        overflowCandidates.push(item);
      }
    }

    for (var m = 0; m < overflowCandidates.length; m += 1) {
      var candidate = overflowCandidates[m];
      candidate.mjx.classList.add("is-math-overflow");
      var afterW = Math.max(
        candidate.mjx.getBoundingClientRect().width,
        candidate.mjx.scrollWidth || 0
      );
      if (afterW <= candidate.availW + 1.5) {
        candidate.mjx.classList.remove("is-math-overflow");
      }
    }
  }

  function scheduleFit() {
    if (fitQueued) return;
    fitQueued = true;
    window.requestAnimationFrame(function () {
      fitQueued = false;
      fitDisplayMath();
    });
  }

  function scheduleDebouncedFit() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(scheduleFit, 120);
  }

  function zddMathReady() {
    fitDisplayMath();
    if (window.zddEnhanceMathCopy) window.zddEnhanceMathCopy();
    if (document.body) document.body.classList.add("zdd-math-ready");
  }

  window.MathJax = {
    loader: {
      load: ["ui/lazy", "[tex]/boldsymbol"]
    },
    tex: {
      packages: { "[+]": ["boldsymbol"] },
      inlineMath: [["$", "$"], ["\\(", "\\)"]],
      displayMath: [["$$", "$$"], ["\\[", "\\]"]],
      processEscapes: true,
      processEnvironments: true,
      macros: {
        bm: ["\\boldsymbol{#1}", 1]
      }
    },
    options: {
      ignoreHtmlClass: ".*|zdd-mml",
      processHtmlClass: "arithmatex",
      enableMenu: true,
      renderActions: {
        zddFitDisplay: [
          210,
          function () { fitDisplayMath(); return false; },
          function (math) {
            if (math && math.display && math.typesetRoot) {
              fitDisplayMath(math.typesetRoot);
            }
            return false;
          },
          false
        ]
      }
    },
    menuSettings: {
      zoom: "Double-Click"
    },
    startup: {
      pageReady: function () {
        return MathJax.startup.defaultPageReady().then(zddMathReady, zddMathReady);
      }
    }
  };

  window.zddFitDisplayMath = fitDisplayMath;
  window.zddMathMinScale = MIN_DISPLAY_SCALE;
  window.addEventListener("resize", scheduleDebouncedFit, { passive: true });
  document.addEventListener("toggle", function (event) {
    var target = event.target;
    if (target && target.open) scheduleFit();
  }, true);

  function observeLayout() {
    var inner = document.querySelector(".md-content__inner");
    if (!inner || !window.ResizeObserver) return;
    var lastW = inner.getBoundingClientRect().width;
    new ResizeObserver(function (entries) {
      var w = entries[0] ? entries[0].contentRect.width : inner.getBoundingClientRect().width;
      if (Math.abs(w - lastW) > 0.5) {
        lastW = w;
        scheduleFit();
      }
    }).observe(inner);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeLayout, { once: true });
  } else {
    observeLayout();
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(scheduleFit);
  }

  // CDN 失败或过慢时也不要让公式一直不可见
  setTimeout(zddMathReady, 6000);
})();

