"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const scriptPath = path.resolve(__dirname, "../docs/javascripts/zdd-command-search.js");
const core = require("../docs/javascripts/zdd-search-core.js");
const dataPath = path.resolve(__dirname, "../docs/javascripts/zdd-content-data.js");

// Small event/DOM fixture: exercise the production handlers without a browser dependency.
// Layout, native focus traversal and a real IME still require browser verification.
class Element {
  constructor(id = "", tagName = "DIV") {
    this.id = id;
    this.tagName = tagName;
    this.value = "";
    this.dataset = {};
    this.listeners = {};
    this.attributes = {};
    this.hidden = false;
    this.inert = false;
    this.isConnected = true;
    this.children = [];
    this.rows = [];
    this.classes = new Set();
    this.classList = {
      toggle: (name, on) => on ? this.classes.add(name) : this.classes.delete(name),
      add: (...names) => names.forEach(name => this.classes.add(name)),
      remove: (...names) => names.forEach(name => this.classes.delete(name)),
      contains: name => this.classes.has(name)
    };
  }
  get className() { return [...this.classes].join(" "); }
  set className(value) { this.classes = new Set(String(value || "").split(/\s+/).filter(Boolean)); }
  appendChild(child) {
    if (child && child.isFragment) {
      child.children.forEach(node => this.appendChild(node));
      return child;
    }
    if (child) {
      child.parentElement = this;
      this.children.push(child);
    }
    return child;
  }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  emit(type, values = {}) {
    const event = Object.assign({target: this, preventDefault() { this.defaultPrevented = true; }}, values);
    (this.listeners[type] || []).forEach(fn => fn(event));
    return event;
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  getAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attributes, name) ? this.attributes[name] : null; }
  hasAttribute(name) { return Object.prototype.hasOwnProperty.call(this.attributes, name); }
  removeAttribute(name) { delete this.attributes[name]; }
  matches(selector) {
    if (selector === ".arithmatex") return this.classes.has("arithmatex");
    if (selector === ".zdd-mml") return this.classes.has("zdd-mml");
    if (selector === "dialog[open]") return this.tagName === "DIALOG" && this.open === true;
    return false;
  }
  closest() { return null; }
  get innerHTML() { return this.html || ""; }
  set innerHTML(value) {
    this.html = value;
    this.children = [];
    for (const match of value.matchAll(/<([a-z]+)[^>]*\bid="([^"]+)"[^>]*>/gi)) {
      const child = new Element(match[2], match[1].toUpperCase());
      this.appendChild(child);
    }
    this.rows = [...value.matchAll(/<a class="zdd-search-result zdd-passage-result" href="([^"]+)"/g)].map(match => {
      const row = new Element();
      row.href = match[1].replaceAll("&amp;", "&");
      return row;
    });
  }
  querySelector(selector) {
    if (selector === "mjx-container") return this.hasMjx ? new Element() : null;
    if (selector.startsWith("#")) {
      const id = selector.slice(1);
      const search = root => {
        for (const child of root.children) {
          if (child.id === id) return child;
          const found = search(child);
          if (found) return found;
        }
        return null;
      };
      return search(this);
    }
    return null;
  }
  querySelectorAll(selector) {
    if (selector === ".zdd-passage-result") return this.rows;
    if (selector === ".arithmatex") return this.mathNodes || [];
    return [];
  }
  scrollIntoView() { this.scrolled = true; }
  select() {}
  focus() { this.emit("focus"); }
}

