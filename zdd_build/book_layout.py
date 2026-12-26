"""Editorial article layout applied to rendered article HTML.

``apply_book_layout`` runs after statement extraction and

* lifts the leading ``<h1>`` (and an opening paragraph) out of the body so the
  template can set them as the chapter opener,
* turns explicit section numbers ("2. 标题") into a small "§ 02" label,
* numbers theorem-like blocks per section ("定理 2.2"),
* gives stand-alone images a numbered caption built from their alt text.
"""

import html as html_lib
import json
import re
import struct
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote

from .blog_statements import (
    EXPLICIT_NUM_RE,
    KIND_LABELS,
    KIND_LABELS_EN,
    _GENERIC_PREFIX,
    plain_text,
    statement_name,
    trim_unmatched_parens,
)

KINDS = {**KIND_LABELS, "prop": KIND_LABELS["proposition"], "collary": KIND_LABELS["corollary"]}
KINDS_EN = {**KIND_LABELS_EN, "prop": KIND_LABELS_EN["proposition"], "collary": KIND_LABELS_EN["corollary"]}
WORDS = ("定理", "命题", "引理", "推论", "断言", "注", "假设", "定义", "例子", "例", "习题", "练习", "性质")
WORDS_EN = (
    ("proposition", "Proposition"), ("lemma", "Lemma"), ("corollary", "Corollary"),
    ("assumption", "Assumption"), ("theorem", "Theorem"), ("definition", "Definition"),
    ("example", "Example"), ("exercise", "Problem"), ("problem", "Problem"),
    ("property", "Property"), ("remark", "Remark"), ("claim", "Claim"),
)
_CN = {"零": 0, "〇": 0, "一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}
_VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}

_H1 = re.compile(r'^\s*<h1(?: id="(?P<id>[^"]*)")?>(?P<title>.*?)</h1>\s*', re.S)
_LEAD_PARAGRAPH = re.compile(r'^(\s*(?:<h2[^>]*>.*?</h2>\s*)?)<p>((?:(?!</p>).)*)</p>\s*', re.S)
_FIRST_PARAGRAPH = re.compile(r'^(?P<ws>\s*)<p>(?P<body>(?:(?!</p>).)*)</p>', re.S)
_INLINE_HEAD = re.compile(r'^\s*<(?:strong|b|em|code|a|img|span|br)\b', re.I)
_CHAPTER = re.compile(r"^第([零〇一二三四五六七八九十\d]+)章[：:\s]\s*(.+)$")
_EXPLICIT_NUM = EXPLICIT_NUM_RE
_FIG_ALT = re.compile(r"^\s*(?:图|Figure|Fig\.)\s*(\d+(?:\.\d+)*)\s*[：:.\-–—]\s*(.+)$", re.S | re.I)
_TOKENS = re.compile(
    r'(?P<h2><h2(?P<h2attrs>[^>]*)>(?P<num>\d+)[.．、]\s*)'
    r'|(?P<plainh2><h2[^>]*>)'
    r'|(?P<h3><h3[^>]*>(?P<subnum>\d+)[.．](?P<subrest>\d+)(?![.．]\d)\s*)'
    r'|(?P<plainh3><h3[^>]*>)'
    r'|(?P<div><div(?: id="[^"]*")? class="admonition (?P<dclass>[\w\s-]+)">\s*<p class="admonition-title">)(?P<dtitle>.*?)</p>'
    r'|(?P<det><details class="(?P<sclass>[\w\s-]+)"(?: open(?:="open")?)?>\s*<summary>)(?P<stitle>.*?)</summary>'
    r'|<p>(?P<img><img [^>]*?alt="(?P<alt>[^"]+)"[^>]*>)</p>',
    re.S,
)
_ID = re.compile(r'\sid="([^"]+)"')
_EM_RE = re.compile(r"^(?:(?:&emsp;|\u2003)\s*)+")
_ALGO_BOX_RE = re.compile(
    r"<hr\s*/?>\s*<p>(<strong>Algorithm[\s\S]*?)</p>\s*<hr\s*/?>\s*<p>([\s\S]*?<strong>end procedure</strong>)</p>\s*<hr\s*/?>",
    re.S,
)
_TABLE_CAP_RE = re.compile(
    r"<p>\s*<strong>\s*((?:表|Table)\s*\d+(?:\.\d+)*)\s*</strong>\s*([\s\S]*?)\s*</p>\s*<table>",
    re.S,
)


