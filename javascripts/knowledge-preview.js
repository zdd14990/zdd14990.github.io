(function() {
  "use strict";

  var STATEMENT_HASH_RE = /^#?(?:en-)?(?:thm|def|prop|lem|cor|ex)-[a-z0-9_-]+$/i;

  var state = {
    popup: null,
    anchor: null,
    prevDescribedBy: null,
    openTimer: 0,
    closeTimer: 0,
    indexPromise: null,
    statementsPromise: null,
    lastTouchAt: 0
  };
  var OPEN_DELAY = 320;
  var FOCUS_DELAY = 140;
  var CLOSE_DELAY = 130;

  function normalizePath(value) {
    try {
      var url = new URL(value, window.location.href);
      return url.pathname.replace(/\/index\.html$/, "/").replace(/\/{2,}/g, "/");
    } catch (error) {
      return "";
    }
  }

  function extractHash(value) {
    try {
      var url = new URL(value, window.location.href);
      return decodeURIComponent((url.hash || "").replace(/^#/, ""));
    } catch (error) {
      return "";
    }
  }

  function isStatementHash(hash) {
    return !!hash && STATEMENT_HASH_RE.test(hash);
  }

  function isArticle(item) {
    return item && (item.type === "post" || (!item.type && normalizePath(item.url).indexOf("/blog/") >= 0));
  }

  function cleanPreviewText(raw) {
    var source = String(raw || "");
    if (!source.trim()) return "";
    var text = source
      .replace(/<[^>]+>/g, " ")
      .replace(/\$\$[\s\S]*?\$\$/g, function(match) {
        var inner = match.slice(2, -2).trim();
        if (inner && inner.length <= 24 && !/[\\{}]/.test(inner)) return " " + inner + " ";
        return " 〔公式〕 ";
      })
      .replace(/\\\[[\s\S]*?\\\]/g, function(match) {
        var inner = match.slice(2, -2).trim();
        if (inner && inner.length <= 24 && !/[\\{}]/.test(inner)) return " " + inner + " ";
        return " 〔公式〕 ";
      })
      .replace(/\\\([\s\S]*?\\\)/g, function(match) {
        var inner = match.slice(2, -2).trim();
        if (inner && inner.length <= 24 && !/[\\{}]/.test(inner)) return " " + inner + " ";
        return " 〔公式〕 ";
      })
      .replace(/(?<![\\$])\$(?:\\.|[^$\\\n])+\$(?!\$)/g, function(match) {
        var inner = match.slice(1, -1).trim();
        if (inner && inner.length <= 24 && !/[\\{}]/.test(inner)) return " " + inner + " ";
        return " 〔公式〕 ";
      })
      .replace(/\\(?:textbf|textit|emph|text|mathrm|mathbf|mathbb|operatorname)\{([^}]*)\}/g, "$1")
      .replace(/\\(?:frac|dfrac|tfrac)\{[^}]*\}\{[^}]*\}/g, "〔公式〕")
      .replace(/\\[a-zA-Z]+\*?(?:\[[^\]]*\])?/g, " ")
      .replace(/[{}]/g, "")
      .replace(/!?\[([^\]]*)\]\([^)]+\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    return text;
  }

  function loadIndex() {
    if (state.indexPromise) return state.indexPromise;
    if (!window.ZddContentData || typeof window.ZddContentData.loadCatalog !== "function") {
      return Promise.resolve([]);
    }
    state.indexPromise = window.ZddContentData.loadCatalog()
      .then(function(catalog) { return catalog.documents; })
      .catch(function() { state.indexPromise = null; return []; });
    return state.indexPromise;
  }

  function loadStatements() {
    if (state.statementsPromise) return state.statementsPromise;
    if (!window.zddStatementsUrl || typeof window.fetch !== "function") {
      return Promise.resolve([]);
    }
    state.statementsPromise = window.fetch(window.zddStatementsUrl)
      .then(function(response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(function(data) { return (data && data.statements) || []; })
      .catch(function() { state.statementsPromise = null; return []; });
    return state.statementsPromise;
  }

  function candidateAnchor(target) {
    if (!document.body.classList.contains("article-layout")) return null;
    var anchor = target && target.closest ? target.closest(".md-content__inner a[href]") : null;
    if (!anchor || anchor.closest(".zdd-knowledge-preview")) return null;
    var raw = anchor.getAttribute("href") || "";
    if (!raw || raw === "#" || anchor.hasAttribute("download")) return null;
    try {
      var url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return null;
      var hash = decodeURIComponent((url.hash || "").replace(/^#/, ""));
      if (isStatementHash(hash)) return anchor;
      if (raw.charAt(0) === "#" || url.pathname === window.location.pathname) return null;
    } catch (error) {
      return null;
    }
    return anchor;
  }

  function createPopup() {
    if (state.popup) return state.popup;
    var popup = document.createElement("aside");
    popup.className = "zdd-knowledge-preview";
    popup.id = "zdd-knowledge-preview";
    popup.setAttribute("role", "dialog");
    popup.setAttribute("aria-label", "Article preview");
    popup.hidden = true;
    popup.addEventListener("pointerenter", cancelClose);
    popup.addEventListener("pointerleave", scheduleClose);
    popup.addEventListener("focusin", cancelClose);
    popup.addEventListener("focusout", scheduleClose);
    document.body.appendChild(popup);
    state.popup = popup;
    return popup;
  }

  function renderPopup(item, options) {
    var settings = options || {};
    var popup = createPopup();
    popup.textContent = "";

    var title = document.createElement("strong");
    title.className = "zdd-knowledge-preview-title";
    title.textContent = item.title || "Untitled article";

    var descId = popup.id + "-desc";
    var description = document.createElement("p");
    description.id = descId;
    description.className = "zdd-knowledge-preview-description";
    var cleaned = cleanPreviewText(item.preview);
    description.textContent = cleaned || "No preview is available for this article.";

    var meta = document.createElement("div");
    meta.className = "zdd-knowledge-preview-meta";
    if (item.date) {
      var time = document.createElement("time");
      time.dateTime = item.date;
      time.textContent = item.date;
      meta.appendChild(time);
    }
    (item.tags || []).slice(0, 3).forEach(function(tag) {
      var chip = document.createElement("span");
      chip.textContent = "#" + tag;
      meta.appendChild(chip);
    });

    var openLink = document.createElement("a");
    openLink.className = "zdd-knowledge-preview-open";
    openLink.href = item.url;
    openLink.textContent = settings.openLabel || "Open article";

    popup.appendChild(title);
    popup.appendChild(description);
    if (meta.childNodes.length) popup.appendChild(meta);
    popup.appendChild(openLink);
    return { popup: popup, descId: descId };
  }

  function fixedHeaderBottom() {
    var header = document.querySelector(".md-header");
    if (!header || !header.getBoundingClientRect) return 0;
    var rect = header.getBoundingClientRect();
    return rect.bottom > 0 ? rect.bottom : 0;
  }

  function positionPopup(anchor, popup) {
    popup.style.visibility = "hidden";
    popup.hidden = false;
    var anchorBounds = anchor.getBoundingClientRect();
    var popupBounds = popup.getBoundingClientRect();
    var gap = 10;
    var edge = 12;
    var minTop = Math.max(edge, Math.round(fixedHeaderBottom()) + 8);
    var maxTop = Math.max(minTop, window.innerHeight - popupBounds.height - edge);
    var spaceBelow = window.innerHeight - anchorBounds.bottom;
    var spaceAbove = anchorBounds.top - minTop;
    var top;
    if (spaceBelow >= popupBounds.height + gap) {
      top = anchorBounds.bottom + gap;
    } else if (spaceAbove >= popupBounds.height + gap) {
      top = anchorBounds.top - popupBounds.height - gap;
    } else {
      top = anchorBounds.bottom + gap;
    }
    top = Math.max(minTop, Math.min(top, maxTop));
    var left = anchorBounds.left + Math.min(anchorBounds.width, 36);
    left = Math.max(edge, Math.min(left, window.innerWidth - popupBounds.width - edge));
    popup.style.top = Math.round(top) + "px";
    popup.style.left = Math.round(left) + "px";
    popup.style.visibility = "visible";
  }

  function findStatement(items, path, hash) {
    var targetHash = hash.replace(/^#/, "");
    for (var i = 0; i < items.length; i += 1) {
      var stmt = items[i];
      if (!stmt || !stmt.url) continue;
      if (normalizePath(stmt.url) !== path) continue;
      var stmtHash = extractHash(stmt.url);
      if (stmtHash === targetHash) return stmt;
    }
    return null;
  }

  function show(anchor) {
    window.clearTimeout(state.openTimer);
    if (!anchor || !anchor.isConnected) return;
    var path = normalizePath(anchor.href);
    var hash = extractHash(anchor.href);
    var statementRequest = isStatementHash(hash) ? loadStatements() : Promise.resolve([]);
    var catalogRequest = isStatementHash(hash) && path === normalizePath(window.location.href)
      ? Promise.resolve([])
      : loadIndex();

    Promise.all([catalogRequest, statementRequest]).then(function(results) {
      var articles = results[0];
      var statements = results[1];
      if (state.anchor !== anchor || !anchor.isConnected) return;

      var rendered = null;
      if (isStatementHash(hash) && statements.length) {
        var stmt = findStatement(statements, path, hash);
        if (stmt) {
          var headingParts = [stmt.label, stmt.name || stmt.title].filter(Boolean);
          var metaParts = [];
          [stmt.book, stmt.article, stmt.section].forEach(function(part) {
            if (part && metaParts.indexOf(part) < 0) metaParts.push(part);
          });
          rendered = renderPopup({
            title: headingParts.join(" · ") || "定理",
            preview: stmt.text || stmt.html || "",
            tags: metaParts.length ? [] : (stmt.tags || []),
            url: stmt.url
          }, { openLabel: "跳转到定理" });
          if (metaParts.length) {
            var metaBox = document.createElement("div");
            metaBox.className = "zdd-knowledge-preview-meta";
            var loc = document.createElement("span");
            loc.textContent = metaParts.join(" · ");
            metaBox.appendChild(loc);
            var openLink = rendered.popup.querySelector(".zdd-knowledge-preview-open");
            if (openLink) rendered.popup.insertBefore(metaBox, openLink);
            else rendered.popup.appendChild(metaBox);
          }
        }
      }

      if (!rendered) {
        var item = articles.find(function(candidate) {
          return isArticle(candidate) && normalizePath(candidate.url) === path;
        });
        if (!item) return;
        rendered = renderPopup(item);
      }

      if (state.prevDescribedBy === null) {
        state.prevDescribedBy = anchor.getAttribute("aria-describedby");
      }
      // Attach only the pure-text description paragraph, never the dialog containing buttons/links.
      anchor.setAttribute("aria-describedby", rendered.descId);
      positionPopup(anchor, rendered.popup);
      requestAnimationFrame(function() { rendered.popup.classList.add("is-visible"); });
    });
  }

  function scheduleOpen(anchor, delay) {
    cancelClose();
    if (state.anchor && state.anchor !== anchor) close();
    state.anchor = anchor;
    window.clearTimeout(state.openTimer);
    state.openTimer = window.setTimeout(function() { show(anchor); }, delay);
  }

  function cancelClose() {
    window.clearTimeout(state.closeTimer);
  }

  function scheduleClose() {
    window.clearTimeout(state.closeTimer);
    state.closeTimer = window.setTimeout(close, CLOSE_DELAY);
  }

  function close() {
    window.clearTimeout(state.openTimer);
    window.clearTimeout(state.closeTimer);
    if (state.anchor) {
      if (state.prevDescribedBy) state.anchor.setAttribute("aria-describedby", state.prevDescribedBy);
      else state.anchor.removeAttribute("aria-describedby");
      state.prevDescribedBy = null;
    }
    state.anchor = null;
    if (!state.popup || state.popup.hidden) return;
    state.popup.classList.remove("is-visible");
    window.setTimeout(function() {
      if (state.popup && !state.popup.classList.contains("is-visible")) state.popup.hidden = true;
    }, 170);
  }

  window.zddKnowledgePreview = {
    STATEMENT_HASH_RE: STATEMENT_HASH_RE,
    cleanPreviewText: cleanPreviewText,
    isStatementHash: isStatementHash,
    candidateAnchor: candidateAnchor,
    positionPopup: positionPopup,
    show: show,
    close: close
  };

  window.addEventListener("click", function(event) {
    if (!document.body || !document.body.classList.contains("article-layout")) return;
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var anchor = event.target && event.target.closest ? event.target.closest("a[href]") : null;
    if (!anchor) return;
    var hash = extractHash(anchor.href);
    if (!isStatementHash(hash)) return;
    event.preventDefault();
    event.stopPropagation();
    var id = hash.replace(/^#/, "");
    var target = document.getElementById(id);
    if (!target) return;
    var header = document.querySelector(".md-header");
    var offset = (header && header.getBoundingClientRect ? header.getBoundingClientRect().bottom : 0) + 24;
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollBy({ top: target.getBoundingClientRect().top - offset, behavior: reduceMotion ? "auto" : "smooth" });
    if (window.history && window.history.pushState) {
      window.history.pushState(null, "", "#" + id);
    }
  }, true);

  document.addEventListener("pointerdown", function(event) {
    if (event.pointerType === "touch") state.lastTouchAt = Date.now();
  }, true);
  document.addEventListener("mouseover", function(event) {
    if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var anchor = candidateAnchor(event.target);
    if (!anchor || (event.relatedTarget && anchor.contains(event.relatedTarget))) return;
    scheduleOpen(anchor, OPEN_DELAY);
  });
  document.addEventListener("mouseout", function(event) {
    var anchor = candidateAnchor(event.target);
    if (!anchor || (event.relatedTarget && anchor.contains(event.relatedTarget))) return;
    scheduleClose();
  });
  document.addEventListener("focusin", function(event) {
    if (Date.now() - state.lastTouchAt < 700) return;
    var anchor = candidateAnchor(event.target);
    if (anchor) scheduleOpen(anchor, FOCUS_DELAY);
  });
  document.addEventListener("focusout", function(event) {
    var anchor = candidateAnchor(event.target);
    if (anchor) scheduleClose();
  });
  document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") close();
  });
  window.addEventListener("scroll", close, {passive: true});
  window.addEventListener("resize", close);
})();
