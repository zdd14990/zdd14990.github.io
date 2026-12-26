"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const readScript = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");

class MockElement {
  constructor(tagName = "DIV", id = "", registry = null) {
    this.tagName = String(tagName).toUpperCase();
    this._id = id;
    this._registry = registry;
    if (id && registry) registry.set(id, this);
    this.attributes = {};
    this.dataset = {};
    this.style = new Proxy({
      setProperty(name, val, priority = "") { this[name] = priority ? `${val} !${priority}` : String(val); },
      getPropertyValue(name) { return this[name] || ""; },
      getPropertyPriority(name) { return String(this[name] || "").includes("!important") ? "important" : ""; },
      removeProperty(name) { const prev = this[name] || ""; delete this[name]; return prev; }
    }, {
      set(target, prop, value) {
        if (prop === "cssText" && typeof value === "string") {
          value.split(";").forEach(part => {
            const idx = part.indexOf(":");
            if (idx > 0) {
              const k = part.slice(0, idx).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
              const v = part.slice(idx + 1).trim();
              if (k) target[k] = v;
            }
          });
          target.cssText = value;
          return true;
        }
        target[prop] = value;
        return true;
      }
    });
    this.listeners = {};
    this.children = [];
    this.parentElement = null;
    this.parentNode = null;
    this.hidden = false;
    this.open = false;
    this.inert = false;
    this.isConnected = true;
    this.clientWidth = 400;
    this.scrollWidth = 400;
    this.scrollHeight = 2000;
    this.clientHeight = 800;
    this.scrollTop = 0;
    this.offsetTop = 0;
    this.offsetHeight = 100;
    this.offsetParent = {};
    this.naturalWidth = 800;
    this.complete = true;
    this.textContent = "";
    this._classes = new Set();
    const self = this;
    this.classList = {
      add(...names) { names.filter(Boolean).forEach(n => self._classes.add(n)); self.className = [...self._classes].join(" "); },
      remove(...names) { names.forEach(n => self._classes.delete(n)); self.className = [...self._classes].join(" "); },
      contains(name) { return self._classes.has(name); },
      toggle(name, force) {
        if (force === undefined) force = !self._classes.has(name);
        if (force) self._classes.add(name); else self._classes.delete(name);
        self.className = [...self._classes].join(" ");
        return force;
      }
    };
  }
  get id() { return this._id || ""; }
  set id(value) {
    this._id = String(value || "");
    if (this._id && this._registry) this._registry.set(this._id, this);
  }
  get href() { return this.getAttribute("href") || ""; }
  set href(value) {
    const raw = String(value || "");
    this.attributes.href = raw;
    try {
      const parsed = new URL(raw, "https://example.test/");
      this.origin = parsed.origin;
      this.pathname = parsed.pathname;
      this.hash = parsed.hash;
      this.search = parsed.search;
    } catch (e) {}
  }
  get className() { return [...this._classes].join(" "); }
  set className(value) {
    this._classes = new Set(String(value || "").split(/\s+/).filter(Boolean));
  }
  get childNodes() { return this.children; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() {
    if (!this.parentNode && !this.parentElement) return null;
    const p = this.parentElement || this.parentNode;
    const idx = p.children.indexOf(this);
    return idx >= 0 && idx + 1 < p.children.length ? p.children[idx + 1] : null;
  }
  appendChild(child) {
    if (child && child.isFragment) {
      child.children.slice().forEach(c => this.appendChild(c));
      return child;
    }
    if (child) {
      child.parentElement = this;
      child.parentNode = this;
      this.children.push(child);
    }
    return child;
  }
  insertBefore(child, ref) {
    if (child && child.isFragment) {
      child.children.slice().forEach(c => this.insertBefore(c, ref));
      return child;
    }
    child.parentElement = this;
    child.parentNode = this;
    const idx = ref ? this.children.indexOf(ref) : -1;
    if (idx >= 0) this.children.splice(idx, 0, child);
    else this.children.push(child);
    return child;
  }
  insertAdjacentElement(position, el) {
    const parent = this.parentElement || this.parentNode;
    if (!parent) return el;
    const idx = parent.children.indexOf(this);
    if (position === "beforebegin") parent.insertBefore(el, this);
    else if (position === "afterend") parent.insertBefore(el, this.nextSibling);
    else if (position === "afterbegin") this.insertBefore(el, this.firstChild);
    else this.appendChild(el);
    return el;
  }
  replaceChildren(...nodes) {
    this.children = [];
    nodes.forEach(n => this.appendChild(n));
  }
  cloneNode(deep) {
    const copy = new MockElement(this.tagName, this.id);
    copy.className = this.className;
    copy.attributes = { ...this.attributes };
    copy.textContent = this.textContent;
    if (deep) this.children.forEach(c => copy.appendChild(c.cloneNode(true)));
    return copy;
  }
  remove() {
    const p = this.parentElement || this.parentNode;
    if (!p) return;
    const idx = p.children.indexOf(this);
    if (idx >= 0) p.children.splice(idx, 1);
    this.parentElement = null;
    this.parentNode = null;
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] || []).filter(f => f !== fn);
  }
  emit(type, values = {}) {
    const event = Object.assign({
      target: this,
      button: 0,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
      stopPropagation() { this.stopped = true; }
    }, values);
    (this.listeners[type] || []).forEach(fn => fn(event));
    return event;
  }
  setAttribute(name, value) {
    this.attributes[name] = String(value);
    if (name === "class") this.className = String(value);
    if (name === "id") this.id = String(value);
    if (name === "open") this.open = true;
    if (name === "href") this.href = String(value);
  }
  getAttribute(name) {
    if (name === "class") return this.className || null;
    if (name === "id") return this.id || null;
    return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null;
  }
  hasAttribute(name) {
    if (name === "class") return Boolean(this.className);
    if (name === "id") return Boolean(this.id);
    return Object.prototype.hasOwnProperty.call(this.attributes, name);
  }
  removeAttribute(name) {
    delete this.attributes[name];
    if (name === "open") this.open = false;
  }
  matches(selector) {
    return selector.split(",").some(raw => {
      let s = raw.trim();
      if (!s) return false;
      s = s.replace(/^:scope\s*>\s*/, "");
      if (s === "dialog[open]") return this.tagName === "DIALOG" && this.open;
      if (s.includes(" ")) {
        const parts = s.split(/\s+/).filter(p => p !== ">");
        const leaf = parts[parts.length - 1];
        if (!this.matches(leaf)) return false;
        let cur = this.parentElement || this.parentNode;
        for (let i = parts.length - 2; i >= 0; i -= 1) {
          while (cur && !cur.matches(parts[i])) cur = cur.parentElement || cur.parentNode;
          if (!cur) return false;
          cur = cur.parentElement || cur.parentNode;
        }
        return true;
      }
      // Strip :not([attr]) and [attr="val"] / [attr^="val"] / [attr] into checks
      let ok = true;
      s = s.replace(/:not\(\[([a-zA-Z0-9_-]+)\]\)/g, (_, attr) => {
        if (this.hasAttribute(attr)) ok = false;
        return "";
      });
      s = s.replace(/\[([a-zA-Z0-9_-]+)\^="([^"]*)"\]/g, (_, attr, prefix) => {
        if (!String(this.getAttribute(attr) || "").startsWith(prefix)) ok = false;
        return "";
      });
      s = s.replace(/\[([a-zA-Z0-9_-]+)="([^"]*)"\]/g, (_, attr, expected) => {
        if (this.getAttribute(attr) !== expected) ok = false;
        return "";
      });
      s = s.replace(/\[([a-zA-Z0-9_-]+)\]/g, (_, attr) => {
        if (!this.hasAttribute(attr)) ok = false;
        return "";
      });
      if (!ok || !s) return ok;
      if (s.startsWith(".")) return s.slice(1).split(".").every(cls => this._classes.has(cls));
      const tagClassMatch = s.match(/^([a-zA-Z0-9_-]+)\.([a-zA-Z0-9_.-]+)$/);
      if (tagClassMatch) {
        return this.tagName === tagClassMatch[1].toUpperCase()
          && tagClassMatch[2].split(".").every(cls => this._classes.has(cls));
      }
      return this.tagName === s.toUpperCase();
    });
  }
  closest(selector) {
    for (let cur = this; cur; cur = cur.parentElement || cur.parentNode) {
      if (cur.matches && cur.matches(selector)) return cur;
    }
    return null;
  }
  querySelectorAll(selector) {
    const out = [];
    if (selector.includes(" ") || selector.includes(">")) {
      const parts = selector.trim().split(/[\s>]+/).filter(Boolean);
      const leaf = parts[parts.length - 1];
      const ancestors = parts.slice(0, -1);
      const walk = node => {
        for (const child of node.children) {
          if (child.matches && child.matches(leaf)) {
            let cur = child.parentElement || child.parentNode;
            let ok = true;
            for (let i = ancestors.length - 1; i >= 0; i -= 1) {
              while (cur && !(cur.matches && cur.matches(ancestors[i]))) {
                cur = cur.parentElement || cur.parentNode;
              }
              if (!cur) { ok = false; break; }
              cur = cur.parentElement || cur.parentNode;
            }
            if (ok) out.push(child);
          }
          walk(child);
        }
      };
      walk(this);
      return out;
    }
    const walk = node => {
      for (const child of node.children) {
        if (child.matches && child.matches(selector)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
  getBoundingClientRect() {
    return this._rect || { left: 100, top: 200, right: 300, bottom: 230, width: 200, height: 30 };
  }
  scrollIntoView() { this.scrolled = true; }
  focus() { this.focused = true; }
  select() {}
  showModal() { this.open = true; }
  close() { this.open = false; this.emit("close"); }
}

function createMockEnv() {
  const docEl = new MockElement("HTML");
  docEl.scrollHeight = 2000;
  docEl.clientHeight = 800;
  docEl.lang = "zh";
  const body = new MockElement("BODY");
  const head = new MockElement("HEAD");
  const byId = new Map();
  const docListeners = {};
  const winListeners = {};
  const rafQueue = [];
  const resizeObservers = [];
  let copiedText = null;
  let prefetchLinks = [];
  let now = 1000;

  const document = {
    readyState: "complete",
    documentElement: docEl,
    body,
    head,
    children: [docEl, head, body],
    activeElement: null,
    scripts: [],
    fonts: { ready: Promise.resolve() },
    createElement(tag) { return new MockElement(tag, "", byId); },
    createDocumentFragment() {
      return {
        isFragment: true,
        children: [],
        appendChild(c) { this.children.push(c); return c; },
        cloneNode() { return this; }
      };
    },
    getElementById(id) { return byId.get(id) || null; },
    querySelector(selector) {
      for (const root of this.children) {
        if (root.matches && root.matches(selector)) return root;
        const found = root.querySelector(selector);
        if (found) return found;
      }
      return null;
    },
    querySelectorAll(selector) {
      const out = [];
      for (const root of this.children) {
        if (root.matches && root.matches(selector)) out.push(root);
        out.push(...root.querySelectorAll(selector));
      }
      return out;
    },
    addEventListener(type, fn) { (docListeners[type] ||= []).push(fn); },
    removeEventListener(type, fn) { docListeners[type] = (docListeners[type] || []).filter(f => f !== fn); },
    emit(type, event = {}) {
      const ev = Object.assign({
        target: document,
        button: 0,
        defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; },
        stopPropagation() { this.stopped = true; }
      }, event);
      (docListeners[type] || []).slice().forEach(fn => fn(ev));
      return ev;
    }
  };

  class MockResizeObserver {
    constructor(cb) { this.cb = cb; this.targets = []; resizeObservers.push(this); }
    observe(target) { this.targets.push(target); }
    disconnect() { this.targets = []; }
    trigger() { this.cb([{ target: this.targets[0] }], this); }
  }

  class MockDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }

  let currentLocation = new URL("https://example.test/blog/analysis/demo/");
  const windowObj = {
    document,
    get location() { return currentLocation; },
    set location(v) { currentLocation = v; },
    history: { pushState() {}, replaceState() {} },
    innerWidth: 1024,
    innerHeight: 768,
    isSecureContext: true,
    MathJax: null,
    navigator: { clipboard: { writeText: async text => { copiedText = text; } } },
    localStorage: { _s: {}, getItem(k) { return this._s[k] ?? null; }, setItem(k, v) { this._s[k] = String(v); }, removeItem(k) { delete this._s[k]; } },
    getComputedStyle() { return { paddingLeft: "0", paddingRight: "0" }; },
    matchMedia() { return { matches: false, addEventListener() {} }; },
    ResizeObserver: MockResizeObserver,
    requestAnimationFrame(fn) { rafQueue.push(fn); return rafQueue.length; },
    setTimeout,
    clearTimeout,
    scrollBy() {},
    scrollTo() {},
    dispatchEvent() {},
    addEventListener(type, fn) { (winListeners[type] ||= []).push(fn); },
    removeEventListener(type, fn) { winListeners[type] = (winListeners[type] || []).filter(f => f !== fn); },
    emit(type, event = {}) { (winListeners[type] || []).slice().forEach(fn => fn(event)); }
  };
  windowObj.window = windowObj;

  function flushRaf() {
    while (rafQueue.length) {
      const fn = rafQueue.shift();
      fn();
    }
  }

  let winCtxRef = null;
  function run(relPath) {
    const winCtx = vm.createContext(windowObj);
    winCtxRef = winCtx;
    winCtx.document = document;
    Object.defineProperty(winCtx, "location", {
      configurable: true,
      get() { return currentLocation; },
      set(v) { currentLocation = v; }
    });
    winCtx.history = windowObj.history;
    winCtx.navigator = windowObj.navigator;
    winCtx.localStorage = windowObj.localStorage;
    winCtx.ResizeObserver = MockResizeObserver;
    winCtx.URL = URL;
    winCtx.URLSearchParams = URLSearchParams;
    winCtx.Date = MockDate;
    winCtx.Date = MockDate;
    winCtx.Event = Event;
    winCtx.setTimeout = setTimeout;
    winCtx.clearTimeout = clearTimeout;
    winCtx.requestAnimationFrame = windowObj.requestAnimationFrame;
    winCtx.fetch = async () => ({ ok: true, json: async () => ({ documents: [], statements: [] }) });
    winCtx.window = winCtx;
    windowObj.window = winCtx;
    vm.runInContext(readScript(relPath), winCtx, { filename: relPath });
    return winCtx;
  }

  return {
    window: windowObj,
    document,
    body,
    head,
    docEl,
    byId,
    resizeObservers,
    flushRaf,
    advanceTime(ms) { now += ms; },
    setLocation(url) {
      currentLocation = new URL(url);
    },
    getCopied: () => copiedText,
    prefetchLinks,
    run
  };
}

test("P0-7 site-shell preserves server layout classes and updates reading progress via transform + rAF + ResizeObserver", () => {
  const env = createMockEnv();
  env.body.classList.add("article-layout", "zdd-minimal-layout");

  let scrollHeightReads = 0;
  Object.defineProperty(env.docEl, "scrollHeight", {
    configurable: true,
    get() { scrollHeightReads += 1; return 2000; }
  });

  env.run("docs/javascripts/site-shell.js");
  assert.equal(env.body.classList.contains("article-layout"), true);
  assert.equal(env.body.classList.contains("zdd-page-layout"), false);
  assert.equal(scrollHeightReads, 1);

  const bar = env.byId.get("reading-progress");
  assert.ok(bar);
  assert.match(bar.style.cssText, /transform:scaleX\(0\)/);

  // Scrolling must NOT read scrollHeight again; it updates transform in rAF
  env.docEl.scrollTop = 600;
  env.window.emit("scroll");
  assert.equal(scrollHeightReads, 1);
  env.flushRaf();
  assert.equal(bar.style.transform, "scaleX(0.5000)");
  assert.equal(scrollHeightReads, 1);

  // ResizeObserver updates cached scrollHeight when content height changes
  Object.defineProperty(env.docEl, "scrollHeight", {
    configurable: true,
    get() { return 1800; }
  });
  assert.equal(env.resizeObservers.length, 1);
  env.resizeObservers[0].trigger();
  env.flushRaf();
  assert.equal(bar.style.transform, "scaleX(0.6000)");
});

test("P0-7 site-shell gentle fallback sets zdd-page-layout for non-section pages when SSR class is missing", () => {
  const env = createMockEnv();
  env.setLocation("https://example.test/friends/");
  env.run("docs/javascripts/site-shell.js");
  assert.equal(env.body.classList.contains("zdd-page-layout"), true);
  assert.equal(env.body.classList.contains("zdd-minimal-layout"), true);
});

test("P1-1 math-copy clamps scale at 0.75, flags is-math-overflow, guards swipe drags & double-tap, and adds keyboard copy button", async () => {
  const env = createMockEnv();
  env.run("docs/javascripts/math-copy.js");

  const wrap = env.document.createElement("div");
  wrap.className = "zdd-mml";
  wrap.setAttribute("data-tex", "a + b + c");
  wrap.clientWidth = 300;
  const mathEl = env.document.createElement("math");
  mathEl.className = "tml-display";
  mathEl.scrollWidth = 600; // ratio would be 299/600 < 0.75 -> must clamp to 75% and add is-math-overflow
  wrap.appendChild(mathEl);
  env.body.appendChild(wrap);

  await new Promise(r => setImmediate(r));
  env.flushRaf();
  assert.equal(mathEl.style.fontSize, "75.00%");
  assert.equal(wrap.classList.contains("is-math-overflow"), true);

  // Keyboard-accessible copy button was created inside stage
  const btn = wrap.querySelector(".zdd-math-copy-btn");
  assert.ok(btn);
  assert.equal(btn.tagName, "BUTTON");
  assert.equal(btn.getAttribute("aria-label"), "复制公式 LaTeX");
  btn.emit("click");
  await Promise.resolve();
  assert.equal(env.getCopied(), "a + b + c");

  // Horizontal swipe (>10px) must NOT trigger copy on click
  const beforeSwipe = env.getCopied();
  wrap.setAttribute("data-tex", "swiped");
  env.document.emit("pointerdown", { clientX: 100, clientY: 100, pointerId: 1 });
  env.document.emit("pointermove", { clientX: 130, clientY: 100, pointerId: 1 });
  env.document.emit("pointerup", { clientX: 130, clientY: 100, pointerId: 1 });
  env.document.emit("click", { target: mathEl, clientX: 130, clientY: 100 });
  await Promise.resolve();
  assert.equal(env.getCopied(), beforeSwipe);

  // Rapid double-tap on same formula must NOT trigger second copy (zoom conflict guard)
  env.advanceTime(500);
  wrap.setAttribute("data-tex", "first-tap");
  env.document.emit("click", { target: mathEl, clientX: 50, clientY: 50 });
  await Promise.resolve();
  assert.equal(env.getCopied(), "first-tap");

  env.advanceTime(120);
  wrap.setAttribute("data-tex", "second-tap-ignored");
  env.document.emit("click", { target: mathEl, clientX: 50, clientY: 50 });
  await Promise.resolve();
  assert.equal(env.getCopied(), "first-tap");
});

test("P1-1 mathjax clamps display math scale at 0.75 and switches to is-math-overflow", () => {
  const env = createMockEnv();
  const ctx = env.run("docs/javascripts/mathjax.js");
  assert.equal(ctx.zddMathMinScale, 0.75);

  const parent = env.document.createElement("div");
  parent.className = "md-typeset";
  parent.clientWidth = 320;
  const mjx = env.document.createElement("mjx-container");
  mjx.setAttribute("display", "true");
  mjx.scrollWidth = 800;
  mjx._rect = { width: 800, height: 60, top: 0, left: 0, right: 800, bottom: 60 };
  parent.appendChild(mjx);
  env.body.appendChild(parent);

  env.window.zddFitDisplayMath(parent);
  assert.equal(mjx.style.getPropertyValue("--zdd-math-fit"), "0.7500");
  assert.equal(mjx.classList.contains("is-math-overflow"), true);
  assert.equal(mjx.style.transform, undefined);
});

test("P1-6 reading-aids prefetch waits 150ms on hover or triggers immediately on pointerdown", () => {
  const env = createMockEnv();
  const header = env.document.createElement("header");
  header.className = "md-header";
  env.body.appendChild(header);
  env.document.querySelector = sel => sel === ".md-header" ? header : null;

  const timers = [];
  const origCreate = env.document.createElement.bind(env.document);
  env.document.createElement = tag => {
    const el = origCreate(tag);
    if (tag === "link") env.prefetchLinks.push(el);
    return el;
  };

  const ctx = vm.createContext({
    window: env.window,
    document: env.document,
    location: env.window.location,
    matchMedia: env.window.matchMedia,
    requestAnimationFrame: env.window.requestAnimationFrame,
    setTimeout: (fn, ms) => { const id = timers.length + 1; timers.push({ fn, ms, cleared: false }); return id; },
    clearTimeout: id => { if (timers[id - 1]) timers[id - 1].cleared = true; }
  });
  vm.runInContext(readScript("docs/javascripts/reading-aids.js"), ctx);

  const anchor = env.document.createElement("a");
  anchor.href = "https://example.test/blog/analysis/next/";
  anchor.closest = () => anchor;

  env.document.emit("pointerover", { target: anchor });
  assert.equal(env.prefetchLinks.length, 0);
  const prefetchTimer = timers.find(t => t.ms === 150);
  assert.ok(prefetchTimer);
  prefetchTimer.fn();
  assert.equal(env.prefetchLinks.length, 1);
  assert.equal(env.prefetchLinks[0].rel, "prefetch");
  assert.equal(env.prefetchLinks[0].href, "https://example.test/blog/analysis/next/");

  // pointerdown triggers immediately without waiting 150ms
  const anchor2 = env.document.createElement("a");
  anchor2.href = "https://example.test/blog/analysis/other/";
  anchor2.closest = () => anchor2;
  env.document.emit("pointerdown", { target: anchor2 });
  assert.equal(env.prefetchLinks.length, 2);
});

test("P1-3 bilingual-switch updates documentElement.lang and refreshes desktop TOC active state", () => {
  const env = createMockEnv();
  const switchBar = env.document.createElement("div");
  switchBar.setAttribute("data-zdd-bilingual", JSON.stringify({
    zh: { title_html: "中文标题" },
    en: { title_html: "English Title" }
  }));
  const btnZh = env.document.createElement("button");
  btnZh.setAttribute("data-set-lang", "zh");
  const btnEn = env.document.createElement("button");
  btnEn.setAttribute("data-set-lang", "en");
  switchBar.appendChild(btnZh);
  switchBar.appendChild(btnEn);
  env.body.appendChild(switchBar);

  const inner = env.document.createElement("div");
  inner.className = "md-content__inner";
  const hZh = env.document.createElement("h2");
  hZh.id = "zh-sec";
  hZh.setAttribute("data-zdd-lang", "zh");
  hZh._rect = { top: 50, bottom: 90, left: 0, right: 100, width: 100, height: 40 };
  const hEn = env.document.createElement("h2");
  hEn.id = "en-sec";
  hEn.setAttribute("data-zdd-lang", "en");
  hEn._rect = { top: 60, bottom: 100, left: 0, right: 100, width: 100, height: 40 };
  inner.appendChild(hZh);
  inner.appendChild(hEn);
  env.body.appendChild(inner);
  env.byId.set("zh-sec", hZh);
  env.byId.set("en-sec", hEn);

  const nav = env.document.createElement("nav");
  nav.className = "md-nav--secondary";
  const liZh = env.document.createElement("li");
  liZh.className = "md-nav__item";
  const aZh = env.document.createElement("a");
  aZh.className = "md-nav__link";
  aZh.setAttribute("href", "#zh-sec");
  liZh.appendChild(aZh);
  const liEn = env.document.createElement("li");
  liEn.className = "md-nav__item";
  const aEn = env.document.createElement("a");
  aEn.className = "md-nav__link";
  aEn.setAttribute("href", "#en-sec");
  liEn.appendChild(aEn);
  nav.appendChild(liZh);
  nav.appendChild(liEn);
  env.body.appendChild(nav);

  env.document.querySelector = sel => {
    if (sel === "[data-zdd-bilingual]") return switchBar;
    if (sel === ".md-content__inner") return inner;
    if (sel === ".md-nav--secondary") return nav;
    return null;
  };

  env.run("docs/javascripts/bilingual-switch.js");
  assert.equal(env.docEl.lang, "zh-CN");
  assert.equal(aZh.getAttribute("aria-current"), "location");

  btnEn.emit("click");
  assert.equal(env.docEl.lang, "en");
  assert.equal(aZh.getAttribute("aria-current"), null);
  assert.equal(aEn.getAttribute("aria-current"), "location");
});

test("P2-4 knowledge-preview cleans LaTeX, avoids fixed header, points aria-describedby to pure-text desc, and previews theorem anchors", async () => {
  const env = createMockEnv();
  env.body.classList.add("article-layout");
  const header = env.document.createElement("header");
  header.className = "md-header";
  header._rect = { top: 0, bottom: 64, left: 0, right: 1024, width: 1024, height: 64 };
  env.body.appendChild(header);

  const inner = env.document.createElement("div");
  inner.className = "md-content__inner";
  env.body.appendChild(inner);

  env.window.ZddContentData = {
    loadCatalog: async () => ({
      documents: [{
        type: "post",
        title: "测度论笔记",
        url: "/blog/analysis/measure/",
        preview: String.raw`设 $\frac{a+b}{\sqrt{n}}$ 为 $\mathbb{R}$ 上的 **测度** 与 $x<y$。`,
        date: "2026-10-01",
        tags: ["analysis"]
      }]
    })
  };
  env.window.zddStatementsUrl = "/assets/zdd-statements.json";
  const winCtx = env.run("docs/javascripts/knowledge-preview.js");
  winCtx.fetch = async () => ({
    ok: true,
    json: async () => ({
      statements: [{
        label: "定理",
        name: "单调收敛定理",
        title: "定理 1.2",
        book: "实分析",
        article: "积分",
        section: "1.1",
        text: String.raw`若 $0 \le f_n \uparrow f$，则 $\int f_n \to \int f$。`,
        url: "/blog/analysis/measure/#thm-1"
      }]
    })
  });

  const cleaned = env.window.zddKnowledgePreview.cleanPreviewText(String.raw`设 $\frac{a+b}{\sqrt{n}}$ 为 $\mathbb{R}$ 上的 **测度** 与 $x<y$。`);
  assert.ok(!cleaned.includes("\\frac"));
  assert.ok(!cleaned.includes("**"));
  assert.ok(cleaned.includes("〔公式〕"));
  assert.ok(cleaned.includes("x<y"));

  const anchor = env.document.createElement("a");
  anchor.href = "https://example.test/blog/analysis/measure/#thm-1";
  anchor._rect = { top: 100, bottom: 120, left: 80, right: 240, width: 160, height: 20 };
  inner.appendChild(anchor);

  assert.equal(env.window.zddKnowledgePreview.isStatementHash("#thm-1"), true);
  assert.equal(env.window.zddKnowledgePreview.isStatementHash("def-2"), true);
  assert.equal(env.window.zddKnowledgePreview.isStatementHash("en-thm-3"), true);
  assert.equal(env.window.zddKnowledgePreview.isStatementHash("ordinary-heading"), false);

  // Trigger focusin preview for theorem anchor
  env.document.emit("focusin", { target: anchor });
  await new Promise(r => setTimeout(r, 180));

  const popup = env.byId.get("zdd-knowledge-preview");
  assert.ok(popup && !popup.hidden);
  assert.equal(anchor.getAttribute("aria-describedby"), "zdd-knowledge-preview-desc");
  const descNode = env.byId.get("zdd-knowledge-preview-desc");
  assert.ok(descNode);
  assert.equal(descNode.querySelectorAll("a, button").length, 0);
  assert.ok(parseFloat(popup.style.top) >= 72, `popup top ${popup.style.top} must clear 64px header`);
  assert.match(descNode.textContent, /〔公式〕/);
  assert.ok(!descNode.textContent.includes("\\uparrow"));
});

test("P2-4 reading.js inserts table expand button inside .md-typeset__scrollwrap with complete ARIA attributes", () => {
  const env = createMockEnv();
  env.body.classList.add("article-layout");

  const article = env.document.createElement("div");
  article.className = "md-content__inner";
  article.clientWidth = 500;
  const wrap = env.document.createElement("div");
  wrap.className = "md-typeset__scrollwrap";
  wrap.clientWidth = 500;
  const table = env.document.createElement("table");
  table.scrollWidth = 900;
  const caption = env.document.createElement("caption");
  caption.textContent = "表 1：误差对照";
  table.caption = caption;
  table.appendChild(caption);
  wrap.appendChild(table);
  article.appendChild(wrap);
  env.body.appendChild(article);

  const media = env.document.createElement("dialog", "zdd-media-dialog");
  media.className = "zdd-reader-dialog";
  const titleEl = env.document.createElement("strong");
  const viewport = env.document.createElement("div");
  viewport.className = "zdd-media-viewport";
  const dl = env.document.createElement("a");
  dl.setAttribute("data-media-download", "");
  const closeBtn = env.document.createElement("button");
  closeBtn.setAttribute("data-reader-close", "");
  media.appendChild(titleEl);
  media.appendChild(viewport);
  media.appendChild(dl);
  media.appendChild(closeBtn);
  env.body.appendChild(media);
  env.byId.set("zdd-media-dialog", media);

  const tpl = env.document.createElement("template", "zdd-icon-expand");
  tpl.content = env.document.createDocumentFragment();
  const svg = env.document.createElement("svg");
  tpl.content.appendChild(svg);
  env.byId.set("zdd-icon-expand", tpl);

  env.document.querySelector = sel => {
    if (sel === ".md-content__inner") return article;
    if (sel === ".md-header") return null;
    return null;
  };

  env.run("docs/javascripts/reading.js");

  const btn = wrap.querySelector(".zdd-media-expand");
  assert.ok(btn, "expand button must be inserted inside .md-typeset__scrollwrap");
  assert.equal(btn.parentElement, wrap);
  assert.equal(btn.hidden, false);
  assert.equal(btn.getAttribute("aria-label"), "展开表格");
  assert.equal(btn.getAttribute("aria-haspopup"), "dialog");
  assert.equal(btn.getAttribute("aria-controls"), "zdd-media-dialog");

  btn.emit("click");
  assert.equal(media.open, true);
  assert.equal(titleEl.textContent, "表 1：误差对照");
  assert.equal(dl.hidden, true);
});

test("P1-6 zdd-statements avoids duplicate MathJax typesetting across pages", () => {
  const statements = require("../docs/javascripts/zdd-statements.js");
  const env = createMockEnv();

  const makeItem = (alreadyRendered, isMml = false) => {
    const li = env.document.createElement("li");
    const span = env.document.createElement("span");
    span.className = isMml ? "arithmatex zdd-mml" : "arithmatex";
    span.hasMjx = alreadyRendered;
    span.querySelector = sel => sel === "mjx-container" && alreadyRendered ? new MockElement("mjx-container") : null;
    li.appendChild(span);
    return li;
  };

  const freshItem = makeItem(false);
  const renderedItem = makeItem(true);
  const mmlItem = makeItem(false, true);

  const pending = statements.pendingMathNodes([freshItem, renderedItem, mmlItem]);
  assert.equal(pending.length, 1);
  assert.equal(pending[0], freshItem.children[0]);

  // Second call without clearing must return 0 (already queued)
  assert.equal(statements.pendingMathNodes([freshItem]).length, 0);
  assert.ok(statements.KIND_ORDER.some(([k]) => k === "property"));
  assert.ok(statements.KIND_ORDER.some(([k]) => k === "example"));
});
