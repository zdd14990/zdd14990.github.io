(function() {
  // Archive lookup for the console story. A search that exactly matches an
  // answer decrypts one archive card. Progress and reader preferences are
  // stored only in sessionStorage for the current tab; the bundle only holds
  // answer hashes and ciphertext.
  var script = document.currentScript;
  var scriptSrc = script && script.src ? script.src : window.location.href;
  var dataUrl = new URL("../assets/xh/archive.json", scriptSrc).href;
  var siteBase = new URL("../", scriptSrc).href;
  var PROGRESS_KEY = "zdd.xh.progress";
  var bundlePromise = null;
  var encoder = new TextEncoder();

  function normalize(text) {
    return String(text || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  }

  function hex(buffer) {
    return Array.from(new Uint8Array(buffer)).map(function(b) {
      return b.toString(16).padStart(2, "0");
    }).join("");
  }

  function fromHex(text) {
    var out = new Uint8Array(text.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(text.substr(i * 2, 2), 16);
    return out;
  }

  function fromBase64(text) {
    var raw = atob(text);
    var out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }

  function escapeHtml(text) {
    return String(text || "").replace(/[&<>"']/g, function(ch) {
      return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch];
    });
  }

  function readProgressMap() {
    try {
      var parsed = JSON.parse(sessionStorage.getItem(PROGRESS_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_error) {
      return {};
    }
  }

  function saveProgress(cardId, patch) {
    if (!cardId) return;
    try {
      var map = readProgressMap();
      var prev = map[cardId] || {};
      map[cardId] = Object.assign({}, prev, patch, {updatedAt: Date.now()});
      sessionStorage.setItem(PROGRESS_KEY, JSON.stringify(map));
    } catch (_error) {}
  }

  function loadBundle() {
    if (!bundlePromise) {
      bundlePromise = fetch(dataUrl, {cache: "no-cache"}).then(function(response) {
        if (!response.ok) {
          var httpErr = new Error("档案数据请求失败（HTTP " + response.status + "）");
          httpErr.isBundleError = true;
          throw httpErr;
        }
        return response.json();
      }).then(function(bundle) {
        if (!bundle || !Array.isArray(bundle.entries)) {
          var fmtErr = new Error("档案数据格式无效");
          fmtErr.isBundleError = true;
          throw fmtErr;
        }
        var index = {};
        bundle.entries.forEach(function(entry) { index[entry.id] = entry; });
        return {iter: bundle.iter, index: index};
      }).catch(function(error) {
        bundlePromise = null;
        if (error && !error.isBundleError) error.isBundleError = true;
        throw error;
      });
    }
    return bundlePromise;
  }

  function decrypt(norm, entry, iterations) {
    var subtle = window.crypto.subtle;
    return subtle.importKey("raw", encoder.encode(norm), "PBKDF2", false, ["deriveBits"]).then(function(base) {
      return subtle.deriveBits({name: "PBKDF2", hash: "SHA-256", salt: fromHex(entry.salt), iterations: iterations}, base, 256);
    }).then(function(bits) {
      var key = new Uint8Array(bits);
      var data = fromBase64(entry.data);
      var blocks = [];
      for (var b = 0; b * 32 < data.length; b++) {
        var input = new Uint8Array(36);
        input.set(key, 0);
        new DataView(input.buffer).setUint32(32, b);
        blocks.push(subtle.digest("SHA-256", input));
      }
      return Promise.all(blocks).then(function(pads) {
        var out = new Uint8Array(data.length);
        pads.forEach(function(pad, b) {
          var bytes = new Uint8Array(pad);
          for (var i = 0; i < 32 && b * 32 + i < data.length; i++) out[b * 32 + i] = data[b * 32 + i] ^ bytes[i];
        });
        return JSON.parse(new TextDecoder().decode(out));
      });
    });
  }

  function withBase(html) {
    return String(html || "").split("{{XH_BASE}}").join(siteBase);
  }

  var revealed = {};
  function fresh(key) {
    if (revealed[key]) return "";
    revealed[key] = true;
    return " is-fresh";
  }

  function renderErrorCard(query, error) {
    var detail = error && error.message ? error.message : "网络异常或档案文件暂时不可用";
    return '<section class="xh-card xh-card--error" role="alert" aria-label="西荒档案加载失败">'
      + '<header class="xh-card-head"><span>西荒档案 · 读取失败</span></header>'
      + '<h3 class="xh-card-title">无法加载西荒档案数据</h3>'
      + '<div class="xh-card-body"><p>' + escapeHtml(detail) + '</p>'
      + '<p>请检查网络连接后点击重试。</p></div>'
      + '<div class="xh-answer">'
      + '<button type="button" data-xh-retry="' + escapeHtml(query) + '">重新加载档案</button>'
      + '</div></section>';
  }

  function renderCard(payload) {
    var cardId = payload.kind === "ending" ? "ending:" + payload.title : "card:" + payload.no;
    var saved = readProgressMap()[cardId] || null;
    var resumeBadge = saved && (saved.scrollRatio >= 5 || saved.endingChoice)
      ? '<div class="xh-resume-note" data-xh-resume-note style="margin:0 0 0.6rem;font-size:0.7rem;color:var(--ed-muted);font-family:var(--ed-mono);">'
        + '已恢复上次阅读进度'
        + (saved.scrollRatio ? "（" + Math.min(100, Math.round(saved.scrollRatio)) + "%）" : "")
        + (saved.endingChoice ? " · 上次抉择：" + escapeHtml(saved.endingChoice) : "")
        + '</div>'
      : "";
    var expandBtn = '<button type="button" data-xh-reader-open style="margin-left:auto;padding:0.12rem 0.45rem;border:1px solid var(--ed-rule-strong);background:transparent;color:var(--ed-ink);font:inherit;cursor:pointer;">全屏阅读</button>';

    if (payload.kind === "ending") {
      return '<section class="xh-card xh-card--ending' + fresh("ending:" + payload.title) + '" data-xh-card-id="' + escapeHtml(cardId) + '" aria-label="西荒档案 结局">'
        + '<header class="xh-card-head"><span>西荒档案 · 结局</span>' + expandBtn + '</header>'
        + '<h3 class="xh-card-title">' + escapeHtml(payload.title) + '</h3>'
        + resumeBadge
        + '<div class="xh-card-body">' + withBase(payload.html) + '</div></section>';
    }
    var label = payload.kind === "cover" ? escapeHtml(payload.no) : escapeHtml(payload.no) + ' / ' + payload.total;
    var stamp = payload.kind === "cover" ? "卷首" : escapeHtml(payload.no);
    var html = '<section class="xh-card' + (payload.kind === "cover" ? " xh-card--cover" : "") + fresh("card:" + payload.no) + '" data-xh-card-id="' + escapeHtml(cardId) + '" aria-label="西荒档案 ' + escapeHtml(payload.no) + '">'
      + '<span class="xh-stamp" aria-hidden="true">' + stamp + '</span>'
      + '<header class="xh-card-head"><span>西荒档案 · ' + label + '</span>'
      + '<span class="xh-card-form">' + escapeHtml(payload.form) + '</span>' + expandBtn + '</header>'
      + '<h3 class="xh-card-title">' + escapeHtml(payload.title) + '</h3>'
      + resumeBadge
      + '<div class="xh-card-body">' + withBase(payload.html) + '</div>';
    if (payload.endings) {
      var endingKeys = Object.keys(payload.endings);
      var savedChoice = saved && saved.endingChoice && payload.endings[saved.endingChoice] ? saved.endingChoice : "";
      html += '<div class="xh-answer" role="group" aria-label="作答"' + (savedChoice ? ' hidden' : '') + '>'
        + '<button type="button" data-xh-answer="Y">Y</button>'
        + '<button type="button" data-xh-answer="N">N</button></div>';
      endingKeys.forEach(function(name) {
        var ending = payload.endings[name];
        var isHidden = !savedChoice || savedChoice !== name;
        html += '<div class="xh-ending" data-xh-ending="' + escapeHtml(name) + '"' + (isHidden ? ' hidden' : '') + '>'
          + '<h3 class="xh-card-title">' + escapeHtml(ending.title) + '</h3>'
          + '<div class="xh-card-body">' + withBase(ending.html) + '</div>'
          + '<div class="xh-rechoose-bar" style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.75rem;">'
          + '<button type="button" data-xh-rechoose style="padding:0.25rem 0.7rem;border:1px solid var(--ed-rule-strong);background:transparent;color:var(--ed-ink);font-family:var(--ed-mono);font-size:0.74rem;cursor:pointer;">重新抉择</button>';
        endingKeys.forEach(function(other) {
          if (other === name) return;
          html += '<button type="button" data-xh-switch-ending="' + escapeHtml(other) + '" style="padding:0.25rem 0.7rem;border:1px solid var(--ed-accent);background:transparent;color:var(--ed-accent);font-family:var(--ed-mono);font-size:0.74rem;cursor:pointer;">对比另一条线（' + escapeHtml(other) + '）</button>';
        });
        html += '</div></div>';
      });
    }
    return html + '</section>';
  }

  function lookup(query) {
    var norm = normalize(query);
    if (!norm || norm.length > 64) return Promise.resolve(null);
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.resolve(renderErrorCard(query, new Error("当前环境不支持 Web Crypto API（需要 HTTPS 或 localhost）")));
    }
    return Promise.all([
      loadBundle(),
      window.crypto.subtle.digest("SHA-256", encoder.encode("xh:" + norm))
    ]).then(function(results) {
      var entry = results[0].index[hex(results[1]).slice(0, 32)];
      if (!entry) return null;
      return decrypt(norm, entry, results[0].iter).then(renderCard);
    }).catch(function(error) {
      if (error && error.isBundleError) {
        return renderErrorCard(query, error);
      }
      return null;
    });
  }

  // ---- Reading overlay with wide/fullscreen toggle, mid-read Esc confirmation, and sessionStorage progress
  var reader = null;

  function isReaderMidDocument() {
    if (!reader) return false;
    var body = reader.querySelector("[data-xh-reader-body]");
    if (!body) return false;
    var maxScroll = body.scrollHeight - body.clientHeight;
    if (maxScroll <= 80) return false;
    return body.scrollTop > 120 && body.scrollTop < maxScroll - 48;
  }

  function setReaderConfirmArmed(armed) {
    if (!reader) return;
    var bar = reader.querySelector("[data-xh-reader-confirm]");
    if (bar) {
      bar.hidden = !armed;
      bar.style.display = armed ? "flex" : "none";
    }
    reader.dataset.confirmClose = armed ? "1" : "0";
    if (reader.confirmTimer) {
      window.clearTimeout(reader.confirmTimer);
      reader.confirmTimer = 0;
    }
    if (armed) {
      reader.confirmTimer = window.setTimeout(function() {
        setReaderConfirmArmed(false);
      }, 5000);
    }
  }

  function syncReaderScrollProgress() {
    if (!reader || !reader.activeCard) return;
    var card = reader.activeCard;
    var cardId = card.getAttribute("data-xh-card-id");
    var body = card.querySelector(".xh-card-body");
    if (!cardId || !body) return;
    var maxScroll = Math.max(1, body.scrollHeight - body.clientHeight);
    var ratio = Math.min(100, Math.max(0, Math.round(body.scrollTop / maxScroll * 100)));
    saveProgress(cardId, {scrollTop: body.scrollTop, scrollRatio: ratio});
  }

  function applySavedProgressToCard(card) {
    if (!card) return;
    var cardId = card.getAttribute("data-xh-card-id");
    if (!cardId) return;
    var saved = readProgressMap()[cardId];
    if (!saved) return;

    if (saved.endingChoice) {
      var endings = card.querySelectorAll("[data-xh-ending]");
      if (endings.length) {
        var matched = false;
        endings.forEach(function(node) {
          var isMatch = node.getAttribute("data-xh-ending") === saved.endingChoice;
          node.hidden = !isMatch;
          if (isMatch) matched = true;
        });
        var group = card.querySelector(".xh-answer");
        if (group && matched) group.hidden = true;
      }
    }

    if (saved.scrollTop > 0) {
      window.requestAnimationFrame(function() {
        var body = card.querySelector(":scope > .xh-card-body");
        if (body) body.scrollTop = saved.scrollTop;
      });
    }
  }

  function applyReaderMode() {
    if (!reader) return;
    var dialog = reader.querySelector(".xh-reader-dialog");
    var toggle = reader.querySelector("[data-xh-toggle-width]");
    var full = Boolean(reader.fullscreen);
    dialog.classList.toggle("is-fullscreen", full);
    dialog.style.maxWidth = full ? "100vw" : "min(74rem, 94vw)";
    dialog.style.width = full ? "100vw" : "min(74rem, 94vw)";
    dialog.style.height = full ? "100vh" : "min(88vh, 58rem)";
    dialog.style.borderRadius = full ? "0" : "4px";
    toggle.textContent = full ? "退出全屏" : "全屏 / 宽屏";
    toggle.setAttribute("aria-pressed", String(full));
    var activeId = reader.activeCard && reader.activeCard.getAttribute("data-xh-card-id");
    if (activeId) saveProgress(activeId, {wideMode: full});
  }

  function closeReader(skipConfirm) {
    if (!reader || reader.hidden) return;
    if (!skipConfirm && isReaderMidDocument() && reader.dataset.confirmClose !== "1") {
      setReaderConfirmArmed(true);
      return;
    }
    setReaderConfirmArmed(false);
    syncReaderScrollProgress();
    if (document.fullscreenElement && reader.contains(document.fullscreenElement) && document.exitFullscreen) {
      try { document.exitFullscreen(); } catch (_error) {}
    }
    if (reader.activeCard) {
      var inlineBody = reader.activeCard.querySelector(":scope > .xh-card-body");
      if (inlineBody) {
        inlineBody.style.maxHeight = "";
        inlineBody.style.overflowY = "";
      }
      reader.activeCard.style.borderLeft = "";
      reader.activeCard.style.borderBottom = "";
      if (reader.anchor && reader.anchor.parentNode) {
        reader.anchor.parentNode.insertBefore(reader.activeCard, reader.anchor);
        reader.anchor.remove();
      }
      reader.activeCard = null;
      reader.anchor = null;
    }
    reader.hidden = true;
    reader.style.display = "none";
    document.body.classList.remove("xh-reader-open");
  }

  function openReader(card) {
    if (!card) return;
    if (!reader) {
      reader = document.createElement("div");
      reader.className = "xh-reader-overlay";
      reader.hidden = true;
      reader.setAttribute("role", "dialog");
      reader.setAttribute("aria-modal", "true");
      reader.setAttribute("aria-label", "西荒档案阅读器");
      reader.style.cssText = "position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;"
        + "padding:1rem;background:rgba(16,14,12,0.72);backdrop-filter:blur(2px);";
      reader.innerHTML = '<div class="xh-reader-dialog" style="display:flex;flex-direction:column;max-width:min(74rem,94vw);width:min(74rem,94vw);height:min(88vh,58rem);'
        + 'background:var(--ed-paper,var(--md-default-bg-color,#faf6ee));color:var(--ed-ink,var(--md-default-fg-color,#222));'
        + 'border:1px solid var(--ed-rule-strong,rgba(120,100,70,0.4));box-shadow:0 18px 48px rgba(0,0,0,0.35);overflow:hidden;">'
        + '<div class="xh-reader-bar" style="display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;padding:0.6rem 0.9rem;border-bottom:1px solid var(--ed-rule,rgba(120,100,70,0.25));font-family:var(--ed-mono,monospace);font-size:0.72rem;">'
        + '<span data-xh-reader-title style="color:var(--ed-muted,inherit);">西荒档案</span>'
        + '<span style="margin-left:auto;display:inline-flex;gap:0.45rem;">'
        + '<button type="button" data-xh-toggle-width aria-pressed="false" style="padding:0.2rem 0.55rem;border:1px solid var(--ed-rule-strong,currentColor);background:transparent;color:inherit;font:inherit;cursor:pointer;">全屏 / 宽屏</button>'
        + '<button type="button" data-xh-reader-close style="padding:0.2rem 0.55rem;border:1px solid var(--ed-rule-strong,currentColor);background:transparent;color:inherit;font:inherit;cursor:pointer;">关闭 (Esc)</button>'
        + '</span></div>'
        + '<div class="xh-reader-confirm" data-xh-reader-confirm hidden role="alert" style="display:none;align-items:center;justify-content:space-between;gap:0.75rem;flex-wrap:wrap;padding:0.5rem 0.9rem;border-bottom:1px solid var(--ed-accent,#a33);background:var(--ed-paper-deep,rgba(160,50,50,0.08));font-size:0.76rem;">'
        + '<span>当前处于阅读中段，确定要关闭阅读器吗？</span>'
        + '<span style="display:inline-flex;gap:0.45rem;">'
        + '<button type="button" data-xh-cancel-close style="padding:0.2rem 0.55rem;border:1px solid var(--ed-rule-strong,currentColor);background:transparent;color:inherit;font:inherit;cursor:pointer;">继续阅读</button>'
        + '<button type="button" data-xh-confirm-close style="padding:0.2rem 0.55rem;border:1px solid var(--ed-accent,#a33);background:var(--ed-accent,#a33);color:#fff;font:inherit;cursor:pointer;">确认关闭</button>'
        + '</span></div>'
        + '<div class="xh-reader-stage" data-xh-reader-body style="flex:1;overflow-y:auto;padding:1rem 1.25rem 1.5rem;"></div>'
        + '</div>';
      document.body.appendChild(reader);

      reader.addEventListener("click", function(event) {
        if (event.target === reader) closeReader(false);
      });
      reader.querySelector("[data-xh-reader-close]").addEventListener("click", function() {
        closeReader(true);
      });
      reader.querySelector("[data-xh-cancel-close]").addEventListener("click", function() {
        setReaderConfirmArmed(false);
      });
      reader.querySelector("[data-xh-confirm-close]").addEventListener("click", function() {
        closeReader(true);
      });
      reader.querySelector("[data-xh-toggle-width]").addEventListener("click", function() {
        reader.fullscreen = !reader.fullscreen;
        var dialog = reader.querySelector(".xh-reader-dialog");
        if (reader.fullscreen && dialog.requestFullscreen) {
          dialog.requestFullscreen().catch(function() {});
        } else if (!reader.fullscreen && document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(function() {});
        }
        applyReaderMode();
      });

      var scrollSaveTimer = 0;
      reader.querySelector("[data-xh-reader-body]").addEventListener("scroll", function() {
        if (reader.dataset.confirmClose === "1") setReaderConfirmArmed(false);
        window.clearTimeout(scrollSaveTimer);
        scrollSaveTimer = window.setTimeout(syncReaderScrollProgress, 120);
      }, {passive: true});

      document.addEventListener("fullscreenchange", function() {
        if (!reader || reader.hidden) return;
        var isFs = Boolean(document.fullscreenElement && reader.contains(document.fullscreenElement));
        if (reader.fullscreen !== isFs) {
          reader.fullscreen = isFs;
          applyReaderMode();
        }
      });

      document.addEventListener("keydown", function(event) {
        if (!reader || reader.hidden) return;
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          closeReader(false);
        }
      }, true);
    }

    closeReader(true);
    reader.anchor = document.createElement("div");
    reader.anchor.className = "xh-reader-anchor";
    reader.anchor.hidden = true;
    if (card.parentNode) card.parentNode.insertBefore(reader.anchor, card);
    reader.activeCard = card;

    var stage = reader.querySelector("[data-xh-reader-body]");
    var titleNode = card.querySelector(".xh-card-title");
    reader.querySelector("[data-xh-reader-title]").textContent = titleNode ? titleNode.textContent.trim() : "西荒档案";
    card.style.borderLeft = "0";
    card.style.borderBottom = "0";
    stage.appendChild(card);

    var inlineBody = card.querySelector(":scope > .xh-card-body");
    if (inlineBody) {
      inlineBody.style.maxHeight = "none";
      inlineBody.style.overflowY = "visible";
    }

    var cardId = card.getAttribute("data-xh-card-id");
    var saved = cardId ? readProgressMap()[cardId] : null;
    reader.fullscreen = Boolean(saved && saved.wideMode);
    reader.hidden = false;
    reader.style.display = "flex";
    document.body.classList.add("xh-reader-open");
    applyReaderMode();

    window.requestAnimationFrame(function() {
      if (saved && saved.scrollTop > 0) stage.scrollTop = saved.scrollTop;
      else stage.scrollTop = 0;
    });
  }

  function selectEnding(card, answer) {
    if (!card || !answer) return;
    card.querySelectorAll("[data-xh-ending]").forEach(function(node) {
      node.hidden = node.getAttribute("data-xh-ending") !== answer;
    });
    var group = card.querySelector(".xh-answer");
    if (group) group.hidden = true;
    var cardId = card.getAttribute("data-xh-card-id");
    if (cardId) saveProgress(cardId, {endingChoice: answer});
  }

  function showAnswerChoices(card) {
    if (!card) return;
    card.querySelectorAll("[data-xh-ending]").forEach(function(node) {
      node.hidden = true;
    });
    var group = card.querySelector(".xh-answer");
    if (group) group.hidden = false;
    var cardId = card.getAttribute("data-xh-card-id");
    if (cardId) saveProgress(cardId, {endingChoice: ""});
  }

  document.addEventListener("click", function(event) {
    var answerBtn = event.target.closest && event.target.closest("[data-xh-answer]");
    if (answerBtn) {
      var answerCard = answerBtn.closest(".xh-card");
      if (answerCard) selectEnding(answerCard, answerBtn.getAttribute("data-xh-answer"));
      return;
    }

    var rechooseBtn = event.target.closest && event.target.closest("[data-xh-rechoose]");
    if (rechooseBtn) {
      var rechooseCard = rechooseBtn.closest(".xh-card");
      if (rechooseCard) showAnswerChoices(rechooseCard);
      return;
    }

    var switchBtn = event.target.closest && event.target.closest("[data-xh-switch-ending]");
    if (switchBtn) {
      var switchCard = switchBtn.closest(".xh-card");
      if (switchCard) selectEnding(switchCard, switchBtn.getAttribute("data-xh-switch-ending"));
      return;
    }

    var openBtn = event.target.closest && event.target.closest("[data-xh-reader-open]");
    if (openBtn) {
      var targetCard = openBtn.closest(".xh-card");
      if (targetCard) openReader(targetCard);
      return;
    }

    var retryBtn = event.target.closest && event.target.closest("[data-xh-retry]");
    if (retryBtn) {
      var retryQuery = retryBtn.getAttribute("data-xh-retry") || "";
      var errorCard = retryBtn.closest(".xh-card--error");
      retryBtn.disabled = true;
      retryBtn.textContent = "正在重试…";
      lookup(retryQuery).then(function(resultHtml) {
        if (!errorCard || !errorCard.parentNode) return;
        if (resultHtml) {
          errorCard.insertAdjacentHTML("beforebegin", resultHtml);
          var newCard = errorCard.previousElementSibling;
          errorCard.remove();
          if (newCard) applySavedProgressToCard(newCard);
        } else {
          retryBtn.disabled = false;
          retryBtn.textContent = "重新加载档案";
        }
      });
    }
  });

  document.addEventListener("scroll", function(event) {
    var body = event.target && event.target.closest && event.target.closest(".xh-card > .xh-card-body");
    if (!body) return;
    var card = body.closest(".xh-card");
    var cardId = card && card.getAttribute("data-xh-card-id");
    if (!cardId) return;
    var maxScroll = Math.max(1, body.scrollHeight - body.clientHeight);
    var ratio = Math.min(100, Math.max(0, Math.round(body.scrollTop / maxScroll * 100)));
    saveProgress(cardId, {scrollTop: body.scrollTop, scrollRatio: ratio});
  }, true);

  window.ZddStory = {
    lookup: lookup,
    loadBundle: loadBundle,
    openReader: openReader,
    closeReader: closeReader
  };
})();
