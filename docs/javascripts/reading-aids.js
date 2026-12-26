// Loading line, running header, statement rail and outline mode for article pages.
(function () {
  "use strict";
  var header = document.querySelector(".md-header");
  var inner = document.querySelector(".md-content__inner");
  var wide = matchMedia("screen and (min-width: 76.25em)");
  var STATEMENT_TYPES = [
    "theorem",
    "proposition",
    "prop",
    "lemma",
    "corollary",
    "property",
    "claim",
    "definition",
    "problem",
    "example"
  ];
  var STATEMENTS = STATEMENT_TYPES.map(function (name) { return "." + name; }).join(", ");
  var STATEMENT_SELECTOR = STATEMENT_TYPES.map(function (name) {
    return ":scope > .admonition." + name + ", :scope > details." + name;
  }).join(", ");
  window.zddStatementTypes = STATEMENT_TYPES.slice();

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* Loading line. */
  if (header) {
    var line = document.createElement("div");
    line.className = "zdd-loadline";
    header.appendChild(line);
    var timer = 0;
    document.addEventListener("click", function (event) {
      var a = event.target.closest && event.target.closest("a[href]");
      if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (a.target && a.target !== "_self") return;
      if (a.origin !== location.origin || a.hasAttribute("download") || /\.(pdf|zip|png|jpe?g)$/i.test(a.pathname)) return;
      if (a.pathname === location.pathname && a.hash) return;
      header.classList.add("is-loading");
      clearTimeout(timer);
      timer = setTimeout(function () { header.classList.remove("is-loading"); }, 10000);
    });
    window.addEventListener("pageshow", function () { header.classList.remove("is-loading"); });

    var prefetched = new Set();
    var hoverPrefetchTimer = 0;
    var HOVER_PREFETCH_DELAY = 150;

    function prefetchAnchor(anchor) {
      if (!anchor || anchor.origin !== location.origin || anchor.hasAttribute("download")) return;
      if (/\.(pdf|zip|png|jpe?g|webp|svg|xml|json)$/i.test(anchor.pathname)) return;
      var href = anchor.origin + anchor.pathname;
      if (href === location.origin + location.pathname || prefetched.has(href)) return;
      prefetched.add(href);
      var link = document.createElement("link");
      link.rel = "prefetch";
      link.href = href;
      document.head.appendChild(link);
    }

    function cancelHoverPrefetch() {
      clearTimeout(hoverPrefetchTimer);
      hoverPrefetchTimer = 0;
    }

    document.addEventListener("pointerover", function (event) {
      var a = event.target.closest && event.target.closest("a[href]");
      if (!a) return;
      cancelHoverPrefetch();
      hoverPrefetchTimer = setTimeout(function () {
        hoverPrefetchTimer = 0;
        prefetchAnchor(a);
      }, HOVER_PREFETCH_DELAY);
    }, { passive: true });

    document.addEventListener("pointerout", function (event) {
      var a = event.target.closest && event.target.closest("a[href]");
      if (!a || (event.relatedTarget && a.contains(event.relatedTarget))) return;
      cancelHoverPrefetch();
    }, { passive: true });

    document.addEventListener("pointerdown", function (event) {
      var a = event.target.closest && event.target.closest("a[href]");
      if (!a) return;
      cancelHoverPrefetch();
      prefetchAnchor(a);
    }, { passive: true });
  }

  if (!inner || !document.body.classList.contains("article-layout")) return;

  var opener = inner.querySelector(":scope > .book-opener");
  var headings = [].slice.call(inner.querySelectorAll(":scope > h2, :scope > h3"));
  var statements = [].slice.call(inner.querySelectorAll(STATEMENT_SELECTOR));

  function headerBottom() { return header ? header.getBoundingClientRect().bottom : 0; }
  function scrollToNode(node, smooth) {
    var top = node.getBoundingClientRect().top - headerBottom() - 24;
    window.scrollBy({top: top, behavior: smooth && !prefersReducedMotion() ? "smooth" : "auto"});
  }

  /* Rail and label room. */
  var rail = document.createElement("div");
  rail.className = "zdd-rail";
  inner.insertBefore(rail, inner.firstChild);
  function layout() {
    var top = opener ? opener.offsetTop + opener.offsetHeight + 24 : 0;
    var end = inner.querySelector(":scope > .zdd-article-end, :scope > footer");
    var bottom = end ? end.offsetTop - 24 : inner.offsetHeight;
    rail.style.setProperty("--rail-top", top + "px");
    rail.style.setProperty("--rail-height", Math.max(0, bottom - top) + "px");
    statements.forEach(function (node) {
      if (node.hidden) {
        node.style.minHeight = "";
        return;
      }
      var title = node.querySelector(":scope > .admonition-title, :scope > summary");
      node.style.minHeight = wide.matches && title ? Math.ceil(title.offsetTop + title.offsetHeight) + "px" : "";
    });
  }
  layout();
  if (window.ResizeObserver) new ResizeObserver(layout).observe(inner);
  wide.addEventListener("change", layout);
  if (document.fonts) document.fonts.ready.then(layout);

  /* Running header. */
  var run = null;
  var bar = header && header.querySelector(".md-header__inner");
  var title = opener && opener.querySelector("h1");
  // Shelf and book, linking back to them on /blog/ (set by hooks.py from the catalog).
  var place = [];
  try { place = JSON.parse(header.getAttribute("data-zdd-place") || "[]"); } catch (error) {}
  var home = document.querySelector(".zdd-wordmark");
  var blogRoot = new URL("blog/", home ? home.href : location.href).href;
  if (bar && title) {
    run = document.createElement("nav");
    run.className = "zdd-runhead";
    run.setAttribute("aria-label", "当前位置");
    var titleAnchor = bar.querySelector(".md-header__title");
    bar.insertBefore(run, titleAnchor ? titleAnchor.nextSibling : null);
  }
  function text(node) {
    var clone = node.cloneNode(true);
    clone.querySelectorAll(".book-visually-hidden, .headerlink, .book-secnum").forEach(function (n) { n.remove(); });
    var num = node.querySelector(".book-secnum");
    return (num ? num.textContent.replace(/\s+/g, " ").trim() + " " : "") + clone.textContent.replace(/\s+/g, " ").trim();
  }
  function crumb(label, target, current) {
    var a = document.createElement("a");
    a.textContent = label;
    if (current) a.className = "is-current";
    if (typeof target === "string") { a.href = blogRoot + "#" + target; return a; }
    a.href = target ? "#" + target.id : "#";
    a.addEventListener("click", function (event) {
      event.preventDefault();
      var behavior = prefersReducedMotion() ? "auto" : "smooth";
      if (target) scrollToNode(target, true);
      else window.scrollTo({top: 0, behavior: behavior});
    });
    return a;
  }
  var lastKey = "";
  function updateRun() {
    if (!run) return;
    var limit = headerBottom() + Math.round(innerHeight * 0.3);
    var on = !opener || opener.getBoundingClientRect().bottom < headerBottom() + 28;
    // with a place the shelf / book trail is always shown; the rest joins on scroll
    run.classList.toggle("is-on", on || place.length > 0);
    var h2 = null, h3 = null;
    headings.forEach(function (h) {
      if (h.offsetParent === null || h.getBoundingClientRect().top > limit) return;
      if (h.tagName === "H2") { h2 = h; h3 = null; } else h3 = h;
    });
    var key = on + "|" + (h2 && h2.id) + "|" + (h3 && h3.id);
    if (key === lastKey) return;
    lastKey = key;
    var series = opener.querySelector(".book-runhead a");
    var parts = place.map(function (p) { return [p[0], p[1]]; });
    if (series && !place.length) parts.push([series.textContent.trim(), null]);
    var heading = text(title);
    if (on && (!place.length || heading !== place[place.length - 1][0])) parts.push([heading, null]);
    if (on && h2) parts.push([text(h2), h2]);
    if (on && h3) parts.push([text(h3), h3]);
    run.textContent = "";
    parts.forEach(function (part, i) {
      if (i) {
        var sep = document.createElement("span");
        sep.className = "sep";
        sep.textContent = "/";
        run.appendChild(sep);
      }
      run.appendChild(crumb(part[0], part[1], i === parts.length - 1));
    });
  }
  var queued = false;
  document.addEventListener("scroll", function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; updateRun(); });
  }, {capture: true, passive: true});
  updateRun();
  window.zddRefreshReadingAids = function () {
    layout();
    lastKey = "";
    updateRun();
  };

  /* Outline mode. */
  if (headings.length + statements.length < 4) return;
  var items = [].slice.call(inner.querySelectorAll(":scope > h2, :scope > h3, " + STATEMENT_SELECTOR));
  var button = document.createElement("button");
  button.type = "button";
  button.className = "zdd-outline-btn";
  button.title = "大纲模式：只看标题与定理（O）";
  button.setAttribute("aria-pressed", "false");
  button.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 4h12M2 8h8M2 12h10"/></svg><span>大纲</span><kbd>O</kbd>';
  document.body.appendChild(button);

  var savedNodeState = new Map();
  var outlineStyle = null;

  function queryDirectChildren(parent, selector) {
    return Array.prototype.filter.call(parent.children || [], function (child) {
      return child.matches && child.matches(selector);
    });
  }

  function clearInlineDisplay(node) {
    if (!node || !node.style) return;
    if (node.style.getPropertyPriority("display") === "important") {
      node.style.removeProperty("display");
    } else {
      var priority = node.style.getPropertyPriority("display");
      var value = node.style.display;
      node.style.removeProperty("display");
      if (value && priority !== "important") node.style.setProperty("display", value, priority);
    }
  }

  function ensureOutlineStyle() {
    if (outlineStyle) return outlineStyle;
    outlineStyle = document.createElement("style");
    outlineStyle.id = "zdd-outline-a11y-style";
    outlineStyle.textContent = [
      "body.zdd-outline .md-content__inner > .admonition > :is(.admonition-title, summary) + :is(p, ul, ol) {",
      "  display: block !important; -webkit-line-clamp: unset !important; overflow: visible !important;",
      "}",
      "body.zdd-outline .md-content__inner > :is(h2, h3, .admonition, details):focus-visible {",
      "  outline: 2px solid var(--ed-accent, currentColor); outline-offset: 3px;",
      "}",
      "body.zdd-outline .md-content__inner > .admonition > :is(.admonition-title, summary) + :is(p, ul, ol) .zdd-math-copy-btn,",
      "body.zdd-outline .md-content__inner > .admonition > :is(.admonition-title, summary) + :is(p, ul, ol) mjx-container[display=\"true\"] > .zdd-math-copy-btn {",
      "  display: none !important;",
      "}"
    ].join("\n");
    document.head.appendChild(outlineStyle);
    return outlineStyle;
  }

  function hideNode(node) {
    if (!node || !node.style) return;
    if (!savedNodeState.has(node)) {
      savedNodeState.set(node, {
        value: node.style.getPropertyValue("display"),
        priority: node.style.getPropertyPriority("display")
      });
    }
    node.style.setProperty("display", "none", "important");
  }

  function restoreHiddenNodes() {
    savedNodeState.forEach(function (prev, node) {
      if (!node || !node.style) return;
      if (prev.value) node.style.setProperty("display", prev.value, prev.priority);
      else node.style.removeProperty("display");
    });
    savedNodeState.clear();
  }

  function applyInlineOutline(on) {
    if (on) {
      ensureOutlineStyle();
      Array.prototype.forEach.call(inner.children, function (child) {
        if (child.matches(".book-opener, .zdd-rail, .zdd-lang-switch, h2, h3")) return;
        var isStatement = child.matches(".admonition, details") && child.matches(STATEMENTS);
        if (!isStatement) {
          if (!child.hidden) hideNode(child);
          return;
        }
        var titleEl = null;
        var bodyBlocks = [];
        Array.prototype.forEach.call(child.children, function (sub) {
          if (!titleEl && sub.matches(".admonition-title, summary")) {
            titleEl = sub;
            return;
          }
          if (sub.classList && sub.classList.contains("zdd-math-copy-btn")) {
            hideNode(sub);
            return;
          }
          if (sub.hidden) return;
          if (!bodyBlocks.length && sub.matches("p, ul, ol") && !(sub.querySelector && sub.querySelector("mjx-container[display=\"true\"], .zdd-mml math.tml-display"))) {
            bodyBlocks.push(sub);
            if (sub.matches("ul, ol")) {
              Array.prototype.forEach.call(sub.children, function (li, idx) {
                if (idx > 0) hideNode(li);
              });
            }
            return;
          }
          hideNode(sub);
        });
      });
    } else {
      restoreHiddenNodes();
    }
  }

  function focusOutlineItem(node) {
    if (!node) return;
    if (!node.hasAttribute("tabindex")) node.setAttribute("tabindex", "-1");
    node.focus({ preventScroll: true });
    if (typeof node.scrollIntoView === "function") node.scrollIntoView({ block: "nearest" });
  }

  function transition(change) {
    var reduce = prefersReducedMotion();
    if (document.startViewTransition && !reduce) document.startViewTransition(change);
    else change();
  }
  function firstVisible() {
    var limit = headerBottom();
    for (var i = 0; i < items.length; i++) if (items[i].getBoundingClientRect().bottom > limit + 8) return items[i];
    return null;
  }
  function setOutline(on, target) {
    if (document.body.classList.contains("zdd-outline") === on) return;
    var anchor = target || firstVisible();
    var before = anchor ? anchor.getBoundingClientRect().top : 0;
    transition(function () {
      document.body.classList.toggle("zdd-outline", on);
      applyInlineOutline(on);
      button.setAttribute("aria-pressed", String(on));
      document.querySelectorAll("[data-zdd-toc-outline]").forEach(function (el) {
        el.setAttribute("aria-pressed", String(on));
      });
      layout();
      if (!anchor) return;
      if (target && !on) {
        scrollToNode(anchor, false);
        if (!prefersReducedMotion()) {
          anchor.classList.remove("zdd-flash");
          void anchor.offsetWidth;
          anchor.classList.add("zdd-flash");
        }
        focusOutlineItem(anchor);
      } else {
        window.scrollBy({top: anchor.getBoundingClientRect().top - before, behavior: "auto"});
      }
      lastKey = "";
      updateRun();
    });
  }
  button.addEventListener("click", function () { setOutline(!document.body.classList.contains("zdd-outline")); });
  inner.addEventListener("click", function (event) {
    if (!document.body.classList.contains("zdd-outline")) return;
    if (event.target.closest && event.target.closest("a[href], button, summary")) return;
    var item = items.find(function (node) { return node.contains(event.target); });
    if (!item) return;
    event.preventDefault();
    setOutline(false, item);
  });
  document.addEventListener("keydown", function (event) {
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (window.zddShortcutGuard && window.zddShortcutGuard.shouldIgnore(event)) return;
    if (!document.body.classList.contains("zdd-outline")) {
      if (event.key !== "o" && event.key !== "O") return;
      var active = document.activeElement;
      if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return;
      event.preventDefault();
      setOutline(true);
      return;
    }

    if (event.key === "Escape" || event.key === "o" || event.key === "O") {
      event.preventDefault();
      setOutline(false);
      return;
    }

    var visibleItems = items.filter(function (node) { return !node.hidden && node.style.display !== "none"; });
    if (!visibleItems.length) return;
    var currentIdx = visibleItems.indexOf(document.activeElement);
    if (event.key === "ArrowDown" || event.key === "j" || event.key === "J") {
      event.preventDefault();
      focusOutlineItem(visibleItems[currentIdx < 0 ? 0 : Math.min(visibleItems.length - 1, currentIdx + 1)]);
    } else if (event.key === "ArrowUp" || event.key === "k" || event.key === "K") {
      event.preventDefault();
      focusOutlineItem(visibleItems[currentIdx < 0 ? visibleItems.length - 1 : Math.max(0, currentIdx - 1)]);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusOutlineItem(visibleItems[0]);
    } else if (event.key === "End") {
      event.preventDefault();
      focusOutlineItem(visibleItems[visibleItems.length - 1]);
    } else if ((event.key === "Enter" || event.key === " ") && currentIdx >= 0) {
      event.preventDefault();
      setOutline(false, visibleItems[currentIdx]);
    }
  });
  window.zddOutline = {
    isActive: function () { return document.body.classList.contains("zdd-outline"); },
    set: function (on) { setOutline(Boolean(on)); },
    toggle: function () { setOutline(!document.body.classList.contains("zdd-outline")); }
  };
})();
