(function () {
  "use strict";

  var fitQueued = false;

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
        mjx.style.transform = "";
        mjx.style.transformOrigin = "";
        mjx.style.marginBottom = "";
      }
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
        toScale.push({ mjx: node, mathEl: mathEl, availW: availW, naturalW: naturalW });
      }
    }
    if (!toScale.length) return;

    for (var k = 0; k < toScale.length; k += 1) {
      var item = toScale[k];
      var fit = Math.min(1, Math.max(0.1, (item.availW - 1) / item.naturalW));
      item.mjx.style.setProperty("--zdd-math-fit", fit.toFixed(4));
      item.mjx.setAttribute("data-zdd-scaled", "1");
    }

    var clamped = [];
    for (var m = 0; m < toScale.length; m += 1) {
      var s = toScale[m];
      var afterRect = s.mjx.getBoundingClientRect();
      var afterMathW = s.mathEl ? s.mathEl.getBoundingClientRect().width : 0;
      var afterW = Math.max(afterRect.width, afterMathW);
      if (afterW > s.availW + 1.5 && afterRect.height > 0) {
        clamped.push({ mjx: s.mjx, availW: s.availW, afterW: afterW, afterH: afterRect.height });
      }
    }
    for (var n = 0; n < clamped.length; n += 1) {
      var c = clamped[n];
      var rem = Math.min(1, Math.max(0.1, (c.availW - 1) / c.afterW));
      c.mjx.style.transformOrigin = "left top";
      c.mjx.style.transform = "scale(" + rem.toFixed(4) + ")";
      c.mjx.style.marginBottom = "calc(1rem - " + (c.afterH * (1 - rem)).toFixed(1) + "px)";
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

  function zddMathReady() {
    fitDisplayMath();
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
  window.addEventListener("resize", scheduleFit, { passive: true });
  document.addEventListener("toggle", function (event) {
    var target = event.target;
    if (target && target.open) fitDisplayMath(target);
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