const index = {
  scope: "public", version: 2, contentHash: "fixture", documents: [{id: "one", title: "Alpha", url: "/alpha/", tags: ["probability"]},
    {id: "two", title: "Beta", url: "/beta/"}],
  passages: [{documentId: "one", text: "alpha common 中心极限定理 unbroadcast_f", url: "/alpha/#section", location: {anchor: "section"}},
    {documentId: "two", text: "beta common", url: "/beta/#section", location: {anchor: "section"}}]
};
const ok = data => ({ok: true, json: async () => data});
const tick = () => new Promise(resolve => setImmediate(resolve));
function fixture(fetcher = async () => ok(index)) {
  const nodes = Object.fromEntries(["home-search-form", "home-search-input", "home-search-results", "home-search-ghost"].map(id => [id, new Element(id)]));
  const registerNode = el => { if (el && el.id) nodes[el.id] = el; return el; };
  Object.values(nodes).forEach(registerNode);
  const document = new Element("#document", "#document");
  document.readyState = "loading";
  document.body = new Element("body", "BODY");
  document.head = new Element("head", "HEAD");
  document.documentElement = new Element("html", "HTML");
  document.activeElement = null;
  document.createElement = tagName => {
    const el = new Element("", String(tagName || "DIV").toUpperCase());
    el.select = () => {};
    Object.defineProperty(el, "id", {
      get() { return this._id || ""; },
      set(val) { this._id = val; if (val) nodes[val] = this; }
    });
    return el;
  };
  const origSetHtml = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML").set;
  Object.defineProperty(Element.prototype, "innerHTML", {
    configurable: true,
    get() { return this.html || ""; },
    set(value) {
      origSetHtml.call(this, value);
      const walk = node => {
        for (const child of node.children) {
          if (child.id) nodes[child.id] = child;
          walk(child);
        }
      };
      walk(this);
    }
  });
  document.getElementById = id => nodes[id] || null;
  document.querySelectorAll = () => [];
  document.querySelector = () => null;
  const window = {document, location: {href: "https://example.test/", pathname: "/", search: "", hash: ""},
    setTimeout, clearTimeout, ZddSearchCore: {...core}, addEventListener() {}};
  let requests = 0;
  const queries = [];
  window.ZddSearchCore.search = (...args) => { queries.push(args[1]); return core.search(...args); };
  const context = vm.createContext({
    window, document, URL, URLSearchParams, history: {}, setTimeout, clearTimeout,
    fetch: (...args) => {
      if (String(args[0]).includes("zdd-content-catalog.json")) return Promise.resolve(ok({scope: "public", version: 1, contentHash: index.contentHash, documents: index.documents}));
      requests++; return fetcher(...args);
    }
  });
  vm.runInContext(fs.readFileSync(dataPath, "utf8"), context);
  vm.runInContext(fs.readFileSync(scriptPath, "utf8"), context);
  document.emit("DOMContentLoaded");
  const input = nodes["home-search-input"], box = nodes["home-search-results"];
  return {input, box, window, queries, document, form: nodes["home-search-form"], requests: () => requests,
    type(text) { input.value = text; input.emit("input"); },
    retry() { box.emit("click", {target: {closest: selector => selector === "[data-zdd-search-retry]" ? {} : null}}); }};
}

test("HTTP, malformed JSON and invalid index failures can recover, unlike valid empty results", async () => {
  for (const failure of [async () => ({ok: false}), async () => ({ok: true, json: async () => { throw Error("bad JSON"); }}), async () => ok({})]) {
    let fail = true;
    const f = fixture(() => fail ? failure() : Promise.resolve(ok(index)));
    f.type("alpha");
    assert.match(f.box.innerHTML, /正在加载/);
    await tick();
    assert.match(f.box.innerHTML, /加载失败/);
    fail = false;
    f.retry();
    await tick();
    assert.equal(f.requests(), 2);
    assert.equal(f.box.rows.length, 1);
    f.type("no-such-term");
    await tick();
    assert.match(f.box.innerHTML, /No matching passage/);
    assert.doesNotMatch(f.box.innerHTML, /加载失败/);
    assert.equal(f.requests(), 2);
  }
});

