"use strict";

const readline = require("node:readline");
const temml = require("temml");

const BASE_MACROS = {
  "\\bm": "\\boldsymbol{#1}",
};

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on("line", (line) => {
  if (!line.trim()) return;
  let req;
  try {
    req = JSON.parse(line);
  } catch (err) {
    process.stdout.write(JSON.stringify({ error: String(err) }) + "\n");
    return;
  }
  const results = [];
  for (const item of req.items || []) {
    try {
      const mml = temml.renderToString(item.tex, {
        displayMode: Boolean(item.display),
        throwOnError: true,
        trust: true,
        macros: { ...BASE_MACROS },
      });
      results.push({ ok: true, mml });
    } catch (err) {
      results.push({ ok: false, error: err && err.message ? err.message : String(err) });
    }
  }
  process.stdout.write(JSON.stringify({ results }) + "\n");
});
