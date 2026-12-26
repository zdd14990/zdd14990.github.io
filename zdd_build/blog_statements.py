"""Theorem, definition and exercise blocks extracted from rendered article HTML.

Articles write statements as Material admonitions, optionally followed by a
collapsible proof or solution::

    !!! theorem "正交投影定理"
        ...
    ??? proof "证明"
        ...

``extract_statements`` gives each statement a stable-per-build anchor and
returns the structured items used by the theorem index and ``/quiz``.
"""

import re
from html.parser import HTMLParser

KIND_ALIASES = {
    "collary": "corollary",
    "prop": "proposition",
}
KIND_LABELS = {
    "definition": "定义",
    "theorem": "定理",
    "proposition": "命题",
    "lemma": "引理",
    "corollary": "推论",
    "claim": "断言",
    "remark": "注",
    "assumption": "假设",
    "example": "例",
    "property": "性质",
    "problem": "习题",
}
KIND_LABELS_EN = {
    "definition": "Definition",
    "theorem": "Theorem",
    "proposition": "Proposition",
    "lemma": "Lemma",
    "corollary": "Corollary",
    "claim": "Claim",
    "remark": "Remark",
    "assumption": "Assumption",
    "example": "Example",
    "property": "Property",
    "problem": "Problem",
}
ANCHOR_PREFIX = {
    "definition": "def",
    "theorem": "thm",
    "proposition": "prop",
    "lemma": "lem",
    "corollary": "cor",
    "claim": "clm",
    "remark": "rem",
    "assumption": "asm",
    "example": "eg",
    "property": "prp",
    "problem": "ex",
}
STATEMENT_CLASSES = tuple(ANCHOR_PREFIX) + tuple(KIND_ALIASES)
ANSWER_CLASSES = ("proof", "solution")
_TITLE_KINDS = (
    ("proposition", ("命题", "proposition")),
    ("lemma", ("引理", "lemma")),
    ("corollary", ("推论", "corollary", "collary")),
    ("claim", ("断言", "claim")),
    ("remark", ("注", "说明", "remark")),
    ("assumption", ("假设", "assumption")),
    ("example", ("例子", "例题", "例", "example")),
    ("property", ("性质", "property")),
    ("theorem", ("定理", "theorem")),
    ("definition", ("定义", "definition")),
    ("problem", ("习题", "练习", "exercise", "problem")),
)
EXPLICIT_NUM_RE = re.compile(
    r"^\s*(?:定理|命题|引理|推论|断言|注|假设|定义|习题|练习|例子|例题|例|性质"
    r"|(?:theorem|proposition|prop|lemma|corollary|collary|claim|remark|assumption|definition|exercise|problem|example|property)(?![a-z]))"
    r"\s*(\d+(?:[.．]\d+)*)",
    re.IGNORECASE,
)
# Leading kind word plus numbering such as "定理 3.2.1" or "Lemma 4:".
_GENERIC_PREFIX = re.compile(
    r"^\s*(?:定理|命题|引理|推论|断言|注|假设|定义|习题|练习|例子|例题|例|性质"
    r"|(?:theorem|proposition|prop|lemma|corollary|collary|claim|remark|assumption|definition|exercise|problem|example|property)(?![a-z]))?"
    r"\s*[\d.．\-–]*\s*[()（）]*\s*[:：.。]?\s*",
    re.IGNORECASE,
)
_EQ_TAG_RE = re.compile(r"\\tag\*?\{([^{}]+)\}")
_ARITHMATEX_BLOCK_RE = re.compile(
    r'<div(?P<attrs>[^>]*\bclass="[^"]*\barithmatex\b[^"]*"[^>]*)>(?P<body>[\s\S]*?)</div>',
    re.S,
)
ANSWER_HTML_LIMIT = 12000


def _class_list(attrs):
    return (dict(attrs).get("class") or "").split()