def chinese_number(text):
    if text.isdigit():
        return int(text)
    if text == "十":
        return 10
    if "十" in text:
        tens, _, ones = text.partition("十")
        return (_CN.get(tens, 1) if tens else 1) * 10 + (_CN.get(ones, 0) if ones else 0)
    return _CN.get(text)


def split_chapter_title(title):
    """Return ``(number, title)``; number is ``None`` for ordinary titles."""
    match = _CHAPTER.match(title.strip())
    if match and chinese_number(match.group(1)) is not None:
        return chinese_number(match.group(1)), match.group(2).strip()
    return None, title.strip()


def _lift_opener(content, page_title):
    title_html = html_lib.escape(page_title or "")
    anchor = ""
    match = _H1.match(content)
    if match:
        title_html = match.group("title").strip()
        anchor = match.group("id") or ""
        content = content[match.end():]
    number = None
    if "<" not in title_html:
        number, rest = split_chapter_title(html_lib.unescape(title_html))
        if number is not None:
            title_html = html_lib.escape(rest)
    lead = ""
    paragraph = _LEAD_PARAGRAPH.match(content)
    text = plain_text(paragraph.group(2)) if paragraph else ""
    if len(text) > 30 and not text.endswith(("：", ":")) and "<img" not in paragraph.group(2):
        lead = paragraph.group(2).strip()
        content = paragraph.group(1) + content[paragraph.end():]
    return content, {"title_html": title_html, "anchor": anchor, "number": number, "lead_html": lead}


def _statement_title(kind, title_html, lang="zh"):
    """Return the label word and the descriptive name (HTML, may be empty)."""
    plain = plain_text(title_html)
    kinds_map = KINDS_EN if lang == "en" else KINDS
    if plain.lower() in KINDS:
        return kinds_map[kind], ""
    if lang == "en":
        lower = plain.lower()
        word = next((label for prefix, label in WORDS_EN if lower.startswith(prefix)), kinds_map[kind])
    else:
        word = next((w for w in WORDS if plain.startswith(w)), None)
        word = kinds_map[kind] if word is None else "习题" if word == "练习" else "例" if word == "例子" else word
    name = statement_name(plain)
    if not name:
        return word, ""
    if name == plain.strip():
        return word, title_html
    if "<" not in title_html:
        return word, html_lib.escape(name)
    # HTML titles (with maths): strip the same leading "例（" / "Theorem 2.4." from the markup.
    stripped = trim_unmatched_parens(_GENERIC_PREFIX.sub("", title_html, count=1))
    return word, stripped if plain_text(stripped).strip() == name else title_html


def _mark_dropcap(content):
    """Give an opening body paragraph ``has-dropcap`` only when a two-line initial fits."""
    match = _FIRST_PARAGRAPH.match(content)
    if not match:
        return content
    body = match.group("body")
    if _INLINE_HEAD.match(body) or "<br" in body.lower():
        return content
    plain = plain_text(body).strip()
    if len(plain) < 60 or plain.endswith(("：", ":")) or not re.match(r"[\u4e00-\u9fffA-Za-z]", plain):
        return content
    return f'{match.group("ws")}<p class="has-dropcap">{body}</p>{content[match.end():]}'


def _wrap_caption_math(text):
    return re.sub(r"(\\\([\s\S]*?\\\))", r'<span class="arithmatex">\1</span>', text)


