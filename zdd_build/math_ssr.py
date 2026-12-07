"""Build-time TeX-to-MathML rendering via a persistent Node.js Temml worker."""

import atexit
import html as html_lib
import json
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORKER_SCRIPT = ROOT / "scripts" / "temml_worker.cjs"

_ARITHMATEX_RE = re.compile(
    r'<(?P<tag>span|div)(?P<attrs>[^>]*\bclass="(?P<cls>[^"]*\barithmatex\b[^"]*)"[^>]*)>(?P<body>[\s\S]*?)</(?P=tag)>'
)
_BILINGUAL_SWITCH_RE = re.compile(
    r'(<div class="zdd-lang-switch"[^>]*\bdata-zdd-bilingual=")(?P<payload>[^"]*)(")'
)

_worker_proc = None
_formula_cache = {}


def _get_worker():
    global _worker_proc
    if _worker_proc is not None and _worker_proc.poll() is None:
        return _worker_proc
    node_bin = shutil.which("node")
    if not node_bin or not (ROOT / "node_modules" / "temml").is_dir():
        return None
    _worker_proc = subprocess.Popen(
        [node_bin, str(WORKER_SCRIPT)],
        cwd=str(ROOT),
        stdin=subprocess.PIPE,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        encoding="utf-8",
        bufsize=1,
    )
    return _worker_proc


def close_math_worker():
    global _worker_proc
    proc = _worker_proc
    _worker_proc = None
    if proc is None:
        return
    try:
        if proc.stdin:
            proc.stdin.close()
        proc.wait(timeout=3)
    except Exception:
        proc.kill()


atexit.register(close_math_worker)


def _extract_tex(raw_html):
    text = html_lib.unescape(raw_html).strip()
    if text.startswith(r"\(") and text.endswith(r"\)"):
        return text[2:-2].strip()
    if text.startswith(r"\[") and text.endswith(r"\]"):
        return text[2:-2].strip()
    if text.startswith("$$") and text.endswith("$$") and len(text) >= 4:
        return text[2:-2].strip()
    if text.startswith("$") and text.endswith("$") and len(text) >= 2:
        return text[1:-1].strip()
    return text


def _batch_compile(keys):
    missing = [key for key in keys if key not in _formula_cache]
    if not missing:
        return True
    proc = _get_worker()
    if proc is None:
        return False
    payload = {"items": [{"display": display, "tex": tex} for display, tex in missing]}
    proc.stdin.write(json.dumps(payload, ensure_ascii=False) + "\n")
    proc.stdin.flush()
    line = proc.stdout.readline()
    if not line:
        err = proc.stderr.read() if proc.stderr else ""
        raise RuntimeError(f"Temml worker exited unexpectedly: {err}")
    response = json.loads(line)
    results = response.get("results")
    if results is None or len(results) != len(missing):
        raise RuntimeError(f"Invalid Temml worker response: {response}")
    for key, item in zip(missing, results):
        _formula_cache[key] = item["mml"] if item.get("ok") else None
    return True


def render_fragment_math(fragment):
    """Replace `.arithmatex` spans/divs in an HTML fragment with static MathML."""
    if not fragment or "arithmatex" not in fragment:
        return fragment
    matches = list(_ARITHMATEX_RE.finditer(fragment))
    if not matches:
        return fragment
    parsed = []
    unique_keys = []
    seen = set()
    for match in matches:
        if "zdd-mml" in match.group("cls").split():
            parsed.append(None)
            continue
        display = match.group("tag") == "div"
        tex = _extract_tex(match.group("body"))
        key = (display, tex)
        parsed.append((match, display, tex, key))
        if key not in seen:
            seen.add(key)
            unique_keys.append(key)
    if not unique_keys or not _batch_compile(unique_keys):
        return fragment

    out = []
    pos = 0
    for item in parsed:
        if item is None:
            continue
        match, display, tex, key = item
        mml = _formula_cache.get(key)
        if not mml:
            continue
        out.append(fragment[pos:match.start()])
        tag = match.group("tag")
        old_cls = match.group("cls")
        new_cls = old_cls + " zdd-mml"
        attrs = match.group("attrs").replace(f'class="{old_cls}"', f'class="{new_cls}"', 1)
        copy_tex = f"$$\n{tex}\n$$" if display else f"${tex}$"
        escaped_tex = html_lib.escape(copy_tex, quote=True)
        out.append(f'<{tag}{attrs} data-tex="{escaped_tex}">{mml}</{tag}>')
        pos = match.end()
    if pos == 0:
        return fragment
    out.append(fragment[pos:])
    return "".join(out)


def render_page_math_ssr(html, page_meta, source):
    """Pre-render static math on article/page HTML and opener metadata."""
    if source in ("lab/tex.md", "lab/diagram.md"):
        return html
    html = render_fragment_math(html)

    opener = page_meta.get("book_opener")
    if isinstance(opener, dict):
        for field in ("title_html", "lead_html"):
            if opener.get(field):
                opener[field] = render_fragment_math(opener[field])

    if "zdd-lang-switch" in html:
        def _replace_switch(match):
            raw_json = html_lib.unescape(match.group("payload"))
            try:
                data = json.loads(raw_json)
            except ValueError:
                return match.group(0)
            changed = False
            for lang_key in ("zh", "en"):
                info = data.get(lang_key)
                if isinstance(info, dict):
                    for field in ("title_html", "lead_html"):
                        if info.get(field) and "arithmatex" in info[field]:
                            info[field] = render_fragment_math(info[field])
                            changed = True
            if not changed:
                return match.group(0)
            encoded = html_lib.escape(json.dumps(data, ensure_ascii=False), quote=True)
            return f"{match.group(1)}{encoded}{match.group(3)}"

        html = _BILINGUAL_SWITCH_RE.sub(_replace_switch, html, count=1)

    return html