class _BlockScanner(HTMLParser):
    """Record character spans of statement admonitions, answers and headings."""

    def __init__(self, content):
        super().__init__(convert_charrefs=True)
        self.content = content
        self.line_starts = [0]
        for match in re.finditer("\n", content):
            self.line_starts.append(match.end())
        self.stack = []
        self.blocks = []
        self.heading = None
        self.feed(content)
        self.close()

    def _offset(self):
        line, column = self.getpos()
        return self.line_starts[line - 1] + column

    def handle_starttag(self, tag, attrs):
        start = self._offset()
        classes = _class_list(attrs)
        kind = None
        if tag == "div" and "admonition" in classes:
            kind = next((name for name in STATEMENT_CLASSES if name in classes), None)
            kind = ("statement", kind) if kind else None
        elif tag == "details":
            answer = next((name for name in ANSWER_CLASSES if name in classes), None)
            stmt = next((name for name in STATEMENT_CLASSES if name in classes), None)
            kind = ("answer", answer) if answer else (("statement", stmt) if stmt else None)
        elif tag in ("h2", "h3", "h4") and not any(entry[1] for entry in self.stack):
            kind = ("heading", dict(attrs).get("id") or "")
            self.heading = {"text": []}
        if tag in ("br", "img", "hr", "input", "meta", "link", "embed", "area", "base", "col", "param", "track", "source", "wbr"):
            return
        self.stack.append((tag, kind, start, len(self.stack)))

    def handle_endtag(self, tag):
        if not self.stack:
            return
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index][0] == tag:
                break
        else:
            return
        open_tag, kind, start, depth = self.stack[index]
        del self.stack[index:]
        if not kind:
            return
        end = self._offset() + len(f"</{tag}>")
        nested = any(entry[1] for entry in self.stack)
        if kind[0] == "heading":
            text = " ".join("".join(self.heading["text"]).split()).rstrip("¶ ")
            self.heading = None
            self.blocks.append({"type": "heading", "id": kind[1], "text": text, "start": start, "end": end})
        elif not nested:
            self.blocks.append({"type": kind[0], "class": kind[1], "start": start, "end": end})

    def handle_data(self, data):
        if self.heading is not None:
            self.heading["text"].append(data)


class _TextCollector(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []
        self.skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style") or "headerlink" in _class_list(attrs):
            self.skip += 1

    def handle_endtag(self, tag):
        if self.skip and tag in ("script", "style", "a"):
            self.skip -= 1

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)


def plain_text(fragment):
    collector = _TextCollector()
    collector.feed(fragment)
    collector.close()
    return " ".join("".join(collector.parts).split())


_TITLE_RE = re.compile(r'<p class="admonition-title">(.*?)</p>', re.S)
_SUMMARY_RE = re.compile(r"<summary>(.*?)</summary>", re.S)


def _inner(fragment, title_re):
    body = fragment[fragment.index(">") + 1:fragment.rindex("<")]
    match = title_re.search(body)
    title = plain_text(match.group(1)) if match else ""
    if match:
        body = body[:match.start()] + body[match.end():]
    return title, body.strip()


def statement_kind(css_class, title):
    css_class = KIND_ALIASES.get(css_class, css_class)
    if css_class in ("definition", "problem"):
        return css_class
    lowered = title.strip().lower()
    for kind, words in _TITLE_KINDS:
        if any(lowered.startswith(word) for word in words):
            return kind if kind not in ("definition", "problem") else "theorem"
    if css_class in KIND_LABELS:
        return css_class
    return "theorem"


def statement_name(title):
    """Return the descriptive part of a title, or "" for "定理 3.2" style labels."""
    rest = trim_unmatched_parens(_GENERIC_PREFIX.sub("", title, count=1))
    return rest if re.search(r"[^\W\d_]", rest) else ""


def trim_unmatched_parens(text):
    """Drop the closing bracket of "例（…）" once its opener went with the prefix,
    but keep brackets that belong to the name, as in "L^p(Ω)"."""
    def balance(value):
        return value.count("(") + value.count("（") - value.count(")") - value.count("）")

    text = text.strip()
    while text and text[-1] in ")）" and balance(text) < 0:
        text = text[:-1].rstrip()
    while text and text[0] in "(（" and balance(text) > 0:
        text = text[1:].lstrip()
    return text