def _format_algo_boxes(content):
    def repl(match):
        caption = match.group(1).strip()
        raw_lines = re.split(r"<br\s*/?>\s*\n?", match.group(2).strip())
        line_divs = []
        for raw in raw_lines:
            line = raw.strip()
            if not line:
                continue
            em_match = _EM_RE.match(line)
            indent = 0
            if em_match:
                prefix = em_match.group(0)
                indent = prefix.count("&emsp;") + prefix.count("\u2003")
                line = line[len(prefix):].lstrip()
            cls = "zdd-algo-line zdd-algo-step" if "<strong>Step" in line else "zdd-algo-line"
            pad = f"padding-left:{indent * 1.15 + (0.9 if indent >= 2 else 0):.2f}em"
            if indent >= 2:
                pad += ";text-indent:-0.9em"
            line_divs.append(f'<div class="{cls}" style="{pad}">{line}</div>')
        return (
            f'<div class="zdd-algo-box"><div class="zdd-algo-caption">{caption}</div>'
            f'<div class="zdd-algo-body">{"".join(line_divs)}</div></div>'
        )

    return _ALGO_BOX_RE.sub(repl, content)


def _format_table_captions(content):
    return _TABLE_CAP_RE.sub(
        r'<table><caption class="zdd-table-caption"><b>\1</b><span>\2</span></caption>',
        content,
    )


_IMG_SRC_RE = re.compile(r'\bsrc="([^"]+)"')
_IMG_DIM_CACHE = {}