test("pending index is shared; only the latest query renders, and Escape cancels rendering", async () => {
  let resolve;
  const f = fixture(() => new Promise(r => { resolve = r; }));
  f.type("alpha"); f.type("beta"); f.type("alpha");
  await tick();
  resolve(ok(index)); await tick();
  assert.equal(f.requests(), 1);
  assert.deepEqual(f.queries, ["alpha"]);
  f.type("beta"); f.input.emit("keydown", {key: "Escape"}); await tick();
  assert.equal(f.box.hidden, true);
  assert.deepEqual(f.queries, ["alpha"]);
});

test("clearing a pending query does not show its results or failure", async () => {
  let resolve;
  const f = fixture(() => new Promise(r => { resolve = r; }));
  f.type("alpha"); f.type(""); await tick(); resolve({ok: false}); await tick();
  assert.equal(f.box.hidden, true);
  assert.equal(f.box.innerHTML, "");
});

test("ordinary arrows select links, Enter opens the selection, Tab is not intercepted", async () => {
  const f = fixture(); f.type("common"); await tick();
  assert.equal(f.box.rows.length, 2);
  f.input.emit("keydown", {key: "ArrowDown"});
  assert.equal(f.box.rows[0].classes.has("is-active"), true);
  assert.equal(f.box.rows[0].scrolled, true);
  f.input.emit("keydown", {key: "ArrowDown"});
  assert.equal(f.box.rows[1].classes.has("is-active"), true);
  f.input.emit("keydown", {key: "ArrowUp"});
  assert.equal(f.box.rows[0].classes.has("is-active"), true);
  assert.equal(f.input.emit("keydown", {key: "Tab"}).defaultPrevented, undefined);
  f.input.emit("keydown", {key: "Enter"});
  assert.equal(f.window.location.href, f.box.rows[0].href);
  assert.match(f.window.location.href, /zdd-highlight=common#section/);
});

test("composition suppresses queries and Enter, then searches final Chinese text once", async () => {
  const f = fixture();
  f.input.emit("compositionstart");
  f.type("zhong");
  const enter = f.input.emit("keydown", {key: "Enter", isComposing: true});
  assert.equal(enter.defaultPrevented, undefined);
  f.form.emit("submit");
  assert.equal(f.requests(), 0);
  f.input.value = "中心极限定理";
  f.input.emit("compositionend");
  f.input.emit("input");
  await new Promise(r => setTimeout(r, 10));
  assert.deepEqual(f.queries, ["中心极限定理"]);
  assert.equal(f.box.rows.length, 1);
  assert.equal(f.input.emit("keydown", {key: "Enter", keyCode: 229}).defaultPrevented, undefined);
});

test("new composition invalidates an already pending search", async () => {
  let resolve;
  const f = fixture(() => new Promise(r => { resolve = r; }));
  f.type("alpha"); f.input.emit("compositionstart"); f.type("zhong");
  await tick();
  resolve(ok(index)); await tick();
  assert.deepEqual(f.queries, []);
  assert.equal(f.box.hidden, true);
});

test("command completion still accepts Tab after loading", async () => {
  const f = fixture(); f.type("/nex"); await tick();
  assert.match(f.box.innerHTML, /\/next/);
  const event = f.input.emit("keydown", {key: "Tab"});
  assert.equal(event.defaultPrevented, true);
  assert.equal(f.input.value.trim(), "/next");
});

test("Escape cancels the deferred compositionend search", async () => {
  const f = fixture();
  f.input.emit("compositionstart");
  f.input.value = "中心极限定理";
  f.input.emit("compositionend");
  f.input.emit("keydown", {key: "Escape"});
  await new Promise(r => setTimeout(r, 10));
  assert.equal(f.requests(), 0);
  assert.equal(f.box.hidden, true);
});

test("command completion uses the catalog without downloading the passage index", async () => {
  const f = fixture(); f.type("/nex"); await tick();
  assert.equal(f.requests(), 0);
  assert.match(f.box.innerHTML, /\/next/);
  f.type("common"); await tick();
  assert.equal(f.requests(), 1);
  assert.equal(f.box.rows.length, 2);
});

test("/thm searches statement names first and /quiz filters the card deck", async () => {
  const statements = {statements: [
    {id: "a#thm-1", kind: "theorem", label: "定理", title: "Hahn–Banach 定理", name: "Hahn–Banach 定理", text: "延拓", url: "/fa/#thm-1", article: "FA", section: "", tags: []},
    {id: "b#def-1", kind: "definition", label: "定义", title: "定义 1", name: "", text: "由 Hahn–Banach 得到", url: "/fa/#def-1", article: "FA", section: "", tags: []}]};
  const quiz = {cards: [
    {id: "c#def-1", kind: "definition", label: "定义", title: "紧算子", name: "紧算子", html: "<p>body</p>", url: "/c/#def-1", article: "C", tags: ["operator-theory"]},
    {id: "d#thm-1", kind: "lemma", label: "引理", title: "Zorn", name: "Zorn", html: "<p>stmt</p>", answer_title: "证明", answer_html: "<p>proof</p>", url: "/d/#thm-1", article: "D", tags: []}]};
  const f = fixture(async url => ok(String(url).includes("quiz") ? quiz : statements));
  f.window.zddStatementsUrl = "/assets/zdd-statements.json";
  f.window.zddQuizUrl = "/assets/zdd-quiz.json";
  f.type("/thm hahn"); for (let i = 0; i < 5; i++) await tick(); f.input.emit("keydown", {key: "Enter"});
  for (let i = 0; i < 5; i++) await tick();
  const titles = [...f.box.innerHTML.matchAll(/zdd-search-title">([^<]+)</g)].map(m => m[1]);
  assert.deepEqual(titles, ["Hahn–Banach 定理", "定义 1"]);
  assert.match(f.box.innerHTML, /theorems\/\?q=hahn/);

  f.type("/quiz theorem"); for (let i = 0; i < 5; i++) await tick(); f.input.emit("keydown", {key: "Enter"});
  for (let i = 0; i < 5; i++) await tick();
  assert.match(f.box.innerHTML, /1 cards in this deck/);
  assert.match(f.box.innerHTML, /data-kind="lemma"/);
  assert.match(f.box.innerHTML, /<div class="zdd-quiz-answer md-typeset" hidden>/);

  f.type("/quiz tag:operator-theory"); for (let i = 0; i < 5; i++) await tick(); f.input.emit("keydown", {key: "Enter"});
  for (let i = 0; i < 5; i++) await tick();
  assert.match(f.box.innerHTML, /回忆这个定义的内容：<b>紧算子<\/b>/);
  assert.match(f.box.innerHTML, /紧算子/);
});

test("/thm matches item.book and displays book in result metadata", async () => {
  const statements = {statements: [
    {id: "book#thm-1", kind: "theorem", label: "定理", title: "定理 1.1", name: "谱定理", book: "泛函分析讲义", text: "紧自伴算子可对角化", url: "/fa/#thm-1", article: "第一章", section: "1.1", tags: []},
    {id: "other#thm-2", kind: "theorem", label: "定理", title: "定理 2.1", name: "中心极限定理", book: "概率论", text: "独立同分布收敛", url: "/prob/#thm-2", article: "第二章", section: "2.1", tags: []}
  ]};
  const f = fixture(async () => ok(statements));
  f.window.zddStatementsUrl = "/assets/zdd-statements.json";
  f.type("/thm 泛函分析");
  for (let i = 0; i < 5; i++) await tick();
  f.input.emit("keydown", {key: "Enter"});
  for (let i = 0; i < 5; i++) await tick();
  const titles = [...f.box.innerHTML.matchAll(/zdd-search-title">([^<]+)</g)].map(m => m[1]);
  assert.deepEqual(titles, ["定理 1.1"]);
  assert.match(f.box.innerHTML, /泛函分析讲义/);
});

test("/ip requires explicit privacy confirmation before requesting external API", async () => {
  let ipCalls = 0;
  const f = fixture(async () => {
    ipCalls += 1;
    return ok({ip: "203.0.113.42"});
  });
  f.type("/ip");
  f.input.emit("keydown", {key: "Enter"});
  assert.equal(ipCalls, 0);
  assert.match(f.box.innerHTML, /api\.ipify\.org/);
  assert.match(f.box.innerHTML, /data-zdd-ip-confirm/);

  f.box.emit("click", {target: {closest: selector => selector === "[data-zdd-ip-confirm]" ? {} : null}});
  for (let i = 0; i < 5; i++) await tick();
  assert.equal(ipCalls, 1);
  assert.match(f.box.innerHTML, /203\.0\.113\.42/);
});

test("typesetMath skips already rendered mjx-container and never calls typesetClear on them", async () => {
  const f = fixture();
  const typesetCalls = [];
  const clearCalls = [];
  f.window.MathJax = {
    typesetPromise: async nodes => { typesetCalls.push(nodes); },
    typesetClear: nodes => { clearCalls.push(nodes); }
  };
  const rendered = new Element("m1", "SPAN");
  rendered.className = "arithmatex";
  rendered.hasMjx = true;
  const fresh = new Element("m2", "SPAN");
  fresh.className = "arithmatex";
  fresh.hasMjx = false;
  const container = new Element("box", "DIV");
  container.mathNodes = [rendered, fresh];
  container.querySelector = sel => sel === ".arithmatex" ? rendered : null;
  container.querySelectorAll = sel => sel === ".arithmatex" ? [rendered, fresh] : [];

  await f.window.zddTypesetMath(container);
  assert.equal(clearCalls.length, 0);
  assert.equal(typesetCalls.length, 1);
  assert.equal(typesetCalls[0].length, 1);
  assert.equal(typesetCalls[0][0], fresh);
});

test("global search supports Ctrl+K, / outside inputs, clean empty state, ARIA and inert toggle", async () => {
  const f = fixture();
  assert.equal(f.input.getAttribute("role"), "combobox");
  assert.equal(f.input.getAttribute("aria-autocomplete"), "list");
  assert.equal(f.input.getAttribute("aria-expanded"), "false");

  // Ctrl+K opens modal with clean empty state and sets body children inert
  const main = f.document.createElement("main");
  f.document.body.appendChild(main);
  const ev = f.document.emit("keydown", {key: "k", ctrlKey: true});
  assert.equal(ev.defaultPrevented, true);
  assert.equal(f.document.body.classList.contains("zdd-search-open"), true);
  assert.equal(main.inert, true);
  const modalBox = f.document.getElementById("zdd-global-search-results");
  assert.ok(modalBox);
  assert.equal(modalBox.hidden, true);
  assert.equal(modalBox.innerHTML, "");

  // Close modal via backdrop restores inert
  const overlay = f.document.body.children.find(c => c.className === "zdd-global-search");
  overlay.emit("click", {target: {closest: sel => sel === "[data-zdd-close-search]" ? {} : null}});
  assert.equal(f.document.body.classList.contains("zdd-search-open"), false);
  assert.equal(main.inert, false);

  // "/" opens modal when not in editable element
  const slashEv = f.document.emit("keydown", {key: "/"});
  assert.equal(slashEv.defaultPrevented, true);
  assert.equal(f.document.body.classList.contains("zdd-search-open"), true);
});

test("shortcut guard respects os-layout, open dialog and defaultPrevented", () => {
  const f = fixture();
  f.document.body.classList.add("os-layout");
  const blocked = f.document.emit("keydown", {key: "k", ctrlKey: true});
  assert.equal(blocked.defaultPrevented, undefined);
  f.document.body.classList.remove("os-layout");

  const prevented = f.document.emit("keydown", {key: "k", ctrlKey: true, defaultPrevented: true});
  assert.equal(f.document.body.classList.contains("zdd-search-open"), false);
  assert.equal(prevented.defaultPrevented, true);
  assert.equal(f.window.zddShortcutGuard.shouldIgnore({defaultPrevented: false, isComposing: false}), false);
});
