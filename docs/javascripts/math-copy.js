(function() {
  "use strict";

  // Click (or tap) a rendered formula to copy its LaTeX source.
  var SKIP = "a, button, input, textarea, select, label, [contenteditable], .zdd-no-math-copy, .zdd-math-copy-btn";
  var BLOCK_FORMULA = "div.zdd-mml[data-tex], mjx-container[display=\"true\"]";
  var MIN_STATIC_SCALE = 0.75;
  var DRAG_THRESHOLD_PX = 10;
  var DOUBLE_TAP_WINDOW_MS = 350;
  var SCROLL_GUARD_MS = 180;
  var toast = null;
  var toastTimer = 0;
  var styleInjected = false;

  var pointerState = { active: false, id: null, x: 0, y: 0, moved: false, lastDragAt: 0 };
  var touchState = { active: false, x: 0, y: 0, moved: false, lastDragAt: 0 };
  var lastScrollAt = 0;
  var lastTap = { target: null, time: 0 };

  var COPY_ICON_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">'
    + '<rect x="5.5" y="5.5" width="8" height="8"/>'
    + '<path d="M10.5 5.5V3a.5.5 0 0 0-.5-.5H3a.5.5 0 0 0-.5.5v7a.5.5 0 0 0 .5.5h2.5"/>'
    + '</svg>';

  var SCROLL_HINT_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true">'
    + '<path d="M5.5 4.5L2 8l3.5 3.5M10.5 4.5L14 8l-3.5 3.5M2.5 8h11"/>'
    + '</svg>';

  var FADE_CHEVRON_SVG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">'
    + '<path d="M6 3.5L10.5 8 6 12.5"/>'
    + '</svg>';

  function injectCopyButtonStyle() {
    if (styleInjected || !document.head) return;
    if (document.getElementById("zdd-math-copy-style")) {
      styleInjected = true;
      return;
    }
    var style = document.createElement("style");
    style.id = "zdd-math-copy-style";
    style.textContent = [
      ".zdd-math-copy-stage, .zdd-math-copy-wrap { position: relative; max-width: 100%; }",
      "mjx-container[display=\"true\"].is-math-overflow { overflow-x: auto; overflow-y: hidden; max-width: 100%; scrollbar-width: thin; }",
      "@media (hover: none) and (pointer: coarse) {",
      "  div.zdd-mml:not(.zdd-math-scrollable) .zdd-math-copy-btn,",
      "  mjx-container[display=\"true\"] > .zdd-math-copy-btn { opacity: 0.72; }",
      "}",
      "@media (prefers-reduced-motion: reduce) {",
      "  .zdd-math-copy-btn, .zdd-math-fade-right { transition: none; }",
      "}"
    ].join("\n");
    document.head.appendChild(style);
    styleInjected = true;
  }

  function texFor(container) {
    if (container && container.hasAttribute("data-tex")) {
      return container.getAttribute("data-tex") || null;
    }
    var math = window.MathJax;
    var doc = math && math.startup && math.startup.document;
    if (!doc || !doc.getMathItemsWithin) return null;
    var items = doc.getMathItemsWithin(container);
    for (var i = 0; i < items.length; i += 1) {
      if (items[i].typesetRoot === container) {
        var tex = String(items[i].math || "").trim();
        if (!tex) return null;
        return items[i].display ? "$$\n" + tex + "\n$$" : "$" + tex + "$";
      }
    }
    return null;
  }

  function fallbackCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (error) {}
    area.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error("copy failed"));
  }

  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function() { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }

  function showToast(message, x, y) {
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "zdd-math-copy-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.style.left = Math.max(8, Math.min(x, window.innerWidth - 120)) + "px";
    toast.style.top = Math.max(8, y - 36) + "px";
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function() { toast.classList.remove("is-visible"); }, 1200);
  }

  function eligible(container) {
    if (!container || document.body.classList.contains("lab-layout")) return false;
    if (container.closest(SKIP)) return false;
    var selection = window.getSelection && window.getSelection();
    return !(selection && !selection.isCollapsed && String(selection).trim());
  }

  function isMathZoomed(container) {
    if (!container) return false;
    if (container.closest && container.closest("[data-mjx-zoom], .MJX_Zoom, .mjx-zoom, [aria-expanded=\"true\"][role=\"dialog\"]")) {
      return true;
    }
    if (container.hasAttribute && (container.hasAttribute("data-mjx-zoom") || container.classList.contains("mjx-zoom"))) {
      return true;
    }
    var jax = container._jax;
    if (jax && jax.zoom && jax.zoom !== "None") return true;
    return false;
  }

  function formulaCoords(event, container) {
    if (event && typeof event.clientX === "number" && typeof event.clientY === "number" && (event.clientX !== 0 || event.clientY !== 0)) {
      return { x: event.clientX, y: event.clientY };
    }
    if (container && container.getBoundingClientRect) {
      var rect = container.getBoundingClientRect();
      return { x: Math.min(window.innerWidth - 120, rect.right - 16), y: rect.top };
    }
    return { x: 16, y: 48 };
  }

  function triggerCopy(container, event) {
    var tex = texFor(container);
    if (!tex) return;
    var pos = formulaCoords(event, container);
    copy(tex).then(function() {
      showToast("已复制 LaTeX", pos.x, pos.y);
    }, function() {
      showToast("复制失败", pos.x, pos.y);
    });
  }

  function createCopyButton(container) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "zdd-math-copy-btn zdd-no-math-copy";
    btn.setAttribute("aria-label", "复制公式 LaTeX");
    btn.setAttribute("title", "复制 LaTeX");
    var icon = document.createElement("span");
    icon.className = "zdd-math-btn-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = COPY_ICON_SVG;
    var label = document.createElement("span");
    label.textContent = "复制 LaTeX";
    btn.appendChild(icon);
    btn.appendChild(label);
    btn.addEventListener("click", function(event) {
      event.preventDefault();
      event.stopPropagation();
      triggerCopy(container, event);
    });
    return btn;
  }

  function ensureStaticStage(wrap, math) {
    var existing = wrap.querySelector && wrap.querySelector(".zdd-math-copy-stage");
    if (existing && existing._zddScroller) return existing;

    var stage = document.createElement("div");
    stage.className = "zdd-math-copy-stage";

    var toolbar = document.createElement("div");
    toolbar.className = "zdd-math-toolbar";

    var hint = document.createElement("span");
    hint.className = "zdd-math-scroll-hint";
    hint.setAttribute("aria-label", "可左右滑动查看完整公式");
    var hintIcon = document.createElement("span");
    hintIcon.className = "zdd-math-btn-icon";
    hintIcon.setAttribute("aria-hidden", "true");
    hintIcon.innerHTML = SCROLL_HINT_SVG;
    var hintText = document.createElement("span");
    hintText.textContent = "可左右滑动";
    hint.appendChild(hintIcon);
    hint.appendChild(hintText);
    toolbar.appendChild(hint);

    if (!document.body || !document.body.classList.contains("lab-layout")) {
      toolbar.appendChild(createCopyButton(wrap));
      wrap.setAttribute("data-zdd-copy-btn-ready", "1");
      wrap.setAttribute("data-zdd-copy", "");
      wrap.removeAttribute("title");
    }

    var viewport = document.createElement("div");
    viewport.className = "zdd-math-viewport";

    var scroller = document.createElement("div");
    scroller.className = "zdd-math-scroller";

    var fade = document.createElement("div");
    fade.className = "zdd-math-fade-right";
    fade.setAttribute("aria-hidden", "true");
    fade.innerHTML = FADE_CHEVRON_SVG;

    var track = document.createElement("div");
    track.className = "zdd-math-track";
    var thumb = document.createElement("div");
    thumb.className = "zdd-math-thumb";
    track.appendChild(thumb);

    wrap.insertBefore(stage, math);
    scroller.appendChild(math);
    viewport.appendChild(scroller);
    viewport.appendChild(fade);
    stage.appendChild(toolbar);
    stage.appendChild(viewport);
    stage.appendChild(track);

    function updateThumb() {
      var scrollW = scroller.scrollWidth || 0;
      var clientW = scroller.clientWidth || 0;
      var maxScroll = scrollW - clientW;
      if (maxScroll <= 1) {
        fade.style.opacity = "0";
        track.style.display = "none";
        return;
      }
      track.style.display = "";
      var visRatio = Math.max(0.22, Math.min(0.85, clientW / scrollW));
      var scrollLeft = scroller.scrollLeft || 0;
      var pct = Math.max(0, Math.min(1, scrollLeft / maxScroll));
      thumb.style.width = (visRatio * 100).toFixed(1) + "%";
      thumb.style.left = (pct * (1 - visRatio) * 100).toFixed(1) + "%";
      fade.style.opacity = pct > 0.94 ? String(Math.max(0, (1 - pct) / 0.06)) : "1";
    }

    scroller.addEventListener("scroll", updateThumb, { passive: true });
    stage._zddScroller = scroller;
    stage._zddUpdateThumb = updateThumb;
    return stage;
  }

  function markCopyable(container) {
    if (!container || container.hasAttribute("data-zdd-copy") || !eligible(container)) return;
    container.setAttribute("data-zdd-copy", "");
    if (!container.hasAttribute("title")) {
      container.setAttribute("title", "点击复制 LaTeX");
    }
    if (container.matches && container.matches(BLOCK_FORMULA)) {
      ensureBlockCopyButton(container);
    }
  }

  function ensureBlockCopyButton(container) {
    if (!container || container.hasAttribute("data-zdd-copy-btn-ready")) return;
    if (container.closest && container.closest(SKIP)) return;
    if (document.body && document.body.classList.contains("lab-layout")) return;
    if (!texFor(container)) return;

    if (container.matches("div.zdd-mml[data-tex]")) {
      var displayMath = container.querySelector("math.tml-display");
      if (displayMath) {
        ensureStaticStage(container, displayMath);
        return;
      }
    }

    container.appendChild(createCopyButton(container));
    container.setAttribute("data-zdd-copy-btn-ready", "1");
    container.setAttribute("data-zdd-copy", "");
    container.removeAttribute("title");
  }

  function enhanceBlockCopyButtons(scope) {
    injectCopyButtonStyle();
    var root = scope && scope.querySelectorAll ? scope : document;
    var blocks = root.querySelectorAll(BLOCK_FORMULA);
    for (var i = 0; i < blocks.length; i += 1) {
      ensureBlockCopyButton(blocks[i]);
    }
  }

  document.addEventListener("pointerdown", function(event) {
    if (event.button !== 0 && event.pointerType === "mouse") {
      pointerState.active = false;
      return;
    }
    pointerState.active = true;
    pointerState.id = event.pointerId;
    pointerState.x = event.clientX;
    pointerState.y = event.clientY;
    pointerState.moved = false;
  }, { capture: true, passive: true });

  document.addEventListener("pointermove", function(event) {
    if (!pointerState.active || (pointerState.id !== null && event.pointerId !== pointerState.id)) return;
    if (Math.hypot(event.clientX - pointerState.x, event.clientY - pointerState.y) > DRAG_THRESHOLD_PX) {
      pointerState.moved = true;
    }
  }, { capture: true, passive: true });

  document.addEventListener("pointerup", function() {
    if (pointerState.active && pointerState.moved) {
      pointerState.lastDragAt = Date.now();
    }
    pointerState.active = false;
    pointerState.id = null;
    pointerState.moved = false;
  }, { capture: true, passive: true });

  document.addEventListener("pointercancel", function() {
    pointerState.active = false;
    pointerState.id = null;
    pointerState.moved = false;
  }, { capture: true, passive: true });

  document.addEventListener("touchstart", function(event) {
    var touch = event.touches && event.touches[0];
    if (!touch) return;
    touchState.active = true;
    touchState.x = touch.clientX;
    touchState.y = touch.clientY;
    touchState.moved = false;
  }, { capture: true, passive: true });

  document.addEventListener("touchmove", function(event) {
    var touch = event.touches && event.touches[0];
    if (!touchState.active || !touch) return;
    if (Math.hypot(touch.clientX - touchState.x, touch.clientY - touchState.y) > DRAG_THRESHOLD_PX) {
      touchState.moved = true;
    }
  }, { capture: true, passive: true });

  document.addEventListener("touchend", function() {
    if (touchState.active && touchState.moved) {
      touchState.lastDragAt = Date.now();
    }
    touchState.active = false;
    touchState.moved = false;
  }, { capture: true, passive: true });

  document.addEventListener("touchcancel", function() {
    touchState.active = false;
    touchState.moved = false;
  }, { capture: true, passive: true });

  document.addEventListener("scroll", function(event) {
    var target = event.target;
    if (target && target.closest && target.closest(".is-math-overflow, .zdd-math-scroller, .zdd-mml, mjx-container")) {
      lastScrollAt = Date.now();
    }
  }, { capture: true, passive: true });

  document.addEventListener("click", function(event) {
    if (event.button !== 0 || event.defaultPrevented) return;
    var now = Date.now();
    if (pointerState.moved || touchState.moved) return;
    if (now - pointerState.lastDragAt < 400 || now - touchState.lastDragAt < 400 || now - lastScrollAt < SCROLL_GUARD_MS) {
      return;
    }
    if (event.detail >= 2) return;
    var container = event.target.closest && event.target.closest(".zdd-mml[data-tex], mjx-container");
    if (!eligible(container)) return;
    if (isMathZoomed(container)) return;
    if (lastTap.target === container && now - lastTap.time < DOUBLE_TAP_WINDOW_MS) {
      lastTap.target = null;
      lastTap.time = 0;
      return;
    }
    lastTap.target = container;
    lastTap.time = now;
    triggerCopy(container, event);
  });

  document.addEventListener("mouseover", function(event) {
    var container = event.target.closest && event.target.closest(".zdd-mml[data-tex], mjx-container");
    if (container) markCopyable(container);
  });

  document.addEventListener("focusin", function(event) {
    var container = event.target.closest && event.target.closest(BLOCK_FORMULA);
    if (container) ensureBlockCopyButton(container);
  });

  var fitPending = false;
  var resizeTimer = 0;

  function fitStaticMath(scope) {
    injectCopyButtonStyle();
    var root = scope && scope.querySelectorAll ? scope : document;
    var blocks = root.querySelectorAll("div.zdd-mml math.tml-display");
    if (!blocks.length) return;
    var visible = [];
    for (var i = 0; i < blocks.length; i += 1) {
      var m = blocks[i];
      var wrap = m.closest ? m.closest("div.zdd-mml") : m.parentElement;
      if (!wrap || wrap.offsetParent === null) continue;
      if (m.hasAttribute("data-zdd-mml-scaled")) {
        m.removeAttribute("data-zdd-mml-scaled");
        m.style.fontSize = "";
      }
      wrap.classList.remove("is-math-overflow", "zdd-math-scrollable");
      var stage = ensureStaticStage(wrap, m);
      if (stage._zddScroller) {
        stage._zddScroller.removeAttribute("tabindex");
        stage._zddScroller.removeAttribute("role");
        stage._zddScroller.removeAttribute("aria-label");
      }
      ensureBlockCopyButton(wrap);
      visible.push({ math: m, wrap: wrap, stage: stage });
    }
    if (!visible.length) return;
    var toScale = [];
    for (var j = 0; j < visible.length; j += 1) {
      var availW = visible[j].wrap.clientWidth;
      var natW = visible[j].math.scrollWidth;
      if (availW > 0 && natW > availW + 1.5) {
        var ratio = Math.max(MIN_STATIC_SCALE, (availW - 1) / natW);
        toScale.push({
          math: visible[j].math,
          wrap: visible[j].wrap,
          stage: visible[j].stage,
          availW: availW,
          ratio: ratio
        });
      }
    }
    for (var k = 0; k < toScale.length; k += 1) {
      toScale[k].math.style.fontSize = (toScale[k].ratio * 100).toFixed(2) + "%";
      toScale[k].math.setAttribute("data-zdd-mml-scaled", "1");
    }
    var scrollableStages = [];
    for (var n = 0; n < toScale.length; n += 1) {
      var item = toScale[n];
      if (item.ratio <= MIN_STATIC_SCALE + 1e-4 && item.math.scrollWidth > item.availW + 1.5) {
        item.wrap.classList.add("is-math-overflow", "zdd-math-scrollable");
        if (item.stage && item.stage._zddScroller) {
          item.stage._zddScroller.setAttribute("tabindex", "0");
          item.stage._zddScroller.setAttribute("role", "region");
          item.stage._zddScroller.setAttribute("aria-label", "长数学公式，可左右滑动");
          scrollableStages.push(item.stage);
        }
      }
    }
    for (var s = 0; s < scrollableStages.length; s += 1) {
      if (scrollableStages[s]._zddUpdateThumb) {
        scrollableStages[s]._zddUpdateThumb();
      }
    }
  }

  function scheduleStaticFit() {
    if (fitPending) return;
    fitPending = true;
    window.requestAnimationFrame(function() {
      try {
        fitStaticMath();
      } finally {
        fitPending = false;
      }
    });
  }

  function scheduleDebouncedStaticFit() {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(scheduleStaticFit, 120);
  }

  function scheduleAfterFonts() {
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleStaticFit);
    }
  }

  window.zddFitStaticMath = fitStaticMath;
  window.zddEnhanceMathCopy = enhanceBlockCopyButtons;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function() {
      enhanceBlockCopyButtons();
      fitStaticMath();
      scheduleAfterFonts();
    }, { once: true });
  } else {
    enhanceBlockCopyButtons();
    fitStaticMath();
    scheduleAfterFonts();
  }
  window.addEventListener("resize", scheduleDebouncedStaticFit, { passive: true });
  document.addEventListener("toggle", function(event) {
    if (event.target && event.target.open) {
      scheduleStaticFit();
    }
  }, true);
})();