def extract_statements(content, anchor_prefix=""):
    """Add anchors to statement admonitions; return ``(html, items)``."""
    try:
        blocks = sorted(_BlockScanner(content).blocks, key=lambda block: block["start"])
    except (AssertionError, ValueError):
        return content, []
    items = []
    insertions = []
    counters = {}
    used_ids = set(re.findall(r'\sid="([^"]+)"', content))
    section = {"id": "", "text": ""}
    for index, block in enumerate(blocks):
        if block["type"] == "heading":
            section = {"id": block["id"], "text": block["text"]}
            continue
        if block["type"] != "statement":
            continue
        fragment = content[block["start"]:block["end"]]
        title, body = _inner(fragment, _TITLE_RE)
        kind = statement_kind(block["class"], title)
        answer = None
        following = blocks[index + 1] if index + 1 < len(blocks) else None
        if following and following["type"] == "answer" and not content[block["end"]:following["start"]].strip():
            answer_title, answer_body = _inner(content[following["start"]:following["end"]], _SUMMARY_RE)
            if len(answer_body) <= ANSWER_HTML_LIMIT:
                answer = {"title": answer_title, "html": answer_body}
            else:
                answer = {"title": answer_title, "html": ""}
        existing = re.match(r'<div[^>]*\sid="([^"]+)"', fragment)
        if existing:
            anchor = existing.group(1)
        else:
            prefix = anchor_prefix + ANCHOR_PREFIX[kind]
            counters[prefix] = counters.get(prefix, 0) + 1
            anchor = f"{prefix}-{counters[prefix]}"
            while anchor in used_ids:
                counters[prefix] += 1
                anchor = f"{prefix}-{counters[prefix]}"
            used_ids.add(anchor)
            insertions.append((block["start"] + len("<div"), f' id="{anchor}"'))
        items.append({
            "anchor": anchor,
            "kind": kind,
            "title": title or KIND_LABELS[kind],
            "name": statement_name(title),
            "html": body,
            "text": plain_text(body),
            "answer": answer,
            "section": section["text"],
            "section_anchor": section["id"],
        })
    for position, text in sorted(insertions, reverse=True):
        content = content[:position] + text + content[position:]
    return content, items


def anchor_tagged_equations(content, anchor_prefix=""):
    """Inject stable ``id="eq-..."`` anchors onto display math blocks with ``\\tag{...}``.

    Skips blocks that already carry an ``id`` (or live inside an existing anchor wrapper
    or statement admonition) so existing author anchors are preserved without duplicates.
    """
    if r"\tag" not in content:
        return content, {}
    try:
        blocks = sorted(_BlockScanner(content).blocks, key=lambda block: block["start"])
    except (AssertionError, ValueError):
        return content, {}
    statement_spans = [(b["start"], b["end"]) for b in blocks if b["type"] == "statement"]
    used_ids = set(re.findall(r'\sid="([^"]+)"', content))
    anchored = {}
    insertions = []
    for match in _ARITHMATEX_BLOCK_RE.finditer(content):
        pos = match.start()
        if any(start < pos < end for start, end in statement_spans):
            continue
        raw_body = match.group("body")
        plain = plain_text(raw_body)
        tag_match = _EQ_TAG_RE.search(plain)
        if not tag_match:
            continue
        raw_tag = tag_match.group(1).strip()
        slug = re.sub(r"[^A-Za-z0-9_.-]+", "-", raw_tag).strip("-")
        if not slug:
            continue
        # Skip if already wrapped or carrying an explicit id right before this equation.
        prefix_window = content[max(0, pos - 160):pos]
        if re.search(r'<(?:div|span|section|figure)\b[^>]*\sid="[^"]+"[^>]*>\s*$', prefix_window):
            continue
        attrs = match.group("attrs")
        existing = re.search(r'\sid="([^"]+)"', attrs)
        if existing:
            anchored[raw_tag] = existing.group(1)
            continue
        base_id = f"{anchor_prefix}eq-{slug}"
        cand = base_id
        suffix = 2
        while cand in used_ids:
            cand = f"{base_id}-{suffix}"
            suffix += 1
        used_ids.add(cand)
        insertions.append((pos + len("<div"), f' id="{cand}"'))
        anchored[raw_tag] = cand
    for position, text in sorted(insertions, reverse=True):
        content = content[:position] + text + content[position:]
    return content, anchored


def statement_records(items, page_title, page_url, source, tags):
    """Attach article context to extracted items for the public JSON."""
    records = []
    for item in items:
        record = {
            "id": f"{source[:-3]}#{item['anchor']}",
            "kind": item["kind"],
            "label": KIND_LABELS[item["kind"]],
            "title": item["title"],
            "name": item["name"],
            "html": item["html"],
            "text": item["text"][:600],
            "url": page_url + "#" + item["anchor"],
            "article": page_title,
            "section": item["section"],
            "tags": tags,
        }
        if item["answer"] is not None:
            record["answer_title"] = item["answer"]["title"] or "证明"
            record["answer_html"] = item["answer"]["html"]
        records.append(record)
    return records
