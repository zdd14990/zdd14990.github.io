(function() {
  var state = {
    posts: [],
    searchIndex: null,
    loaded: false,
    loadStatus: "idle",
    requestVersion: 0,
    resultRows: [],
    selectedResultIndex: -1,
    resultQuery: "",
    retryAction: null,
    input: null,
    resultBox: null,
    ghost: null,
    overlay: null,
    returnFocus: null,
    inertSnapshot: [],
    liveStatus: null,
    lastIpCommand: "/ip",
    selectedCommandIndex: 0,
    selectedSuggestionIndex: 0,
    commandRows: [],
    suggestionRows: [],
    suggestionBase: "",
    activeScope: "home"
  };

  var helpCategories = ["Navigation", "Knowledge", "Tools", "Site"];
  var commands = [
    {name: "/lab", syntax: "/lab", kind: "jump", category: "Navigation", desc: "Open the experiment index."},
    {name: "/next", syntax: "/next", kind: "jump", category: "Navigation", advanced: true, desc: "Open the next article in this folder."},
    {name: "/prev", syntax: "/prev", kind: "jump", category: "Navigation", advanced: true, desc: "Open the previous article in this folder."},
    {name: "/rewind", syntax: "/rewind", kind: "jump", category: "Navigation", advanced: true, desc: "Return to the last article you opened."},
    {name: "/random", syntax: "/random [tag:<tag>|category:<category>]", kind: "jump", category: "Knowledge", fill: "/random ", desc: "Open a random post or lab."},
    {name: "/latest", syntax: "/latest", kind: "query", category: "Knowledge", desc: "Show the latest dated articles."},
    {name: "/tag", syntax: "/tag <tag>", kind: "jump", category: "Knowledge", fill: "/tag ", desc: "Open the result page for a tag."},
    {name: "/thm", syntax: "/thm [keyword]", kind: "query", category: "Knowledge", fill: "/thm ", desc: "Search theorems, definitions and exercises; without a keyword, open the index."},
    {name: "/quiz", syntax: "/quiz [definition|theorem|problem] [tag:<tag>]", kind: "view", category: "Knowledge", fill: "/quiz ", desc: "Draw a random card to review a theorem, definition or exercise."},
    {name: "/pdf", syntax: "/pdf", kind: "query", category: "Knowledge", advanced: true, desc: "List articles with PDF readers or downloads."},
    {name: "/tex", syntax: "/tex [formula]", kind: "jump", category: "Tools", fill: "/tex ", desc: "Open the LaTeX playground, optionally prefilled."},
    {name: "/plot", syntax: "/plot [expression]", kind: "jump", category: "Tools", fill: "/plot ", desc: "Open the function plotter, optionally prefilled."},
    {name: "/life", syntax: "/life", kind: "jump", category: "Tools", desc: "Open Conway's Game of Life."},
    {name: "/diagram", syntax: "/diagram", kind: "jump", category: "Tools", desc: "Open the commutative diagram editor."},
    {name: "/dungeon", syntax: "/dungeon [seed]", kind: "jump", category: "Tools", fill: "/dungeon ", desc: "Open Isaac Map Lab, optionally with a seed."},
    {name: "/theme", syntax: "/theme [light|dark]", kind: "view", category: "Site", fill: "/theme ", desc: "Switch the color theme."},
    {name: "/count", syntax: "/count", kind: "stats", category: "Site", desc: "Show content, category, tag, word and PDF counts."},
    {name: "/log", syntax: "/log", kind: "query", category: "Site", advanced: true, desc: "Show recent update notes."},
    {name: "/ip", syntax: "/ip", kind: "query", category: "Site", advanced: true, desc: "Show your visitor IP address (asks before contacting external API)."},
    {name: "/404", syntax: "/404", kind: "jump", category: "Site", advanced: true, desc: "Enter the 404 page on purpose."},
    {name: "/clear", syntax: "/clear", kind: "system", category: "Site", desc: "Clear the console result."},
    {name: "/kill", syntax: "/kill", kind: "system", category: "Site", advanced: true, desc: "Crash the page, politely."},
    {name: "/help", syntax: "/help [advanced]", kind: "system", category: "Site", fill: "/help ", desc: "Show commands grouped by purpose."}
  ];
  var updateLogs = [
    {
      date: "2026-10-18",
      title: "Site rebuild",
      detail: "Editorial paper-and-ink theme with numbered chapter openers and statements; page transitions, statement rail, running header and outline mode; theorem index with /thm and /quiz; course navigation; giscus comments; click a formula to copy its LaTeX."
    },
    {
      date: "2026-08-11",
      title: "Personal OS and passage search",
      detail: "A knowledge OS page and search that matches individual passages and sections, not only titles."
    },
    {
      date: "2026-08-10",
      title: "Knowledge playground",
      detail: "Added Lab experiments, reusable article widgets, internal article previews, and matching console routes."
    },
    {
      date: "2026-07-06",
      title: "Global command console",
      detail: "Moved the homepage search console into a reusable site-wide overlay with command completion, Ctrl+Enter launch, and shared search data."
    },
    {
      date: "2026-07-06",
      title: "Command set cleanup",
      detail: "Reduced /help to common commands, moved power tools to /help advanced, and added /next, /prev, /log, /tex and /ip."
    },
    {
      date: "2026-07-06",
      title: "Navigation simplification",
      detail: "Kept Friends on the homepage only and replaced it elsewhere with a lightweight Search entry."
    },
    {
      date: "2026-07-05",
      title: "Blog catalog redesign",
      detail: "Rebuilt the Blog page as an expandable catalog with category cards, article cards, and smoother folder transitions."
    },
    {
      date: "2026-07-05",
      title: "Theme polish",
      detail: "Switched the old image background to solid color themes and unified card colors across Home, Blog, Tags and article pages."
    }
  ];

  function normalize(text) {
    return String(text || "").toLowerCase();
  }

  function escapeHtml(text) {
    return String(text || "").replace(/[&<>"']/g, function(ch) {
      return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[ch];
    });
  }

  function unique(values) {
    var seen = {};
    var out = [];
    values.forEach(function(value) {
      if (!value || seen[value]) return;
      seen[value] = true;
      out.push(value);
    });
    return out;
  }

  function loadPosts(includePassages) {
    if (state.loaded && (!includePassages || state.searchIndex)) return Promise.resolve(state.posts);
    state.loadStatus = "loading";
    var loader = window.ZddContentData;
    var request = includePassages ? loader.loadSearchIndex() : loader.loadCatalog();
    return request.then(function(data) {
      if (includePassages) state.searchIndex = data;
      state.posts = data.documents;
      state.loaded = true;
      state.loadStatus = "ready";
      return state.posts;
    }).catch(function(error) {
      state.loadStatus = "error";
      throw error;
    });
  }

  function allTags() {
    var tags = [];
    state.posts.forEach(function(post) {
      tags = tags.concat(post.tags || []);
    });
    return unique(tags).sort();
  }

  function allCategories() {
    var categories = [];
    state.posts.forEach(function(post) {
      if (post.type && post.type !== "post") return;
      categories = categories.concat(post.categories || []);
    });
    return unique(categories).sort();
  }

  function siteUrl(path) {
    var base = window.zddPublicSearchIndexUrl || "/assets/zdd-public-search-index.json";
    var prefix = "/";
    try {
      var url = new URL(base, window.location.href);
      var marker = "/assets/zdd-public-search-index.json";
      prefix = url.pathname.endsWith(marker) ? url.pathname.slice(0, url.pathname.length - marker.length) + "/" : "/";
    } catch (e) {}
    return prefix + String(path || "").replace(/^\/+/, "");
  }

  function navigate(url) {
    window.location.href = url;
  }

  function hasBlockingSurface() {
    if (!document.body) return false;
    if (document.body.classList.contains("os-layout")) return true;
    if (document.querySelector && document.querySelector("dialog[open]")) return true;
    if (state.overlay && !state.overlay.hidden) return true;
    return !!(document.body.classList && document.body.classList.contains("zdd-search-open"));
  }

  function shouldIgnoreShortcut(event) {
    if (!event) return true;
    if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return true;
    return hasBlockingSurface();
  }

  function isEditableElement(el) {
    if (!el) return false;
    if (el.isContentEditable) return true;
    return /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName || "");
  }

  window.zddShortcutGuard = {
    hasBlockingSurface: hasBlockingSurface,
    shouldIgnore: shouldIgnoreShortcut,
    isEditable: isEditableElement
  };

  function clearResultSelection() {
    state.resultRows = [];
    state.selectedResultIndex = -1;
    state.resultQuery = "";
    if (state.input) state.input.removeAttribute("aria-activedescendant");
  }

  function syncComboboxAria(expanded) {
    if (!state.input) return;
    state.input.setAttribute("aria-expanded", expanded ? "true" : "false");
  }

  function ensureLiveStatus() {
    if (state.liveStatus && state.liveStatus.isConnected !== false) return state.liveStatus;
    if (!document.body || !document.createElement) return null;
    var node = document.getElementById("zdd-search-live-status");
    if (!node) {
      node = document.createElement("div");
      node.id = "zdd-search-live-status";
      node.className = "zdd-sr-only";
      node.setAttribute("role", "status");
      node.setAttribute("aria-live", "polite");
      node.setAttribute("aria-atomic", "true");
      document.body.appendChild(node);
    }
    state.liveStatus = node;
    return node;
  }

  function announceStatus(message) {
    var node = ensureLiveStatus();
    if (!node) return;
    node.textContent = "";
    window.setTimeout(function() {
      if (state.liveStatus === node) node.textContent = String(message || "");
    }, 20);
  }

  function hideResults() {
    state.requestVersion += 1;
    clearResultSelection();
    if (state.resultBox) {
      state.resultBox.innerHTML = "";
      state.resultBox.hidden = true;
    }
    state.commandRows = [];
    state.suggestionRows = [];
    updateGhost("");
    syncComboboxAria(false);
  }

  function updateHomeSearchState() {
    var homeInput = document.getElementById("home-search-input");
    if (!homeInput) return;
    document.body.classList.toggle("home-search-active", !!homeInput.value.trim());
  }

  function updateGhost(text) {
    if (!state.ghost || !state.input) return;
    var current = state.input.value;
    var value = String(text || "");
    if (!value || value === current) {
      state.ghost.textContent = "";
      state.ghost.hidden = true;
      return;
    }
    state.ghost.textContent = "Tab → " + value.replace(/\s+$/, " ");
    state.ghost.hidden = false;
  }

  function firstCompletion() {
    if (state.suggestionRows.length) return state.suggestionBase + state.suggestionRows[state.selectedSuggestionIndex || 0].value;
    if (state.commandRows.length) return state.commandRows[state.selectedCommandIndex || 0].fill || state.commandRows[state.selectedCommandIndex || 0].name;
    return "";
  }

  function postResult(post) {
    var contentType = post.type || "post";
    var category = (post.categories || []).join(" / ") || contentType;
    var detail = contentType === "post"
      ? category + " · " + Number(post.words || 0).toLocaleString() + " words"
      : category + (post.date ? " · " + post.date : "");
    return '<a class="zdd-search-result" href="' + escapeHtml(post.url) + '">'
      + '<span class="zdd-search-title">' + escapeHtml(post.title) + '</span>'
      + '<span class="zdd-search-meta">' + escapeHtml(detail) + '</span>'
      + '</a>';
  }

  function highlightedHtml(text, terms) {
    var core = window.ZddSearchCore;
    if (!core) return escapeHtml(text);
    return core.highlightParts(text, terms || []).map(function(part) {
      var value = escapeHtml(part.text);
      return part.highlighted ? '<mark class="zdd-search-hit">' + value + '</mark>' : value;
    }).join("");
  }

  function passageResult(result) {
    var meta = [result.sourceType, result.subtitle, result.date].filter(Boolean);
    (result.tags || []).slice(0, 2).forEach(function(tag) { meta.push("#" + tag); });
    var breadcrumb = (result.breadcrumb || []).filter(function(label, index, labels) {
      return label && labels.indexOf(label) === index && normalize(label) !== normalize(result.title);
    }).join(" › ");
    return '<a class="zdd-search-result zdd-passage-result" href="' + escapeHtml(result.url) + '">'
      + '<span class="zdd-search-title">' + highlightedHtml(result.title, result.highlights) + '</span>'
      + (result.section ? '<span class="zdd-search-section">' + highlightedHtml(result.section, result.highlights) + '</span>' : '')
      + (breadcrumb && normalize(breadcrumb) !== normalize(result.section) ? '<span class="zdd-search-location">' + highlightedHtml(breadcrumb, result.highlights) + '</span>' : '')
      + '<span class="zdd-search-preview">' + highlightedHtml(result.snippet, result.highlights) + '</span>'
      + '<span class="zdd-search-meta">' + highlightedHtml(meta.join(" · "), result.highlights) + '</span>'
      + '</a>';
  }

  function commandButton(command, index) {
    var active = index === state.selectedCommandIndex ? " is-active" : "";
    return '<button class="zdd-command-row' + active + '" type="button" role="option" aria-selected="' + (index === state.selectedCommandIndex ? "true" : "false") + '" data-command-index="' + index + '">'
      + '<span class="zdd-command-main">'
      + '<span class="zdd-command-name">' + escapeHtml(command.name) + '</span>'
      + '<span class="zdd-command-desc">' + escapeHtml(command.desc) + '</span>'
      + '</span>'
      + '<span class="zdd-command-side">'
      + '<span class="zdd-command-kind">' + escapeHtml(command.kind) + '</span>'
      + '<span class="zdd-command-syntax">' + escapeHtml(command.syntax) + '</span>'
      + '</span>'
      + '</button>';
  }

  function suggestionButton(item, index) {
    var active = index === state.selectedSuggestionIndex ? " is-active" : "";
    return '<button class="zdd-command-row zdd-command-suggestion' + active + '" type="button" role="option" aria-selected="' + (index === state.selectedSuggestionIndex ? "true" : "false") + '" data-suggestion-index="' + index + '">'
      + '<span class="zdd-command-main">'
      + '<span class="zdd-command-name">' + escapeHtml(item.label) + '</span>'
      + '<span class="zdd-command-desc">' + escapeHtml(item.desc || "Complete with Tab") + '</span>'
      + '</span>'
      + '<span class="zdd-command-side">'
      + '<span class="zdd-command-kind">' + escapeHtml(item.kind || "arg") + '</span>'
      + '<span class="zdd-command-syntax">' + escapeHtml(state.suggestionBase + item.value) + '</span>'
      + '</span>'
      + '</button>';
  }

  function matchingOptions(prefix, values, prefixSymbol, kind) {
    var needle = normalize(prefix || "");
    // An empty prefix lists the first options, so "/random tag:" shows what to type.
    return values.filter(function(value) {
      return normalize(value).indexOf(needle) === 0;
    }).slice(0, 12).map(function(value) {
      return {
        value: value,
        label: (prefixSymbol || "") + value,
        kind: kind || "arg"
      };
    });
  }

  function renderSuggestionPanel(base, prefix, prompt, values, prefixSymbol, kind) {
    if (!state.resultBox) return;
    state.suggestionBase = base;
    state.suggestionRows = matchingOptions(prefix, values, prefixSymbol, kind);
    state.commandRows = [];
    state.selectedSuggestionIndex = Math.max(0, Math.min(state.selectedSuggestionIndex, state.suggestionRows.length - 1));
    state.resultBox.innerHTML = '<div class="zdd-command-panel">'
      + '<div class="zdd-command-prompt">' + escapeHtml(prompt || "Completion") + '</div>'
      + (state.suggestionRows.length ? state.suggestionRows.map(suggestionButton).join("") : '<div class="zdd-command-empty">No matching option found.</div>')
      + '</div>';
    state.resultBox.hidden = false;
    syncComboboxAria(true);
    updateGhost(firstCompletion());
    announceStatus(state.suggestionRows.length ? "找到 " + state.suggestionRows.length + " 个补全项" : "没有匹配的补全项");
  }

  function renderCommandParameters(raw) {
    var randomTag = raw.match(/^\/random\s+tag:([^\s]*)$/i);
    if (randomTag) {
      renderSuggestionPanel("/random tag:", randomTag[1], "/random tag:<tag>", allTags(), "#", "tag");
      return true;
    }
    var randomCategory = raw.match(/^\/random\s+category:([^\s]*)$/i);
    if (randomCategory) {
      renderSuggestionPanel("/random category:", randomCategory[1], "/random category:<category>", allCategories(), "", "category");
      return true;
    }
    var tagCommand = raw.match(/^\/tag\s+([^\s]*)$/i);
    if (tagCommand) {
      renderSuggestionPanel("/tag ", tagCommand[1], "/tag <tag>", allTags(), "#", "tag");
      return true;
    }
    var quizTag = raw.match(/^\/quiz(?:\s+\S+)?\s+tag:([^\s]*)$/i);
    if (quizTag) {
      var quizBase = raw.slice(0, raw.length - quizTag[1].length);
      renderSuggestionPanel(quizBase, quizTag[1], "/quiz [kind] tag:<tag>", allTags(), "#", "tag");
      return true;
    }
    var quizKind = raw.match(/^\/quiz\s+([a-z]*)$/i);
    if (quizKind) {
      renderSuggestionPanel("/quiz ", quizKind[1], "/quiz <kind>", ["definition", "theorem", "problem", "tag:"], "", "kind");
      return true;
    }
    var themeCommand = raw.match(/^\/theme\s+([^\s]*)$/i);
    if (themeCommand) {
      renderSuggestionPanel("/theme ", themeCommand[1], "/theme <preset>", ["light", "dark"], "", "theme");
      return true;
    }
    return false;
  }

  function renderCommandPanel(query, mode) {
    if (!state.resultBox) return;
    var raw = String(query || "").trim();
    if (mode !== "help" && renderCommandParameters(raw)) return;
    var needle = normalize(raw.replace(/^\//, "").split(/\s+/)[0]);
    var pool = commands;
    if (mode === "help") {
      pool = commands.filter(function(command) {
        return !command.advanced;
      });
    } else if (mode === "advanced") {
      pool = commands.filter(function(command) {
        return command.advanced;
      });
    }
    if (mode !== "help" && mode !== "advanced" && (!raw || raw === "/" || !needle)) {
      hideResults();
      return;
    }
    state.commandRows = pool.filter(function(command) {
      if ((mode === "help" || mode === "advanced") && !needle) return true;
      return normalize(command.name).replace(/^\//, "").indexOf(needle) === 0;
    });
    state.suggestionRows = [];
    state.selectedCommandIndex = Math.max(0, Math.min(state.selectedCommandIndex, state.commandRows.length - 1));
    var rows = state.commandRows.map(commandButton).join("");
    if ((mode === "help" || mode === "advanced") && state.commandRows.length) {
      rows = helpCategories.map(function(category) {
        var grouped = state.commandRows.map(function(command, index) {
          return {command: command, index: index};
        }).filter(function(item) {
          return item.command.category === category;
        });
        if (!grouped.length) return "";
        return '<section class="zdd-command-group"><div class="zdd-command-group-title">' + escapeHtml(category) + '</div>'
          + grouped.map(function(item) { return commandButton(item.command, item.index); }).join("") + '</section>';
      }).join("");
    }
    state.resultBox.innerHTML = '<div class="zdd-command-panel">'
      + (rows || '<div class="zdd-command-empty">No command found.</div>') + '</div>';
    state.resultBox.hidden = false;
    syncComboboxAria(true);
    updateGhost(firstCompletion());
    announceStatus(state.commandRows.length ? "找到 " + state.commandRows.length + " 个命令" : "没有匹配的命令");
  }

  function renderCommandOutput(command, title, body) {
    if (!state.resultBox) return;
    state.requestVersion += 1;
    state.commandRows = [];
    state.suggestionRows = [];
    updateGhost("");
    state.resultBox.innerHTML = '<div class="zdd-command-panel zdd-command-output">'
      + '<div class="zdd-command-prompt">&gt; ' + escapeHtml(command) + '</div>'
      + '<div class="zdd-command-output-title">' + escapeHtml(title) + '</div>'
      + '<div class="zdd-command-output-body">' + body + '</div>'
      + '<div class="zdd-command-hint">Enter: rerun · Esc: close</div>'
      + '</div>';
    state.resultBox.hidden = false;
    syncComboboxAria(true);
    announceStatus(title);
  }

  function renderPostOutput(command, title, matches, emptyText) {
    var body = matches.length
      ? '<div class="zdd-command-posts">' + matches.map(postResult).join("") + '</div>'
      : '<div class="zdd-command-empty">' + escapeHtml(emptyText || "No result.") + '</div>';
    renderCommandOutput(command, title, body);
  }

  function completeCommand(command) {
    if (!command || !state.input) return;
    state.input.value = command.fill || command.name;
    state.input.focus();
    renderCommandPanel(state.input.value);
  }

  function completeSuggestion() {
    if (!state.input || !state.suggestionRows.length) return;
    state.input.value = state.suggestionBase + state.suggestionRows[state.selectedSuggestionIndex || 0].value;
    state.input.focus();
    renderCommandPanel(state.input.value);
  }

  function randomPost(items) {
    if (!items.length) return null;
    return items[Math.floor(Math.random() * items.length)];
  }

  function currentArticleIndex() {
    var current = window.location.pathname.replace(/\/index\.html$/, "/");
    return state.posts.findIndex(function(post) {
      try {
        return new URL(post.url, window.location.origin).pathname.replace(/\/index\.html$/, "/") === current;
      } catch (e) {
        return post.url === current;
      }
    });
  }

  function currentArticle() {
    var index = currentArticleIndex();
    return index >= 0 ? state.posts[index] : null;
  }

  function jumpRelative(commandLine, direction) {
    var current = currentArticle();
    if (!current) {
      renderCommandOutput(commandLine, "No current article", '<div class="zdd-command-empty">Open an article first, then use this command.</div>');
      return;
    }
    var targetUrl = direction > 0 ? current.next_url : current.prev_url;
    if (targetUrl) {
      navigate(targetUrl);
    } else {
      renderCommandOutput(commandLine, "Folder edge", '<div class="zdd-command-empty">No more article in this folder direction.</div>');
    }
  }

  function rewindArticle(commandLine) {
    var history = window.zddReadArticleHistory ? window.zddReadArticleHistory() : [];
    if (!history.length) {
      renderCommandOutput(commandLine, "No previous article", '<div class="zdd-command-empty">No article history yet.</div>');
      return;
    }
    var currentPath = window.location.pathname;
    for (var i = history.length - 1; i >= 0; i--) {
      if (history[i].url && history[i].url !== currentPath) {
        navigate(history[i].url);
        return;
      }
    }
    renderCommandOutput(commandLine, "No previous article", '<div class="zdd-command-empty">Only the current article is in history.</div>');
  }

  function setMaterialTheme(mode) {
    var normalized = normalize(mode || "");
    var current = document.body.getAttribute("data-md-color-scheme") === "slate" ? "dark" : "light";
    if (!normalized) normalized = current === "dark" ? "light" : "dark";
    if (normalized === current) return normalized;
    // Use the header toggle, so theme-fade.js cross-fades (and respects reduced motion).
    var toggle = Array.prototype.find.call(document.querySelectorAll(".md-header__option label[for]"), function(label) {
      return !label.hidden && label.offsetParent !== null;
    });
    if (toggle) {
      toggle.click();
      return normalized;
    }
    var scheme = normalized === "dark" ? "slate" : "default";
    var primary = normalized === "dark" ? "black" : "blue";
    var media = normalized === "dark" ? "(prefers-color-scheme: dark)" : "(prefers-color-scheme: light)";
    document.body.setAttribute("data-md-color-scheme", scheme);
    document.body.setAttribute("data-md-color-primary", primary);
    document.body.setAttribute("data-md-color-accent", "indigo");
    if (window.__md_set) {
      window.__md_set("__palette", {
        color: {media: media, scheme: scheme, primary: primary, accent: "indigo"}
      });
    }
    var palette = document.querySelector('input[name="__palette"][data-md-color-scheme="' + scheme + '"]');
    if (palette) {
      palette.checked = true;
      palette.dispatchEvent(new Event("change", {bubbles: true}));
    }
    return normalized;
  }

  function killPage() {
    var old = document.querySelector(".zdd-kill-screen");
    if (old) old.remove();
    var overlay = document.createElement("div");
    overlay.className = "zdd-kill-screen";
    overlay.innerHTML = '<div class="zdd-kill-box">'
      + '<div>zdd14990.exe has stopped.</div>'
      + '<div>exit code: 0</div>'
      + '<div>press any key to reboot</div>'
      + '</div>';
    document.body.appendChild(overlay);
    document.body.classList.add("zdd-kill-active");
    window.setTimeout(function() {
      function reboot() {
        document.body.classList.remove("zdd-kill-active");
        overlay.remove();
        window.removeEventListener("keydown", reboot);
        overlay.removeEventListener("click", reboot);
        if (state.input) state.input.value = "";
        hideResults();
      }
      window.addEventListener("keydown", reboot);
      overlay.addEventListener("click", reboot);
    }, 120);
  }

  function renderLog(commandLine) {
    var rows = updateLogs.map(function(item) {
      return '<div class="zdd-log-row">'
        + '<span>' + escapeHtml(item.date) + '</span>'
        + '<b>' + escapeHtml(item.title) + '</b>'
        + '<small>' + escapeHtml(item.detail) + '</small>'
        + '</div>';
    }).join("");
    renderCommandOutput(commandLine, "Recent changes", '<div class="zdd-log-list">' + rows + '</div>');
  }

  function renderIp(commandLine) {
    state.lastIpCommand = commandLine || "/ip";
    renderCommandOutput(
      state.lastIpCommand,
      "Visitor IP · 隐私提示",
      '<div class="zdd-command-empty">查询公网 IP 需要向第三方接口 <code>https://api.ipify.org</code> 发送网络请求。是否继续？</div>'
      + '<div class="zdd-quiz-actions">'
      + '<button type="button" class="zdd-quiz-button" data-zdd-ip-confirm>确认查询</button>'
      + '<button type="button" class="zdd-quiz-button" data-zdd-ip-cancel>取消</button>'
      + '</div>'
    );
  }

  // ---- Theorem index (/thm) and review cards (/quiz) ----
  var statementData = {index: null, quiz: null};
  var mathJaxLoading = null;
  var QUIZ_KINDS = {
    definition: ["definition"],
    theorem: ["theorem", "proposition", "lemma", "corollary"],
    problem: ["problem"]
  };

  function loadJson(url) {
    return fetch(url).then(function(response) {
      if (!response.ok) throw new Error("HTTP " + response.status);
      return response.json();
    });
  }

  function loadStatements(kind) {
    if (!statementData[kind]) {
      var url = kind === "quiz" ? window.zddQuizUrl : window.zddStatementsUrl;
      statementData[kind] = loadJson(url).catch(function(error) {
        statementData[kind] = null;
        throw error;
      });
    }
    return statementData[kind];
  }

  function ensureMathJax() {
    var math = window.MathJax;
    if (math && math.typesetPromise) return Promise.resolve(math);
    if (mathJaxLoading) return mathJaxLoading;
    mathJaxLoading = new Promise(function(resolve, reject) {
      var waited = 0;
      function fail() {
        mathJaxLoading = null;
        reject(new Error("MathJax unavailable"));
      }
      function waitReady() {
        var current = window.MathJax;
        if (current && current.startup && current.startup.promise) {
          current.startup.promise.then(function() { resolve(current); }, fail);
        } else if (current && current.typesetPromise) {
          resolve(current);
        } else if ((waited += 50) > 15000) {
          fail();
        } else {
          window.setTimeout(waitReady, 50);
        }
      }
      function addScript(src, onload) {
        var script = document.createElement("script");
        script.src = src;
        script.onload = onload;
        script.onerror = fail;
        document.head.appendChild(script);
      }
      function loadEngine() {
        var existing = Array.prototype.some.call(document.scripts, function(script) {
          return script.src === window.zddMathJaxUrl;
        });
        if (existing) waitReady();
        else addScript(window.zddMathJaxUrl, waitReady);
      }
      if (window.MathJax) loadEngine();
      else addScript(window.zddMathJaxConfigUrl, loadEngine);
    });
    return mathJaxLoading;
  }

  function collectUnrenderedMath(root) {
    if (!root) return [];
    var list = Array.isArray(root) ? root : (root.querySelectorAll ? [root] : []);
    var seen = [];
    var targets = [];
    list.forEach(function(container) {
      if (!container) return;
      var isArith = container.matches && container.matches(".arithmatex");
      var candidates = isArith ? [container] : (container.querySelectorAll ? Array.prototype.slice.call(container.querySelectorAll(".arithmatex")) : []);
      candidates.forEach(function(node) {
        if (!node || seen.indexOf(node) >= 0) return;
        if (node.classList && node.classList.contains("zdd-mml")) return;
        if (node.hasAttribute && node.hasAttribute("data-zdd-mml-scaled")) return;
        if (node.querySelector && node.querySelector("mjx-container")) return;
        seen.push(node);
        targets.push(node);
      });
    });
    return targets;
  }

  function typesetMath(root) {
    var targets = collectUnrenderedMath(root);
    if (!targets.length) return Promise.resolve();
    return ensureMathJax().then(function(math) {
      var pending = targets.filter(function(node) {
        if (!node || (node.isConnected === false)) return false;
        if (node.querySelector && node.querySelector("mjx-container")) return false;
        return true;
      });
      if (!pending.length) return;
      var stale = pending.filter(function(node) {
        return !!(node.querySelector && node.querySelector("mjx-container"));
      });
      if (stale.length && math.typesetClear) math.typesetClear(stale);
      return math.typesetPromise(pending);
    }).catch(function() {});
  }
  window.zddTypesetMath = typesetMath;

  function statementMatches(items, query) {
    var terms = normalize(query).split(/\s+/).filter(Boolean);
    return items.map(function(item) {
      var head = normalize([item.title, item.name].join(" "));
      var context = normalize([item.book, item.section, item.article, (item.tags || []).join(" ")].join(" "));
      var body = normalize(item.text);
      var score = 0;
      for (var i = 0; i < terms.length; i += 1) {
        var term = terms[i];
        if (head.indexOf(term) >= 0) score += 6;
        else if (context.indexOf(term) >= 0) score += 2;
        else if (body.indexOf(term) >= 0) score += 1;
        else return null;
      }
      if (item.name) score += 1;
      return {item: item, score: score};
    }).filter(Boolean).sort(function(a, b) {
      return b.score - a.score;
    }).map(function(match) {
      return match.item;
    });
  }

  function statementResult(item) {
    var meta = [item.label, item.book, item.article, item.section].filter(Boolean).join(" · ");
    return '<a class="zdd-search-result zdd-statement-result" href="' + escapeHtml(item.url) + '">'
      + '<span class="zdd-search-title">' + escapeHtml(item.title) + '</span>'
      + '<span class="zdd-search-preview arithmatex">' + escapeHtml(item.text) + '</span>'
      + '<span class="zdd-search-meta">' + escapeHtml(meta) + '</span>'
      + '</a>';
  }

  function runTheoremSearch(commandLine, query) {
    renderCommandOutput(commandLine, "Theorem index", '<div class="zdd-command-empty">Loading theorem index…</div>');
    loadStatements("index").then(function(data) {
      var matches = statementMatches(data.statements || [], query);
      var body = matches.length
        ? '<div class="zdd-command-posts">' + matches.slice(0, 12).map(statementResult).join("") + '</div>'
          + '<a class="zdd-command-more" href="' + escapeHtml(siteUrl("theorems/?q=" + encodeURIComponent(query))) + '">'
          + escapeHtml("Open all " + matches.length + " results in the theorem index") + '</a>'
        : '<div class="zdd-command-empty">No theorem, definition or exercise matches. Try a shorter keyword.</div>';
      renderCommandOutput(commandLine, matches.length + " statements", body);
      typesetMath(state.resultBox);
    }).catch(function() {
      renderCommandOutput(commandLine, "Theorem index", '<div class="zdd-command-empty">Unable to load the theorem index.</div>');
    });
  }

  function parseQuizArgs(arg) {
    var options = {kinds: null, tag: ""};
    String(arg || "").split(/\s+/).filter(Boolean).forEach(function(token) {
      var lowered = normalize(token);
      if (lowered.indexOf("tag:") === 0) options.tag = lowered.slice(4).replace(/^#/, "");
      else if (QUIZ_KINDS[lowered]) options.kinds = QUIZ_KINDS[lowered];
      else if (QUIZ_KINDS[lowered.replace(/s$/, "")]) options.kinds = QUIZ_KINDS[lowered.replace(/s$/, "")];
    });
    return options;
  }

  function quizCard(card) {
    var recall = !card.answer_html;
    var question = recall
      ? '<p class="zdd-quiz-question">' + escapeHtml("回忆这个" + card.label + "的内容：") + '<b>' + escapeHtml(card.name) + '</b></p>'
      : '<div class="zdd-quiz-statement md-typeset">' + card.html + '</div>';
    var answerTitle = recall ? card.label + "内容" : (card.answer_title || "证明");
    var answer = recall ? card.html : card.answer_html;
    return '<article class="zdd-quiz-card" data-kind="' + escapeHtml(card.kind) + '">'
      + '<header class="zdd-quiz-header"><span class="zdd-quiz-kind">' + escapeHtml(card.label) + '</span>'
      + '<span class="zdd-quiz-title">' + escapeHtml(recall ? "" : card.title) + '</span></header>'
      + question
      + '<div class="zdd-quiz-answer md-typeset" hidden>'
      + '<div class="zdd-quiz-answer-title">' + escapeHtml(answerTitle) + '</div>' + answer + '</div>'
      + '<footer class="zdd-quiz-actions">'
      + '<button type="button" class="zdd-quiz-button" data-zdd-quiz-reveal aria-expanded="false" data-answer-label="' + escapeHtml(answerTitle) + '">' + escapeHtml("显示" + answerTitle) + '</button>'
      + '<button type="button" class="zdd-quiz-button" data-zdd-quiz-next>下一题</button>'
      + '<a class="zdd-quiz-source" href="' + escapeHtml(card.url) + '">' + escapeHtml("原文：" + card.article) + '</a>'
      + '</footer></article>';
  }

  function runQuiz(commandLine, arg) {
    var options = parseQuizArgs(arg);
    state.lastQuiz = commandLine;
    renderCommandOutput(commandLine, "Quiz", '<div class="zdd-command-empty">Shuffling cards…</div>');
    loadStatements("quiz").then(function(data) {
      var pool = (data.cards || []).filter(function(card) {
        if (options.kinds && options.kinds.indexOf(card.kind) < 0) return false;
        if (options.tag && (card.tags || []).map(normalize).indexOf(options.tag) < 0) return false;
        return true;
      });
      var card = randomPost(pool);
      if (!card) {
        renderCommandOutput(commandLine, "No card found", '<div class="zdd-command-empty">Try <code>/quiz</code>, <code>/quiz theorem</code> or check the tag name.</div>');
        return;
      }
      renderCommandOutput(commandLine, pool.length + " cards in this deck", quizCard(card));
      typesetMath(state.resultBox);
    }).catch(function() {
      renderCommandOutput(commandLine, "Quiz", '<div class="zdd-command-empty">Unable to load quiz cards.</div>');
    });
  }

  function runCommand(line) {
    var commandLine = String(line || "").trim();
    var parts = commandLine.split(/\s+/);
    var name = normalize(parts[0]);
    var arg = commandLine.slice(parts[0].length).trim();

    if (!state.loaded && ["/next", "/prev", "/random", "/latest", "/tag", "/pdf", "/count"].indexOf(name) >= 0) {
      requestResults(function() { runCommand(line); });
      return;
    }

    if (!commandLine || commandLine === "/") {
      renderCommandPanel(commandLine);
      return;
    }

    if (name === "/help") {
      state.selectedCommandIndex = 0;
      renderCommandPanel("", normalize(arg) === "advanced" ? "advanced" : "help");
      return;
    }

    if (name === "/clear") {
      if (state.input) state.input.value = "";
      hideResults();
      updateHomeSearchState();
      return;
    }

    if (name === "/lab") {
      navigate(siteUrl("lab/"));
      return;
    }

    if (name === "/life") {
      navigate(siteUrl("lab/life/"));
      return;
    }

    if (name === "/diagram") {
      navigate(siteUrl("lab/diagram/"));
      return;
    }

    if (name === "/dungeon") {
      navigate(siteUrl("lab/dungeon/" + (arg ? "?seed=" + encodeURIComponent(arg) : "")));
      return;
    }

    if (name === "/404") {
      navigate(siteUrl("404/"));
      return;
    }

    if (name === "/rewind") {
      rewindArticle(commandLine);
      return;
    }

    if (name === "/next") {
      jumpRelative(commandLine, 1);
      return;
    }

    if (name === "/prev") {
      jumpRelative(commandLine, -1);
      return;
    }

    if (name === "/tag") {
      if (!arg) {
        renderSuggestionPanel("/tag ", "", "/tag <tag>", allTags(), "#", "tag");
        return;
      }
      navigate(siteUrl("tags/?tag=" + encodeURIComponent(arg.replace(/^#/, ""))));
      return;
    }

    if (name === "/latest") {
      var publishedPosts = state.posts.filter(function(post) {
        return (!post.type || post.type === "post") && post.published;
      });
      renderPostOutput(commandLine, "Latest articles", publishedPosts.slice(0, 6), "No articles found.");
      return;
    }

    if (name === "/log") {
      renderLog(commandLine);
      return;
    }

    if (name === "/count") {
      var articles = state.posts.filter(function(post) { return !post.type || post.type === "post"; });
      var labItems = state.posts.filter(function(post) { return post.type === "lab"; });
      var words = state.posts.reduce(function(sum, post) { return sum + (Number(post.words) || 0); }, 0);
      var pdfCount = articles.filter(function(post) { return post.has_pdf; }).length;
      var latest = state.posts.reduce(function(max, post) {
        return post.published && post.date > max ? post.date : max;
      }, "");
      var stats = [
        ["Articles", articles.length.toLocaleString()],
        ["Lab items", labItems.length.toLocaleString()],
        ["Categories", allCategories().length.toLocaleString()],
        ["Tags", allTags().length.toLocaleString()],
        ["Words", words.toLocaleString()],
        ["PDF notes", pdfCount.toLocaleString()],
        ["Last update", latest || "-"]
      ].map(function(row) {
        return '<span class="zdd-command-stat"><b>' + escapeHtml(row[1]) + '</b><small>' + escapeHtml(row[0]) + '</small></span>';
      }).join("");
      renderCommandOutput(commandLine, "Site statistics", '<div class="zdd-command-stats">' + stats + '</div>');
      return;
    }

    if (name === "/pdf") {
      renderPostOutput(commandLine, "PDF articles", state.posts.filter(function(post) {
        return (!post.type || post.type === "post") && post.has_pdf;
      }).slice(0, 10), "No PDF articles found.");
      return;
    }

    if (name === "/tex") {
      navigate(siteUrl("lab/tex/" + (arg ? "?formula=" + encodeURIComponent(arg) : "")));
      return;
    }

    if (name === "/plot") {
      navigate(siteUrl("lab/plot/" + (arg ? "?expression=" + encodeURIComponent(arg) : "")));
      return;
    }

    if (name === "/ip") {
      renderIp(commandLine);
      return;
    }

    if (name === "/theme") {
      var selected = setMaterialTheme(arg);
      renderCommandOutput(commandLine, "Theme switched", '<div class="zdd-command-empty">Current theme: <code>' + escapeHtml(selected) + '</code>.</div>');
      return;
    }

    if (name === "/kill") {
      killPage();
      return;
    }

    if (name === "/thm") {
      if (!arg) navigate(siteUrl("theorems/"));
      else runTheoremSearch(commandLine, arg);
      return;
    }

    if (name === "/quiz") {
      runQuiz(commandLine, arg);
      return;
    }

    if (name === "/random") {
      var pool = state.posts.slice();
      if (arg) {
        var pair = arg.split(":");
        var key = normalize(pair[0]);
        var value = normalize(pair.slice(1).join(":").trim());
        if (key === "tag" && value) {
          pool = state.posts.filter(function(post) {
            return (post.tags || []).some(function(tag) { return normalize(tag) === value; });
          });
        } else if (key === "category" && value) {
          pool = state.posts.filter(function(post) {
            return (post.categories || []).some(function(category) { return normalize(category) === value; });
          });
        }
      }
      var picked = randomPost(pool);
      if (picked) {
        navigate(picked.url);
      } else {
        renderCommandOutput(commandLine, "No content found", '<div class="zdd-command-empty">Try <code>/random</code> or check the tag/category name.</div>');
      }
      return;
    }

    renderCommandOutput(commandLine, "Unknown command", '<div class="zdd-command-empty">Command not found. Try <code>/help</code> or <code>/help advanced</code>.</div>');
  }

  function renderContentResults() {
    if (!state.input || !state.resultBox) return;
    var query = state.input.value.trim();
    if (!query) {
      hideResults();
      return;
    }
    state.commandRows = [];
    state.suggestionRows = [];
    updateGhost("");
    var core = window.ZddSearchCore;
    var matches = core ? core.search(state.searchIndex, query, {
      limit: 12,
      perDocument: 2,
      snippetLength: 240
    }) : [];
    state.resultBox.innerHTML = matches.length
      ? matches.map(passageResult).join("")
      : '<div class="zdd-search-empty">No matching passage found.</div>';
    state.resultBox.hidden = false;
    syncComboboxAria(true);
    state.resultRows = Array.from(state.resultBox.querySelectorAll(".zdd-passage-result"));
    state.resultQuery = query;
    state.resultRows.forEach(function(row, index) {
      row.id = state.resultBox.id + "-result-" + index;
      row.setAttribute("role", "option");
      row.setAttribute("aria-selected", "false");
    });
    announceStatus(matches.length ? "找到 " + matches.length + " 条结果" : "没有匹配的内容");
    renderStoryCard(query);
  }

  // Exact-match archive cards from zdd-story.js; ordinary results stay as they are.
  function renderStoryCard(query) {
    if (!window.ZddStory) return;
    var box = state.resultBox;
    var input = state.input;
    window.ZddStory.lookup(query).then(function(html) {
      if (!html || state.resultBox !== box || state.input !== input || input.value.trim() !== query) return;
      var old = box.querySelector(".xh-card");
      if (old) old.remove();
      var empty = box.querySelector(".zdd-search-empty");
      if (empty) empty.remove();
      box.insertAdjacentHTML("afterbegin", html);
      box.hidden = false;
    });
  }

  function isComposing(event) {
    return (event && (event.isComposing || event.keyCode === 229))
      || (state.input && state.input.dataset.zddComposing === "1");
  }

  function renderResults() { requestResults(); }

  function requestResults(action) {
    if (!state.input || isComposing()) return;
    updateHomeSearchState();
    var input = state.input;
    var box = state.resultBox;
    var raw = input.value;
    var version = ++state.requestVersion;
    clearResultSelection();
    state.commandRows = [];
    state.suggestionRows = [];
    state.retryAction = action || null;
    updateGhost("");
    if (!raw.trim()) {
      hideResults();
      return;
    }
    function current() {
      return version === state.requestVersion && state.input === input
        && state.resultBox === box && input.value === raw && !isComposing();
    }
    var includePassages = raw.trim().charAt(0) !== "/";
    if (!state.loaded || (includePassages && !state.searchIndex)) {
      box.innerHTML = '<div class="zdd-search-empty" role="status">正在加载搜索索引…</div>';
      box.hidden = false;
      syncComboboxAria(true);
      announceStatus("正在加载搜索索引");
    }
    loadPosts(includePassages).then(function() {
      if (!current()) return;
      state.selectedCommandIndex = 0;
      state.selectedSuggestionIndex = 0;
      if (action) action();
      else if (raw.trim().charAt(0) === "/") renderCommandPanel(raw.trim());
      else renderContentResults();
    }).catch(function() {
      if (!current()) return;
      box.innerHTML = '<div class="zdd-search-empty" role="status">搜索索引加载失败，请重试。</div>'
        + '<button type="button" class="zdd-search-retry" data-zdd-search-retry>重试</button>';
      box.hidden = false;
    });
  }

  function selectResult(direction) {
    if (!state.resultRows.length || state.resultQuery !== state.input.value.trim()) return;
    state.selectedResultIndex = state.selectedResultIndex < 0
      ? (direction > 0 ? 0 : state.resultRows.length - 1)
      : moveSelection(state.resultRows, state.selectedResultIndex, direction);
    state.resultRows.forEach(function(row, index) {
      var active = index === state.selectedResultIndex;
      row.classList.toggle("is-active", active);
      row.setAttribute("aria-selected", active ? "true" : "false");
    });
    var row = state.resultRows[state.selectedResultIndex];
    state.input.setAttribute("aria-activedescendant", row.id);
    if (typeof row.scrollIntoView === "function") row.scrollIntoView({block: "nearest"});
    announceStatus("第 " + (state.selectedResultIndex + 1) + " / " + state.resultRows.length + " 项");
  }

  function syncCommandOptionAria() {
    if (!state.resultBox || !state.resultBox.querySelectorAll) return;
    var activeCmd = state.commandRows[state.selectedCommandIndex];
    if (activeCmd && typeof activeCmd.scrollIntoView === "function") {
      activeCmd.scrollIntoView({block: "nearest"});
    }
    var activeSug = state.suggestionRows[state.selectedSuggestionIndex];
    if (activeSug && typeof activeSug.scrollIntoView === "function") {
      activeSug.scrollIntoView({block: "nearest"});
    }
    var cmdNodes = state.resultBox.querySelectorAll(".zdd-command-row[data-command-index]");
    for (var i = 0; i < cmdNodes.length; i += 1) {
      var selected = Number(cmdNodes[i].getAttribute("data-command-index")) === state.selectedCommandIndex;
      cmdNodes[i].setAttribute("aria-selected", selected ? "true" : "false");
    }
    var sugNodes = state.resultBox.querySelectorAll(".zdd-command-suggestion[data-suggestion-index]");
    for (var j = 0; j < sugNodes.length; j += 1) {
      var sugSelected = Number(sugNodes[j].getAttribute("data-suggestion-index")) === state.selectedSuggestionIndex;
      sugNodes[j].setAttribute("aria-selected", sugSelected ? "true" : "false");
    }
  }

  function submitSearch() {
    if (isComposing()) return;
    var query = state.input.value.trim();
    if (query.charAt(0) === "/") runCommand(query);
    else if (query) {
      var row = state.resultQuery === query && state.resultRows[state.selectedResultIndex];
      if (row) navigate(row.href);
      else renderResults();
    }
  }

  function moveSelection(rows, selected, direction) {
    if (!rows.length) return selected;
    selected += direction;
    if (selected < 0) selected = rows.length - 1;
    if (selected >= rows.length) selected = 0;
    return selected;
  }

  function bindSearch(form, input, resultBox, ghost, scope) {
    if (!form || !input || form.dataset.zddBound === "1") return;
    form.dataset.zddBound = "1";
    state.input = input;
    state.resultBox = resultBox;
    state.ghost = ghost;
    state.activeScope = scope || "home";

    form.addEventListener("submit", function(event) {
      event.preventDefault();
      submitSearch();
    });

    input.addEventListener("focus", function() {
      state.input = input;
      state.resultBox = resultBox;
      state.ghost = ghost;
      updateHomeSearchState();
    });

    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-controls", resultBox.id);
    if (resultBox) {
      resultBox.setAttribute("role", "listbox");
      resultBox.setAttribute("aria-label", "搜索结果与命令");
    }
    input.addEventListener("compositionstart", function() {
      input.dataset.zddComposing = "1";
      hideResults();
    });
    input.addEventListener("compositionend", function() {
      input.dataset.zddComposing = "0";
      // Coalesce compositionend and the final input event into one search.
      window.clearTimeout(compositionTimer);
      var version = state.requestVersion;
      compositionTimer = window.setTimeout(function() {
        if (state.input === input && state.requestVersion === version) renderResults();
      }, 0);
    });
    var compositionTimer = 0;
    input.addEventListener("input", function(event) {
      if (isComposing(event)) return;
      window.clearTimeout(compositionTimer);
      renderResults();
    });

    input.addEventListener("keydown", function(event) {
      if (isComposing(event)) return;
      var isCommand = input.value.trim().charAt(0) === "/";
      if (event.key === "Escape") {
        if (scope !== "modal") {
          hideResults();
          updateHomeSearchState();
        }
        return;
      }
      if (!isCommand) {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          selectResult(event.key === "ArrowDown" ? 1 : -1);
        } else if (event.key === "Enter") {
          event.preventDefault();
          submitSearch();
        }
        return;
      }

      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (state.suggestionRows.length) {
          state.selectedSuggestionIndex = moveSelection(state.suggestionRows, state.selectedSuggestionIndex, event.key === "ArrowDown" ? 1 : -1);
        } else {
          state.selectedCommandIndex = moveSelection(state.commandRows, state.selectedCommandIndex, event.key === "ArrowDown" ? 1 : -1);
        }
        syncCommandOptionAria();
        updateGhost(firstCompletion());
      } else if (event.key === "Tab" && !event.shiftKey) {
        // Nothing to complete: leave Tab to move focus.
        if (!state.suggestionRows.length && !state.commandRows[state.selectedCommandIndex]) return;
        event.preventDefault();
        if (state.suggestionRows.length) {
          completeSuggestion();
        } else {
          completeCommand(state.commandRows[state.selectedCommandIndex]);
        }
      } else if (event.key === "Enter") {
        event.preventDefault();
        runCommand(input.value);
      }
    });

    if (resultBox) {
      resultBox.addEventListener("click", function(event) {
        if (event.target.closest("[data-zdd-search-retry]")) {
          input.focus();
          requestResults(state.retryAction);
          return;
        }
        if (event.target.closest("[data-zdd-ip-confirm]")) {
          var ipCmd = state.lastIpCommand || "/ip";
          renderCommandOutput(ipCmd, "Visitor IP", '<div class="zdd-command-empty">Checking...</div>');
          fetch("https://api.ipify.org?format=json")
            .then(function(response) { return response.json(); })
            .then(function(data) {
              renderCommandOutput(ipCmd, "Visitor IP", '<div class="zdd-ip-value">' + escapeHtml(data.ip || "unknown") + '</div>');
            })
            .catch(function() {
              renderCommandOutput(ipCmd, "Visitor IP", '<div class="zdd-command-empty">Unable to read IP from this network.</div>');
            });
          return;
        }
        if (event.target.closest("[data-zdd-ip-cancel]")) {
          hideResults();
          return;
        }
        var reveal = event.target.closest("[data-zdd-quiz-reveal]");
        if (reveal) {
          var card = reveal.closest(".zdd-quiz-card");
          var answer = card && card.querySelector(".zdd-quiz-answer");
          if (answer) {
            answer.hidden = !answer.hidden;
            reveal.setAttribute("aria-expanded", String(!answer.hidden));
            reveal.textContent = (answer.hidden ? "显示" : "隐藏") + reveal.getAttribute("data-answer-label");
            if (!answer.hidden) typesetMath(answer);
          }
          return;
        }
        if (event.target.closest("[data-zdd-quiz-next]")) {
          input.focus();
          if (state.lastQuiz) runCommand(state.lastQuiz);
          return;
        }
        var suggestion = event.target.closest(".zdd-command-suggestion");
        if (suggestion) {
          state.selectedSuggestionIndex = Number(suggestion.getAttribute("data-suggestion-index"));
          completeSuggestion();
          return;
        }
        var button = event.target.closest(".zdd-command-row");
        if (!button) return;
        completeCommand(state.commandRows[Number(button.getAttribute("data-command-index"))]);
      });
    }
  }

  function sectionRoots(target, contentRoot) {
    if (!target || target === contentRoot || !/^H[1-6]$/.test(target.tagName || "")) return [contentRoot];
    var roots = [target];
    var level = Number(target.tagName.slice(1));
    var sibling = target.nextElementSibling;
    while (sibling) {
      if (/^H[1-6]$/.test(sibling.tagName || "") && Number(sibling.tagName.slice(1)) <= level) break;
      roots.push(sibling);
      sibling = sibling.nextElementSibling;
    }
    return roots;
  }

  function markMatches(roots, terms) {
    var core = window.ZddSearchCore;
    var marks = [];
    var nodes = [];
    roots.forEach(function(root) {
      if (!root) return;
      var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      var node;
      while ((node = walker.nextNode())) nodes.push(node);
      if (root.nodeType === Node.TEXT_NODE) nodes.push(root);
    });
    nodes.some(function(node) {
      if (!node.nodeValue || !node.parentElement || node.parentElement.closest("script, style, pre, code, .arithmatex, .MathJax, mark, .headerlink")) return false;
      var parts = core.highlightParts(node.nodeValue, terms);
      if (!parts.some(function(part) { return part.highlighted; })) return false;
      var fragment = document.createDocumentFragment();
      parts.forEach(function(part) {
        if (!part.text) return;
        if (part.highlighted && marks.length < 30) {
          var mark = document.createElement("mark");
          mark.className = "zdd-search-landing-hit";
          mark.textContent = part.text;
          marks.push(mark);
          fragment.appendChild(mark);
        } else {
          fragment.appendChild(document.createTextNode(part.text));
        }
      });
      node.parentNode.replaceChild(fragment, node);
      return marks.length >= 30;
    });
    return marks;
  }

  function highlightLocatedPassage() {
    var core = window.ZddSearchCore;
    if (!core) return;
    var pageUrl = new URL(window.location.href);
    var query = pageUrl.searchParams.get("zdd-highlight");
    if (!query) return;
    var terms = core.queryTerms(query);
    var contentRoot = document.querySelector(".md-content__inner");
    if (!terms.length || !contentRoot) return;

    var hash = pageUrl.hash ? pageUrl.hash.slice(1) : "";
    var anchor = hash;
    try { anchor = decodeURIComponent(hash); } catch (error) {}
    var target = anchor ? document.getElementById(anchor) : contentRoot;
    if (!target) target = contentRoot;
    target.classList.add("zdd-search-target");

    window.setTimeout(function() {
      if (target !== contentRoot) target.scrollIntoView({block: "start", behavior: "auto"});
      var marks = markMatches(sectionRoots(target, contentRoot), terms);
      pageUrl.searchParams.delete("zdd-highlight");
      if (history.replaceState) history.replaceState(null, "", pageUrl.pathname + pageUrl.search + pageUrl.hash);
      window.setTimeout(function() {
        target.classList.remove("zdd-search-target");
        marks.forEach(function(mark) {
          if (!mark.parentNode) return;
          var parent = mark.parentNode;
          parent.replaceChild(document.createTextNode(mark.textContent), mark);
          parent.normalize();
        });
      }, 10000);
    }, 80);
  }

  function setPageInert(inert) {
    if (!document.body || !document.body.children) return;
    if (inert) {
      state.inertSnapshot = [];
      var statusNode = state.liveStatus;
      Array.prototype.forEach.call(document.body.children, function(child) {
        if (!child || child === state.overlay || child === statusNode) return;
        if (child.tagName === "SCRIPT" || child.tagName === "STYLE" || child.tagName === "LINK") return;
        var hadInert = !!child.inert;
        var prevAriaHidden = child.getAttribute ? child.getAttribute("aria-hidden") : null;
        if (!hadInert) {
          state.inertSnapshot.push({ node: child, prevAriaHidden: prevAriaHidden });
          child.inert = true;
          if (child.setAttribute) child.setAttribute("aria-hidden", "true");
        }
      });
    } else if (state.inertSnapshot.length) {
      state.inertSnapshot.forEach(function(entry) {
        if (!entry.node) return;
        entry.node.inert = false;
        if (entry.node.removeAttribute) {
          if (entry.prevAriaHidden === null || entry.prevAriaHidden === undefined) {
            entry.node.removeAttribute("aria-hidden");
          } else {
            entry.node.setAttribute("aria-hidden", entry.prevAriaHidden);
          }
        }
      });
      state.inertSnapshot = [];
    }
  }

  function createModal() {
    if (state.overlay) return;
    ensureLiveStatus();
    var overlay = document.createElement("div");
    overlay.className = "zdd-global-search";
    overlay.hidden = true;
    overlay.innerHTML = '<div class="zdd-global-search-backdrop" data-zdd-close-search></div>'
      + '<div class="zdd-global-search-dialog" role="dialog" aria-modal="true" aria-label="Search">'
      + '<form class="minimal-search" id="zdd-global-search-form">'
      + '<input id="zdd-global-search-input" type="search" placeholder="Search or type /help" autocomplete="off" aria-label="Search articles or commands">'
      + '</form>'
      + '<div class="minimal-search-ghost" id="zdd-global-search-ghost" aria-hidden="true"></div>'
      + '<div class="minimal-search-results" id="zdd-global-search-results"></div>'
      + '</div>';
    document.body.appendChild(overlay);
    state.overlay = overlay;
    bindSearch(
      overlay.querySelector("#zdd-global-search-form"),
      overlay.querySelector("#zdd-global-search-input"),
      overlay.querySelector("#zdd-global-search-results"),
      overlay.querySelector("#zdd-global-search-ghost"),
      "modal"
    );
    overlay.addEventListener("click", function(event) {
      if (event.target.closest("[data-zdd-close-search]")) closeModal();
    });
    document.addEventListener("keydown", function(event) {
      if (overlay.hidden || isComposing(event)) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
      } else if (event.key === "Tab" && !event.defaultPrevented) {
        var focusable = Array.from(overlay.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')).filter(function(node) {
          return node.tabIndex >= 0 && !node.disabled && node.getClientRects().length;
        });
        var first = focusable[0];
        var last = focusable[focusable.length - 1];
        if (first && (!overlay.contains(document.activeElement) || (event.shiftKey ? document.activeElement === first : document.activeElement === last))) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    });
  }

  function openModal() {
    if (!state.overlay || state.overlay.hidden) state.returnFocus = document.activeElement;
    createModal();
    var wasHidden = state.overlay.hidden;
    state.overlay.hidden = false;
    if (wasHidden) setPageInert(true);
    document.body.classList.add("zdd-search-open");
    var input = state.overlay.querySelector("#zdd-global-search-input");
    var resultBox = state.overlay.querySelector("#zdd-global-search-results");
    var ghost = state.overlay.querySelector("#zdd-global-search-ghost");
    state.input = input;
    state.resultBox = resultBox;
    state.ghost = ghost;
    state.activeScope = "modal";
    if (input.value.trim()) {
      requestResults();
    } else {
      hideResults();
    }
    input.focus();
    input.select();
  }

  function closeModal() {
    if (!state.overlay || state.overlay.hidden) return;
    state.overlay.hidden = true;
    setPageInert(false);
    document.body.classList.remove("zdd-search-open");
    hideResults();
    var trigger = state.returnFocus;
    state.returnFocus = null;
    try {
      if (trigger && trigger.isConnected && typeof trigger.focus === "function") trigger.focus({preventScroll: true});
    } catch (error) {}
  }

  function initHomeTitle() {
    var target = document.getElementById("typing-text");
    if (!target) return;
    if (target.dataset.zddTypingBound === "1") return;
    target.dataset.zddTypingBound = "1";
    var textLight = "“去过和没去过的地方 哪里更远”";
    var textDark = "“抓住和抓不住的照片 哪张更美”";
    var timer = 0;
    var currentText = "";
    var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function type(text, animate) {
      // Material re-sets the scheme attribute on load; only a real change updates.
      if (text === currentText) return;
      currentText = text;
      window.clearTimeout(timer);
      if (!animate || reduceMotion) {
        target.textContent = text;
        return;
      }
      target.textContent = "";
      var i = 0;
      function next() {
        target.textContent += text.charAt(i++);
        if (i < text.length) timer = window.setTimeout(next, 70);
      }
      next();
    }
    function refreshTitle(animate) {
      type(document.body.getAttribute("data-md-color-scheme") === "slate" ? textDark : textLight, animate);
    }
    // Render the full quote immediately on load so the hero is never empty.
    refreshTitle(false);
    new MutationObserver(function() { refreshTitle(true); }).observe(document.body, {
      attributes: true,
      attributeFilter: ["data-md-color-scheme"]
    });
  }

  function init() {
    initHomeTitle();
    highlightLocatedPassage();
    bindSearch(
      document.getElementById("home-search-form"),
      document.getElementById("home-search-input"),
      document.getElementById("home-search-results"),
      document.getElementById("home-search-ghost"),
      "home"
    );
    document.querySelectorAll("[data-zdd-open-search]").forEach(function(button) {
      if (button.dataset.zddBound === "1") return;
      button.dataset.zddBound = "1";
      button.addEventListener("click", openModal);
    });
    if (!window.zddCommandSearchKeyBound) {
      window.zddCommandSearchKeyBound = true;
      document.addEventListener("keydown", function(event) {
        if (isComposing(event)) return;
        var isCtrlEnter = (event.ctrlKey || event.metaKey) && event.key === "Enter";
        var isCtrlK = (event.ctrlKey || event.metaKey) && !event.altKey && String(event.key || "").toLowerCase() === "k";
        var isSlash = event.key === "/"
          && !event.ctrlKey && !event.metaKey && !event.altKey
          && !isEditableElement(document.activeElement);
        if (!isCtrlEnter && !isCtrlK && !isSlash) return;
        if (shouldIgnoreShortcut(event)) return;
        event.preventDefault();
        openModal();
      });
    }
    var input = document.getElementById("home-search-input");
    var initialQuery = new URLSearchParams(window.location.search).get("q");
    if (input && initialQuery && initialQuery.trim()) {
      state.input = input;
      state.resultBox = document.getElementById("home-search-results");
      state.ghost = document.getElementById("home-search-ghost");
      input.value = initialQuery;
      if (history.replaceState) {
        history.replaceState(null, "", window.location.pathname + window.location.hash);
      }
      if (initialQuery.trim().charAt(0) === "/") runCommand(initialQuery);
      else renderResults();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, {once: true});
  } else {
    init();
  }
})();
