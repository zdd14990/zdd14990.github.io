(function() {
  "use strict";

  var historyKey = "zdd.articleHistory";

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }

  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (error) {}
  }

  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch (error) {}
  }

  var KNOWN_LAYOUTS = [
    "home-layout",
    "os-layout",
    "blog-index-layout",
    "tag-layout",
    "lab-layout",
    "article-layout",
    "zdd-page-layout"
  ];

  function hasServerLayout() {
    var list = document.body.classList;
    for (var i = 0; i < KNOWN_LAYOUTS.length; i += 1) {
      if (list.contains(KNOWN_LAYOUTS[i])) return true;
    }
    return false;
  }

  function classifyPage() {
    if (hasServerLayout()) {
      document.body.classList.add("zdd-minimal-layout");
      return;
    }

    var path = window.location.pathname.replace(/^\/+/, "").replace(/\/index\.html$/, "").replace(/\/$/, "");
    var parts = path.split("/").filter(Boolean);
    var blogIndex = parts.lastIndexOf("blog");
    var layout = "zdd-page-layout";

    if (document.querySelector(".minimal-home") || path === "" || path === "index.html") {
      layout = "home-layout";
    } else if (parts.indexOf("os") !== -1) {
      layout = "os-layout";
    } else if (document.querySelector(".zdd-blog-catalog") || blogIndex === parts.length - 1) {
      layout = "blog-index-layout";
    } else if (document.querySelector(".zdd-tag-page") || parts.indexOf("tags") !== -1) {
      layout = "tag-layout";
    } else if (parts.indexOf("lab") !== -1) {
      layout = "lab-layout";
    } else if (blogIndex !== -1) {
      layout = "article-layout";
    }

    document.body.classList.add("zdd-minimal-layout", layout);
  }

  function readJson(key, fallback) {
    try {
      return JSON.parse(safeGet(key) || "null") || fallback;
    } catch (error) {
      return fallback;
    }
  }

  function rememberArticle() {
    if (!document.body.classList.contains("article-layout")) return;
    var titleNode = document.querySelector(".md-content__inner h1");
    var item = {
      url: window.location.pathname,
      title: titleNode ? titleNode.textContent.trim() : document.title,
      time: Date.now()
    };
    var history = readJson(historyKey, []).filter(function(entry) {
      return entry && entry.url && entry.url !== item.url;
    });
    history.push(item);
    safeSet(historyKey, JSON.stringify(history.slice(-30)));
  }

  window.zddReadArticleHistory = function() {
    return readJson(historyKey, []);
  };

  function refreshPageState() {
    classifyPage();
    document.body.classList.remove("zdd-zen");
    safeRemove("zdd.zen");
    // The colour presets were retired with the editorial theme.
    safeRemove("zdd.themePreset");
    rememberArticle();
    attachCatalogAnimations(document);
    revealCourseCatalog();
    observeReadingProgress();
  }

  function ensureReadingProgress() {
    var progressBar = document.getElementById("reading-progress");
    if (progressBar) return progressBar;
    progressBar = document.createElement("div");
    progressBar.id = "reading-progress";
    progressBar.style.cssText = "position:fixed;top:0;left:0;width:100%;height:3px;background:var(--zdd-progress);transform:scaleX(0);transform-origin:left center;will-change:transform;z-index:99999;pointer-events:none;transition:transform .1s ease";
    document.body.appendChild(progressBar);
    return progressBar;
  }

  var progressMaxScroll = 0;
  var progressRaf = 0;
  var progressResizeObserver = null;

  function measureReadingProgress() {
    if (!document.body.classList.contains("article-layout")) {
      progressMaxScroll = 0;
      return;
    }
    var docEl = document.documentElement;
    progressMaxScroll = Math.max(0, (docEl.scrollHeight || 0) - (docEl.clientHeight || window.innerHeight || 0));
  }

  function paintReadingProgress() {
    if (!document.body.classList.contains("article-layout")) return;
    var progressBar = ensureReadingProgress();
    var scrollTop = document.documentElement.scrollTop || document.body.scrollTop || 0;
    var ratio = progressMaxScroll > 0 ? Math.min(1, Math.max(0, scrollTop / progressMaxScroll)) : 0;
    progressBar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
  }

  function updateReadingProgress() {
    if (!document.body.classList.contains("article-layout")) return;
    measureReadingProgress();
    paintReadingProgress();
  }

  function scheduleReadingProgress() {
    if (!document.body.classList.contains("article-layout") || progressRaf) return;
    progressRaf = window.requestAnimationFrame(function() {
      progressRaf = 0;
      paintReadingProgress();
    });
  }

  function observeReadingProgress() {
    if (progressResizeObserver) {
      progressResizeObserver.disconnect();
      progressResizeObserver = null;
    }
    if (!document.body.classList.contains("article-layout")) return;
    measureReadingProgress();
    paintReadingProgress();
    if (window.ResizeObserver && document.documentElement) {
      progressResizeObserver = new ResizeObserver(function() {
        measureReadingProgress();
        scheduleReadingProgress();
      });
      progressResizeObserver.observe(document.documentElement);
      if (document.body) progressResizeObserver.observe(document.body);
    }
  }

  function revealCourseCatalog() {
    if (window.location.hash !== "#probability-theory-course") return;
    var target = document.getElementById("probability-theory-course");
    if (!target) return;
    for (var folder = target; folder; folder = folder.parentElement) {
      if (folder.matches("details.zdd-catalog-folder")) folder.open = true;
    }
    requestAnimationFrame(function() { target.scrollIntoView({block: "start"}); });
  }

  window.addEventListener("hashchange", revealCourseCatalog);

  function attachCatalogAnimations(root) {
    var folders = (root || document).querySelectorAll(".zdd-catalog-folder");
    folders.forEach(function(folder) {
      if (folder.dataset.zddAnimated === "1") return;
      var summary = folder.querySelector(":scope > summary");
      var content = folder.querySelector(":scope > .zdd-folder-content");
      if (!summary || !content) return;
      folder.dataset.zddAnimated = "1";

      summary.addEventListener("click", function(event) {
        event.preventDefault();
        if (folder.dataset.zddAnimating === "1") return;
        folder.dataset.zddAnimating = "1";

        if (folder.open) {
          content.style.height = content.scrollHeight + "px";
          content.offsetHeight;
          requestAnimationFrame(function() {
            content.style.height = "0px";
          });
          content.addEventListener("transitionend", function done(transitionEvent) {
            if (transitionEvent.propertyName !== "height") return;
            content.removeEventListener("transitionend", done);
            folder.open = false;
            folder.dataset.zddAnimating = "0";
          });
        } else {
          folder.open = true;
          content.style.height = "0px";
          content.offsetHeight;
          requestAnimationFrame(function() {
            content.style.height = content.scrollHeight + "px";
          });
          content.addEventListener("transitionend", function done(transitionEvent) {
            if (transitionEvent.propertyName !== "height") return;
            content.removeEventListener("transitionend", done);
            content.style.height = "auto";
            folder.dataset.zddAnimating = "0";
          });
        }
      });
    });
  }

  function samePageAnchor(anchor) {
    var raw = anchor.getAttribute("href") || "";
    if (raw === "#") return "";
    if (!raw || raw.charAt(0) !== "#") {
      try {
        var url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return null;
        return url.hash ? url.hash.slice(1) : null;
      } catch (error) {
        return null;
      }
    }
    return raw.slice(1);
  }

  function findAnchorTarget(id) {
    if (!id) return null;
    try {
      return document.getElementById(decodeURIComponent(id)) || document.getElementById(id);
    } catch (error) {
      return document.getElementById(id);
    }
  }

  function smoothScrollTo(target, id) {
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var behavior = reduceMotion ? "auto" : "smooth";
    if (target) {
      target.scrollIntoView({behavior: behavior, block: "start"});
    } else {
      window.scrollTo({top: 0, behavior: behavior});
    }
    if (history.pushState) {
      history.pushState(null, "", id ? "#" + id : window.location.pathname + window.location.search);
    }
  }

  document.addEventListener("click", function(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var anchor = event.target.closest && event.target.closest("a[href]");
    if (!anchor) return;
    var id = samePageAnchor(anchor);
    if (id === null) return;
    event.preventDefault();
    event.stopPropagation();
    smoothScrollTo(findAnchorTarget(id), id);
  }, true);

  window.addEventListener("scroll", scheduleReadingProgress, {passive: true});
  window.addEventListener("resize", function() {
    measureReadingProgress();
    scheduleReadingProgress();
  }, {passive: true});

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", refreshPageState, {once: true});
  } else {
    refreshPageState();
  }
})();