def _read_image_dimensions(path):
    key = str(path)
    if key in _IMG_DIM_CACHE:
        return _IMG_DIM_CACHE[key]
    dims = None
    try:
        with open(path, "rb") as f:
            head = f.read(64)
            if len(head) >= 24 and head[:8] == b"\x89PNG\r\n\x1a\n" and head[12:16] == b"IHDR":
                w, h = struct.unpack(">II", head[16:24])
                if w > 0 and h > 0:
                    dims = (w, h)
            elif len(head) >= 30 and head[:4] == b"RIFF" and head[8:12] == b"WEBP":
                chunk = head[12:16]
                if chunk == b"VP8 " and len(head) >= 30:
                    w, h = struct.unpack("<HH", head[26:30])
                    dims = (w & 0x3FFF, h & 0x3FFF)
                elif chunk == b"VP8L" and len(head) >= 25:
                    bits = struct.unpack("<I", head[21:25])[0]
                    dims = ((bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1)
                elif chunk == b"VP8X" and len(head) >= 30:
                    w = int.from_bytes(head[24:27], "little") + 1
                    h = int.from_bytes(head[27:30], "little") + 1
                    dims = (w, h)
            elif len(head) >= 4 and head[:2] == b"\xff\xd8":
                f.seek(2)
                while True:
                    marker_prefix = f.read(1)
                    if not marker_prefix:
                        break
                    if marker_prefix != b"\xff":
                        continue
                    marker = f.read(1)
                    while marker == b"\xff":
                        marker = f.read(1)
                    if not marker:
                        break
                    m = marker[0]
                    if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                        seg = f.read(7)
                        if len(seg) == 7:
                            h, w = struct.unpack(">HH", seg[3:7])
                            dims = (w, h)
                        break
                    if m in (0xD8, 0xD9) or 0xD0 <= m <= 0xD7:
                        continue
                    seg_len_bytes = f.read(2)
                    if len(seg_len_bytes) != 2:
                        break
                    seg_len = struct.unpack(">H", seg_len_bytes)[0]
                    if seg_len < 2:
                        break
                    f.seek(seg_len - 2, 1)
    except OSError:
        dims = None
    _IMG_DIM_CACHE[key] = dims
    return dims


def _enhance_img_tag(img_tag, page_dir, lazy):
    if page_dir is None:
        return img_tag
    src_match = _IMG_SRC_RE.search(img_tag)
    if not src_match:
        return img_tag
    raw_src = unquote(src_match.group(1))
    if raw_src.startswith(("http://", "https://", "data:", "/")):
        return img_tag
    # MkDocs renders page HTML at `article-stem/index.html`, one directory deeper than `page_dir/article.md`
    # when `src` starts with `../`, so check both `page_dir` and `page_dir / "x"` resolution.
    candidates = [
        (Path(page_dir) / raw_src).resolve(),
        (Path(page_dir) / "_page" / raw_src).resolve(),
    ]
    img_path = next((c for c in candidates if c.is_file()), None)
    extra = []
    if img_path is not None and 'width="' not in img_tag and 'height="' not in img_tag:
        dims = _read_image_dimensions(img_path)
        if dims:
            extra.append(f'width="{dims[0]}" height="{dims[1]}"')
    if lazy and 'loading="' not in img_tag:
        extra.append('loading="lazy"')
    if 'decoding="' not in img_tag and (lazy or img_path is not None):
        extra.append('decoding="async"')
    if not extra:
        return img_tag
    attr_inject = " " + " ".join(extra)
    if img_tag.endswith("/>"):
        return img_tag[:-2].rstrip() + attr_inject + " />"
    return img_tag[:-1] + attr_inject + ">"


def apply_book_layout(content, page_title, lang="zh", preserve_numbers=False, page_dir=None):
    """Return ``(html, opener, numbers)``; ``numbers`` maps anchors to labels."""
    if preserve_numbers:
        content = _format_algo_boxes(_format_table_captions(content))
    content, opener = _lift_opener(content, page_title)
    numbered = bool(re.search(r"<h2[^>]*>\d+[.．、]", content))
    seen_explicit_h2 = False
    section, subsection, count, figure = 0, 0, 0, 0
    numbers = {}

    def replace(match):
        nonlocal section, subsection, count, figure, seen_explicit_h2, numbered
        if match.group("h2"):
            section, subsection, count = int(match.group("num")), 0, 0
            seen_explicit_h2 = True
            numbered = True
            return f'<h2{match.group("h2attrs")}><span class="book-secnum">§ {section:02d}</span>'
        if match.group("plainh2"):
            if numbered and not seen_explicit_h2:
                section, subsection, count = section + 1, 0, 0
            else:
                subsection = 0
            return match.group(0)
        if match.group("h3"):
            sub = int(match.group("subnum"))
            subsection = int(match.group("subrest"))
            if seen_explicit_h2:
                section = sub
                numbered = True
            count = 0
            return match.group(0)
        if match.group("plainh3"):
            subsection = 0
            return match.group(0)
        if match.group("img"):
            if "/diagrams/" in match.group("img"):
                # Commutative diagrams are displayed maths, not figures: no number or caption.
                img_html = _enhance_img_tag(match.group("img"), page_dir, lazy=figure >= 1)
                return f'<p class="book-figure book-diagram">{img_html}</p>'
            figure += 1
            img_html = _enhance_img_tag(match.group("img"), page_dir, lazy=(lang == "en" or figure > 1))
            alt_text = match.group("alt")
            if preserve_numbers:
                fig_match = _FIG_ALT.match(alt_text)
                if fig_match:
                    badge = f"Fig. {fig_match.group(1)}" if lang == "en" else f"图 {fig_match.group(1)}"
                    cap = _wrap_caption_math(fig_match.group(2).strip())
                    return f'<p class="book-figure">{img_html}<span class="book-caption"><b>{badge}</b>{cap}</span></p>'
            badge = f"Fig. {figure}"
            return (f'<p class="book-figure">{img_html}<span class="book-caption">'
                    f'<b>{badge}</b>{_wrap_caption_math(alt_text)}</span></p>')
        head, classes, title = (
            (match.group("div"), match.group("dclass"), match.group("dtitle")) if match.group("div")
            else (match.group("det"), match.group("sclass"), match.group("stitle")))
        kind = next((name for name in classes.split() if name in KINDS), None)
        if kind is None:
            return match.group(0)
        explicit = _EXPLICIT_NUM.match(plain_text(title)) if preserve_numbers else None
        if explicit:
            label = explicit.group(1).replace("．", ".")
        else:
            count += 1
            if numbered and section:
                label = f"{section}.{subsection}.{count}" if subsection else f"{section}.{count}"
            else:
                label = str(count)
        word, name = _statement_title(kind, title, lang=lang)
        anchor = _ID.search(head)
        if anchor:
            numbers[anchor.group(1)] = f"{word} {label}"
        name_html = f'<span class="book-name">{name}</span>' if name else ""
        close = "</p>" if match.group("div") else "</summary>"
        return f'{head}<span class="book-label">{word} {label}</span>{name_html}{close}'

    return _mark_dropcap(_TOKENS.sub(replace, content)), opener, numbers


class _TopLevelStamper(HTMLParser):
    def __init__(self, content):
        super().__init__(convert_charrefs=False)
        self.content = content
        self.line_starts = [0]
        for match in re.finditer("\n", content):
            self.line_starts.append(match.end())
        self.depth = 0
        self.insertions = []
        self.feed(content)
        self.close()

    def _offset(self):
        line, col = self.getpos()
        return self.line_starts[line - 1] + col

    def handle_starttag(self, tag, attrs):
        if self.depth == 0:
            self.insertions.append(self._offset() + 1 + len(tag))
        if tag.lower() not in _VOID_TAGS:
            self.depth += 1

    def handle_startendtag(self, tag, attrs):
        if self.depth == 0:
            self.insertions.append(self._offset() + 1 + len(tag))

    def handle_endtag(self, tag):
        if tag.lower() not in _VOID_TAGS and self.depth > 0:
            self.depth -= 1


def _stamp_top_level(fragment, attr_str):
    stamper = _TopLevelStamper(fragment)
    for pos in sorted(stamper.insertions, reverse=True):
        fragment = fragment[:pos] + attr_str + fragment[pos:]
    return fragment


def apply_bilingual_book_layout(content, page_meta, page_title, page_dir=None):
    """Apply editorial layout independently to zh and en segments and inject the top language switch."""
    zh_marker, en_marker = "<!-- zdd-lang:zh -->", "<!-- zdd-lang:en -->"
    pre_part, rest = content.split(zh_marker, 1) if zh_marker in content else ("", content)
    zh_raw, en_raw = rest.split(en_marker, 1)
    zh_html, opener_zh, numbers = apply_book_layout(pre_part + zh_raw, page_title, lang="zh", preserve_numbers=True, page_dir=page_dir)
    title_en = page_meta.get("title_en") or page_title
    en_html, opener_en, _ = apply_book_layout(en_raw, title_en, lang="en", preserve_numbers=True, page_dir=page_dir)
    if page_meta.get("standfirst_zh"):
        opener_zh["lead_html"] = html_lib.escape(page_meta["standfirst_zh"])
    if page_meta.get("standfirst_en"):
        opener_en["lead_html"] = html_lib.escape(page_meta["standfirst_en"])

    payload = {
        "zh": {
            "title_html": opener_zh["title_html"],
            "lead_html": opener_zh["lead_html"],
            "category": (page_meta.get("taxonomy") or {}).get("categories", ["笔记"])[0],
            "words": page_meta.get("reading_words", 0),
            "minutes": page_meta.get("reading_minutes", 1),
            "date": str(page_meta.get("reading_date") or ""),
            "updated": str(page_meta.get("reading_updated") or ""),
        },
        "en": {
            "title_html": opener_en["title_html"],
            "lead_html": opener_en["lead_html"],
            "category": page_meta.get("category_en") or "Applied Mathematics",
            "words": page_meta.get("reading_words_en", 0),
            "minutes": page_meta.get("reading_minutes_en", 1),
            "date": str(page_meta.get("reading_date") or ""),
            "updated": str(page_meta.get("reading_updated") or ""),
        },
    }
    encoded = html_lib.escape(json.dumps(payload, ensure_ascii=False), quote=True)
    switch_bar = (
        f'<div class="zdd-lang-switch" role="region" aria-label="文章语言切换 / Language switch" data-zdd-bilingual="{encoded}">'
        '<span class="zdd-lang-label">Language / 语言</span>'
        '<div class="zdd-lang-seg" role="group" aria-label="选择阅读语言">'
        '<button type="button" class="zdd-lang-btn is-active" data-set-lang="zh" aria-pressed="true">中文</button>'
        '<button type="button" class="zdd-lang-btn" data-set-lang="en" aria-pressed="false">English</button>'
        '</div>'
        '</div>\n'
    )
    stamped_zh = _stamp_top_level(zh_html, ' data-zdd-lang="zh"')
    stamped_en = _stamp_top_level(en_html, ' data-zdd-lang="en" lang="en" hidden')
    return switch_bar + stamped_zh + "\n" + stamped_en, opener_zh, numbers
