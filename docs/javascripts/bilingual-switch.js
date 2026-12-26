// Same-page Chinese / English toggle for bilingual paper-notes articles.
(function () {
  "use strict";

  var switchBar = document.querySelector("[data-zdd-bilingual]");
  var inner = document.querySelector(".md-content__inner");
  if (!switchBar || !inner) return;

  var payload = null;
  try {
    payload = JSON.parse(switchBar.getAttribute("data-zdd-bilingual") || "{}");
  } catch (err) {
    return;
  }
  if (!payload || !payload.zh || !payload.en) return;

  var STORAGE_KEY = "zdd.articleLang";
  var opener = inner.querySelector(":scope > .book-opener");
  var buttons = Array.prototype.slice.call(switchBar.querySelectorAll("[data-set-lang]"));

  function collectLangBlocks() {
    // Propagate data-zdd-lang onto Material's runtime table scroll wrappers.
    inner.querySelectorAll("table[data-zdd-lang]").forEach(function (tbl) {
      var lang = tbl.getAttribute("data-zdd-lang");
      var wrap = tbl.closest(".md-typeset__scrollwrap");
      if (wrap && !wrap.hasAttribute("data-zdd-lang")) {
        wrap.setAttribute("data-zdd-lang", lang);
      }
    });
    return Array.prototype.slice.call(inner.querySelectorAll("[data-zdd-lang]"));
  }

  function detectInitialLang() {
    try {
      var params = new URLSearchParams(window.location.search);
      var q = (params.get("lang") || "").toLowerCase();
      if (q === "en" || q === "zh") return q;
    } catch (err) {}
    var hash = decodeURIComponent(window.location.hash || "");
    if (/^#en-/.test(hash)) return "en";
    if (/^#zh-/.test(hash)) return "zh";
    try {
      var saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "zh") return saved;
    } catch (err) {}
    return "zh";
  }

  function formatNumber(n) {
    return Number(n || 0).toLocaleString("en-US");
  }

  function updateOpener(lang) {
    if (!opener) return;
    var info = payload[lang] || payload.zh;
    var h1 = opener.querySelector("h1");
    if (h1 && info.title_html) {
      h1.innerHTML = info.title_html;
    }
    var runCat = opener.querySelector(".book-runhead > span:first-child");
    if (runCat && info.category) {
      runCat.textContent = info.category;
    }
    var standfirst = opener.querySelector(".book-standfirst");
    if (info.lead_html) {
      if (!standfirst) {
        standfirst = document.createElement("p");
        standfirst.className = "book-standfirst";
        var titleRow = opener.querySelector(".book-title-row");
        if (titleRow) titleRow.insertAdjacentElement("afterend", standfirst);
      }
      standfirst.innerHTML = info.lead_html;
      standfirst.hidden = false;
    } else if (standfirst) {
      standfirst.hidden = true;
    }

    var meta = opener.querySelector(".book-meta");
    if (meta && info.date) {
      var parts = [];
      if (lang === "en") {
        parts.push('<span>Published <time datetime="' + info.date + '">' + info.date + "</time></span>");
        if (info.updated) {
          parts.push('<span>Updated <time datetime="' + info.updated + '">' + info.updated + "</time></span>");
        }
        if (info.words) {
          parts.push("<span>" + formatNumber(info.words) + " words · ~" + info.minutes + " min read</span>");
        }
      } else {
        parts.push('<span>发布于 <time datetime="' + info.date + '">' + info.date + "</time></span>");
        if (info.updated) {
          parts.push('<span>更新于 <time datetime="' + info.updated + '">' + info.updated + "</time></span>");
        }
        if (info.words) {
          parts.push("<span>" + formatNumber(info.words) + " 字 · 约 " + info.minutes + " 分钟</span>");
        }
      }
      meta.innerHTML = parts.join("");
    }
  }

  function syncTocAndChrome(lang) {
    var secNav = document.querySelector(".md-nav--secondary");
    if (secNav) secNav.setAttribute("aria-label", lang === "en" ? "Contents" : "目录");
    var secTitle = document.querySelector(".md-nav--secondary .md-nav__title");
    if (secTitle) {
      Array.prototype.forEach.call(secTitle.childNodes, function (node) {
        if (node.nodeType === 3 && node.nodeValue.trim()) {
          node.nodeValue = " " + (lang === "en" ? "Contents" : "目录") + " ";
        }
      });
    }
    var dlgTitle = document.getElementById("zdd-toc-title");
    if (dlgTitle) dlgTitle.textContent = lang === "en" ? "Contents" : "本文目录";
    var dlgOutline = document.querySelector("[data-zdd-toc-outline]");
    if (dlgOutline) dlgOutline.textContent = lang === "en" ? "Outline" : "大纲模式";
    var tocBtnLabel = document.querySelector(".zdd-toc-toggle span");
    if (tocBtnLabel) tocBtnLabel.textContent = lang === "en" ? "TOC" : "目录";
    var colophon = inner.querySelector(".zdd-colophon span");
    if (colophon) colophon.textContent = lang === "en" ? "Fin" : "完";
    var outlineLabel = document.querySelector(".zdd-outline-btn span");
    if (outlineLabel) outlineLabel.textContent = lang === "en" ? "Outline" : "大纲";

    document.querySelectorAll('.md-nav--secondary a.md-nav__link[href^="#"], #zdd-toc-dialog .zdd-toc-list a[href^="#"]').forEach(function (link) {
      var rawHash = link.getAttribute("href") || "";
      var id = decodeURIComponent(rawHash.slice(1));
      var target = id ? document.getElementById(id) : null;
      var itemLang = target ? target.getAttribute("data-zdd-lang") : (/^en-/.test(id) ? "en" : /^zh-/.test(id) ? "zh" : "");
      if (!itemLang) return;
      var li = link.closest("li");
      if (li) li.hidden = itemLang !== lang;
    });
  }

  function currentAnchorHeading(fromLang) {
    var header = document.querySelector(".md-header");
    var limit = (header ? header.getBoundingClientRect().bottom : 0) + 96;
    var active = null;
    var offset = 0;
    inner.querySelectorAll(':scope > :is(h2, h3, h4)[id][data-zdd-lang="' + fromLang + '"]').forEach(function (h) {
      var top = h.getBoundingClientRect().top;
      if (top <= limit) {
        active = h;
        offset = top;
      }
    });
    if (!active) return null;
    return { id: active.id, offset: offset };
  }

  function counterpartId(id, toLang) {
    if (toLang === "en") {
      if (id.indexOf("zh-") === 0) return "en-" + id.slice(3);
      if (/^(def|thm|prop|lem|cor|ex)-\d+$/.test(id)) return "en-" + id;
    } else if (toLang === "zh") {
      if (id.indexOf("en-") === 0) {
        var rest = id.slice(3);
        if (/^(def|thm|prop|lem|cor|ex)-\d+$/.test(rest)) return rest;
        return "zh-" + rest;
      }
    }
    return null;
  }

  function refreshDesktopTocActive() {
    var nav = document.querySelector(".md-nav--secondary");
    if (!nav) return;
    var visibleLinks = Array.prototype.slice.call(
      nav.querySelectorAll('.md-nav__item:not([hidden]) > a.md-nav__link[href^="#"]')
    );
    if (!visibleLinks.length) return;
    var header = document.querySelector(".md-header");
    var limit = (header ? header.getBoundingClientRect().bottom : 0) + 80;
    var activeIdx = 0;
    visibleLinks.forEach(function (link, i) {
      var rawHash = link.getAttribute("href") || "";
      var id = rawHash ? decodeURIComponent(rawHash.slice(1)) : "";
      var h = id ? document.getElementById(id) : null;
      if (h && !h.hidden && h.offsetParent !== null && h.getBoundingClientRect().top <= limit) {
        activeIdx = i;
      }
    });
    nav.querySelectorAll('a.md-nav__link[aria-current="location"]').forEach(function (a) {
      a.removeAttribute("aria-current");
    });
    visibleLinks[activeIdx].setAttribute("aria-current", "location");
  }

  function refreshMobileTocActive() {
    var list = document.querySelector("#zdd-toc-dialog .zdd-toc-list");
    if (!list) return;
    var visibleLinks = Array.prototype.slice.call(list.querySelectorAll('li:not([hidden]) > a[href^="#"]'));
    if (!visibleLinks.length) return;
    var activeIdx = 0;
    visibleLinks.forEach(function (link, i) {
      var id = decodeURIComponent((link.getAttribute("href") || "").slice(1));
      var h = id ? document.getElementById(id) : null;
      if (h && !h.hidden && h.offsetParent !== null && h.getBoundingClientRect().top <= 130) {
        activeIdx = i;
      }
    });
    list.querySelectorAll("a[aria-current]").forEach(function (a) { a.removeAttribute("aria-current"); });
    visibleLinks[activeIdx].setAttribute("aria-current", "location");
    if (typeof visibleLinks[activeIdx].focus === "function") {
      visibleLinks[activeIdx].focus({ preventScroll: true });
    }
    if (typeof visibleLinks[activeIdx].scrollIntoView === "function") {
      visibleLinks[activeIdx].scrollIntoView({ block: "nearest", behavior: "instant" });
    }
  }

  function syncTocActive() {
    refreshDesktopTocActive();
    refreshMobileTocActive();
  }

  function applyLang(lang, options) {
    options = options || {};
    var prevLang = document.body.getAttribute("data-zdd-active-lang") || "zh";
    var anchorState = options.preserveScroll && prevLang !== lang ? currentAnchorHeading(prevLang) : null;

    document.body.setAttribute("data-zdd-active-lang", lang);
    if (document.documentElement) {
      document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    }
    buttons.forEach(function (btn) {
      var active = btn.getAttribute("data-set-lang") === lang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    collectLangBlocks().forEach(function (node) {
      node.hidden = node.getAttribute("data-zdd-lang") !== lang;
    });

    updateOpener(lang);
    syncTocAndChrome(lang);
    if (window.zddRefreshReadingAids) {
      window.zddRefreshReadingAids();
    }

    if (options.persist) {
      try {
        localStorage.setItem(STORAGE_KEY, lang);
      } catch (err) {}
      try {
        var url = new URL(window.location.href);
        if (lang === "en") url.searchParams.set("lang", "en");
        else url.searchParams.delete("lang");
        if (url.hash) {
          var mappedHash = counterpartId(decodeURIComponent(url.hash.slice(1)), lang);
          if (mappedHash && document.getElementById(mappedHash)) {
            url.hash = "#" + mappedHash;
          }
        }
        window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (err) {}
    }

    if (anchorState) {
      var mapped = counterpartId(anchorState.id, lang);
      var targetEl = mapped ? document.getElementById(mapped) : null;
      if (targetEl) {
        var delta = targetEl.getBoundingClientRect().top - anchorState.offset;
        window.scrollBy({ top: delta, behavior: "instant" });
      }
    }

    syncTocActive();

    if (window.zddFitStaticMath) {
      window.zddFitStaticMath(inner);
    }
    if (window.MathJax && typeof MathJax.typesetPromise === "function" && inner.querySelector(".arithmatex:not(.zdd-mml)")) {
      var nodesToTypeset = opener ? [opener, inner] : [inner];
      MathJax.typesetPromise(nodesToTypeset).catch(function () {});
    }

    window.dispatchEvent(new Event("resize"));
    window.dispatchEvent(new Event("scroll"));
  }

  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var targetLang = btn.getAttribute("data-set-lang") || "zh";
      if (document.body.getAttribute("data-zdd-active-lang") === targetLang) return;
      applyLang(targetLang, { persist: true, preserveScroll: true });
    });
  });

  var mobileTocToggle = document.querySelector(".zdd-toc-toggle");
  if (mobileTocToggle) {
    mobileTocToggle.addEventListener("click", function () {
      requestAnimationFrame(refreshMobileTocActive);
    });
  }

  window.addEventListener("hashchange", function () {
    var h = decodeURIComponent(window.location.hash || "");
    if (!h || h.charAt(0) !== "#") return;
    var id = h.slice(1);
    var el = document.getElementById(id);
    var targetLang = el ? el.getAttribute("data-zdd-lang") : (/^en-/.test(id) ? "en" : /^zh-/.test(id) ? "zh" : "");
    if (targetLang && document.body.getAttribute("data-zdd-active-lang") !== targetLang) {
      applyLang(targetLang, { persist: false, preserveScroll: false });
      el = document.getElementById(id);
    }
    if (el && !el.hidden) el.scrollIntoView();
  });

  var initial = detectInitialLang();
  applyLang(initial, { persist: false, preserveScroll: false });
  if (window.location.hash) {
    var rawId = decodeURIComponent(window.location.hash.slice(1));
    var hashTarget = document.getElementById(rawId);
    if (hashTarget && hashTarget.hidden) {
      var mappedInit = counterpartId(rawId, initial);
      if (mappedInit && document.getElementById(mappedInit)) {
        hashTarget = document.getElementById(mappedInit);
      }
    }
    if (hashTarget && !hashTarget.hidden) {
      requestAnimationFrame(function () { hashTarget.scrollIntoView(); });
    }
  }
})();
