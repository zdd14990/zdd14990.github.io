import html
import hashlib
import gzip
import json
import re
import sys
from datetime import datetime, timedelta, timezone
from email.utils import format_datetime
from pathlib import Path
from urllib.parse import urljoin
from xml.etree import ElementTree

# The macros plugin loads this file directly; console entry points may omit
# the project directory from sys.path, so local helper imports need it here.
PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from zdd_build.blog_content import content_store, parse_document
from zdd_build.blog_text import (
    article_description, count_words as _count_words, plain_markdown as _plain_markdown,
    chunk_passage_text as _chunk_passage_text, display_chunks as _display_chunks,
    markdown_passages as _markdown_passages, render_math_text as _render_math_text,
    first_content_block as _first_content_block,
)
from zdd_build.site_catalog import SITE_CATALOG, course_for_folder, shelf_for_source

CHAPTER_RE = re.compile(
    r"(?i)(?:^|[-_\s])(?:chapter|chap|part|section|sec|exercise|ex|homework|hw)[-_\s]*(\d+)(?:[-_.\s]*(\d+))?"
)
SEARCH_TEXT_LIMIT = 12000


def _strip_frontmatter(content):
    return parse_document(content)[1]


def _meta_and_body(path):
    article = content_store().read(path)
    return dict(article.metadata), article.body


def _word_count(markdown):
    return _count_words(markdown)


def _date_obj(date_str):
    try:
        return datetime.strptime(date_str, "%Y-%m-%d")
    except ValueError:
        return None


def _chapter_order_key(article):
    source = " ".join([
        article["path"].stem,
        article["title"],
        "/".join(article.get("folder_parts", [])),
    ])
    match = CHAPTER_RE.search(source)
    if match:
        return (0, int(match.group(1)), int(match.group(2) or 0), article["title"].casefold())

    leading = re.match(r"^(\d+)(?:[-_.\s]*(\d+))?", article["path"].stem)
    if leading:
        return (0, int(leading.group(1)), int(leading.group(2) or 0), article["title"].casefold())

    return (1, article["title"].casefold(), article["src_path"].casefold())


def _chapter_neighbors(articles):
    groups = {}
    for article in articles:
        groups.setdefault(tuple(article["folder_parts"]), []).append(article)

    neighbors = {}
    for group in groups.values():
        ordered = sorted(group, key=_chapter_order_key)
        for index, article in enumerate(ordered):
            neighbors[article["src_path"]] = {
                "prev_url": ordered[index - 1]["url"] if index > 0 else "",
                "next_url": ordered[index + 1]["url"] if index + 1 < len(ordered) else "",
            }
    return neighbors


def _article_url(src_path):
    return "/" + src_path[:-3].replace("\\", "/") + "/"


def _article_data():
    store = content_store()
    if store.articles is not None:
        return store.articles
    articles = []
    for source in store.article_sources():
        path, meta, body = source.path, source.metadata, source.body
        rel = source.src_path
        src_path = rel
        title = source.title
        date = meta["date"]
        published_at = _date_obj(date)
        tags = meta["tags"]
        categories = meta["categories"]
        search_text = _plain_markdown(body)
        folder_parts, categories = _shelf_placement(rel, categories)
        articles.append({
            "path": path,
            "src_path": src_path,
            "url": _article_url(src_path),
            "title": title,
            "date": date,
            "published": published_at is not None,
            "sort_key": published_at or datetime.min,
            "modified": meta["updated"] or date,
            "created": date,
            "categories": categories,
            "tags": tags,
            "words": _word_count(body),
            "description": meta.get("description") or article_description(body),
            "preview": _render_math_text(_first_content_block(body)),
            "search_text": search_text[:SEARCH_TEXT_LIMIT],
            "folder_parts": folder_parts,
            "_source": source.text,
            "_body": body,
        })
    store.articles = articles
    return articles


def _shelf_placement(src_path, categories):
    """[shelf, book] keys and their names for an article. A source missing from the
    shelf map keeps its folders (at most two levels) and its own categories."""
    shelf, book = shelf_for_source(src_path)
    if shelf:
        return [shelf["key"], book["key"]], [shelf["name"], book["name"]]
    folders = src_path.split("/")[1:-1][:2] or ["misc"]
    return folders, categories


def _shelf_names():
    names = dict(SITE_CATALOG["display_names"])
    for shelf in SITE_CATALOG["shelves"]:
        names[shelf["key"]] = shelf["name"]
        names.update((book["key"], book["name"]) for book in shelf["books"])
    return names


def _shelf_order(key):
    for i, shelf in enumerate(SITE_CATALOG["shelves"]):
        if shelf["key"] == key:
            return (i, 0)
        for j, book in enumerate(shelf["books"]):
            if book["key"] == key:
                return (i, j)
    return (len(SITE_CATALOG["shelves"]), 0)


def _format_words(count):
    return f"{count:,} 字"


def _post_card(article, extra_class=""):
    tags = " ".join(html.escape(tag) for tag in article["tags"])
    category = " / ".join(html.escape(c) for c in article["categories"]) or "未分类"
    date_meta = f"\n    <span>{html.escape(article['date'])}</span>" if article["date"] else ""
    return f"""
<a class="zdd-post-card {extra_class}" href="{article['url']}" data-tags="{tags}">
  <span class="zdd-post-title">{html.escape(article['title'])}</span>
  <span class="zdd-post-preview">{article['preview']}</span>
  <span class="zdd-post-meta">
    <span>{category}</span>{date_meta}
    <span>{_format_words(article['words'])}</span>
  </span>
</a>
"""


def _lab_catalog():
    cards = []
    for item in sorted(
        SITE_CATALOG["labs"],
        key=lambda value: (not value.get("featured", False), value.get("date", ""), value["title"]),
    ):
        tags = "".join(
            f'<span class="zdd-lab-tag">{html.escape(tag)}</span>'
            for tag in item.get("tags", [])
        )
        status = item.get("status", "")
        status_label = (
            f'<span class="zdd-lab-status" data-status="{html.escape(status)}">{html.escape(status)}</span>'
            if status
            else ""
        )
        date = item.get("date", "")
        date_label = f'<time datetime="{html.escape(date)}">{html.escape(date)}</time>' if date else ""
        cards.append(f"""
<a class="zdd-lab-item" href="/lab/{html.escape(item['slug'])}/">
  <span class="zdd-lab-item-heading">
    <span class="zdd-lab-item-title">{html.escape(item['title'])}</span>
    {status_label}
  </span>
  <span class="zdd-lab-item-description">{html.escape(item['description'])}</span>
  <span class="zdd-lab-item-meta">{date_label}<span class="zdd-lab-tags">{tags}</span></span>
</a>
""")
    return '<div class="zdd-lab-list">' + "".join(cards) + "</div>"


def _folder_stats(articles):
    if not articles:
        return {"count": 0, "created": "-", "updated": "-", "words": 0}
    published = [a for a in articles if a["published"]]
    created = min((a["sort_key"] for a in published), default=None)
    updated = max((a["sort_key"] for a in published), default=None)
    return {
        "count": len(articles),
        "created": created.strftime("%Y-%m-%d") if created else "-",
        "updated": updated.strftime("%Y-%m-%d") if updated else "-",
        "words": sum(a["words"] for a in articles),
    }


def _tree_insert(tree, article):
    node = tree
    for part in article["folder_parts"]:
        node = node.setdefault(part, {"_articles": {}})
    node["_articles"][article["path"].stem] = article


def _collect_articles(node):
    items = []
    for key, value in node.items():
        if key == "_articles":
            items.extend(value.values())
        else:
            items.extend(_collect_articles(value))
    return items


def _render_tree(node, level=0, folder_parts=()):
    html_parts = []
    folder_keys = [key for key in node.keys() if key != "_articles"]
    names = _shelf_names()
    folder_keys.sort(key=lambda k: (_shelf_order(k), names.get(k, k)))

    for key in folder_keys:
        child = node[key]
        child_parts = (*folder_parts, key)
        course = course_for_folder(child_parts)
        anchor = course["anchor"] if course else (key if level <= 1 else "")
        folder_id = f' id="{anchor}"' if anchor else ""
        articles = _collect_articles(child)
        stats = _folder_stats(articles)
        name = names.get(key, key.replace("-", " ").title())
        books = sum(1 for k in child if k != "_articles")
        volumes = f"{books} 册 · " if books else ""
        if stats["created"] == "-":
            date_range = ""
        elif stats["created"] == stats["updated"]:
            date_range = f" · {stats['created']}"
        else:
            date_range = f" · {stats['created']} - {stats['updated']}"
        html_parts.append(f"""
<details class="zdd-catalog-folder" data-level="{level}"{folder_id}>
  <summary>
    <span class="zdd-folder-name">{html.escape(name)}</span>
    <span class="zdd-folder-meta">{volumes}{stats['count']} 篇{date_range} · {_format_words(stats['words'])}</span>
  </summary>
  <div class="zdd-folder-content"><div>
    {_render_tree(child, level + 1, child_parts)}
  </div></div>
</details>
""")

    articles = sorted(node.get("_articles", {}).values(), key=_chapter_order_key)
    if articles:
        html_parts.append('<div class="zdd-catalog-posts">')
        html_parts.extend(_post_card(article, "catalog") for article in articles)
        html_parts.append("</div>")
    return "".join(html_parts)


def _article_subtitle(article):
    if article["categories"]:
        return " / ".join(article["categories"])
    names = _shelf_names()
    labels = [names.get(part, part.replace("-", " ").title()) for part in article["folder_parts"]]
    return " / ".join(labels)


def _public_search_index(compact=False):
    documents = []
    passages = []
    store = content_store()
    articles = _article_data()
    neighbors = _chapter_neighbors(articles)
    for article in sorted(articles, key=lambda x: x["sort_key"], reverse=True):
        adjacent = neighbors.get(article["src_path"], {})
        document_id = article["src_path"][:-3]
        source_text, body = article["_source"], article["_body"]
        documents.append({
            "id": document_id,
            "type": "post",
            "sourceType": "blog-post",
            "contentType": "article",
            "visibility": "public",
            "title": article["title"],
            "subtitle": _article_subtitle(article),
            "url": article["url"],
            "prev_url": adjacent.get("prev_url", ""),
            "next_url": adjacent.get("next_url", ""),
            "preview": re.sub(r"<[^>]+>", " ", article["preview"]),
            "date": article["date"],
            "published": article["published"],
            "words": article["words"],
            "categories": article["categories"],
            "tags": article["tags"],
            "content": article["search_text"],
            "source": body[:3000],
            "has_pdf": bool(re.search(r"(\.pdf\b|application/pdf|<embed)", source_text, re.I)),
        })
        passages.extend(_markdown_passages(document_id, article["url"], article["title"], body,
                                          headings=store.rendered_headings.get(article["src_path"])))

    for item in SITE_CATALOG["labs"]:
        document_id = f"lab:{item['slug']}"
        url = f"/lab/{item['slug']}/"
        documents.append({
            "id": document_id,
            "type": "lab",
            "sourceType": "lab",
            "contentType": "interactive",
            "visibility": "public",
            "title": item["title"],
            "subtitle": "Lab",
            "url": url,
            "prev_url": "",
            "next_url": "",
            "preview": item["description"],
            "date": item.get("date", ""),
            "published": bool(_date_obj(item.get("date", ""))),
            "words": len(item["description"].split()),
            "categories": ["Lab"],
            "tags": item.get("tags", []),
            "content": item["description"],
            "source": item["description"],
            "has_pdf": False,
            "status": item.get("status", ""),
        })
        passages.append({
            "id": f"{document_id}:document:0",
            "documentId": document_id,
            "section": item["title"],
            "breadcrumb": [],
            "text": item["description"],
            "url": url,
            "location": {
                "anchor": "",
                "headingLevel": 0,
                "passageIndex": 0,
                "chunkIndex": 0,
            },
        })
    documents.sort(key=lambda item: item.get("date", ""), reverse=True)
    if compact:
        documents = [_catalog_document(item) for item in documents]
    index = {
        "scope": "public",
        "version": 2,
        "documents": documents,
        "passages": passages,
    }
    content_payload = json.dumps({"documents": documents, "passages": passages}, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    index.update({
        "generatedAt": datetime.now().astimezone().isoformat(),
        "documentCount": len(documents),
        "passageCount": len(passages),
        "contentHash": hashlib.sha256(content_payload.encode("utf-8")).hexdigest(),
    })
    return index


def _catalog_document(document):
    return {key: value for key, value in document.items() if key not in {"content", "source"}}


def _search_index_items():
    return _public_search_index(compact=True)["documents"]


def _tag_counts(articles):
    counts = {}
    for article in articles:
        for tag in article["tags"]:
            counts[tag] = counts.get(tag, 0) + 1
    return counts


def _tag_index(counts):
    """All tags in one alphabetical index, grouped under their initial letter."""
    letters = {}
    for tag in sorted(counts, key=str.casefold):
        initial = tag[:1].upper()
        letters.setdefault(initial if "A" <= initial <= "Z" else "#", []).append(tag)
    anchor = {letter: "tag-" + ("other" if letter == "#" else letter.lower()) for letter in letters}
    blocks = "".join(
        f'<div class="zdd-tag-letter" id="{anchor[letter]}"><h2>{html.escape(letter)}</h2>'
        + "".join(_tag_option(tag, counts[tag]) for tag in tags) + "</div>"
        for letter, tags in letters.items()
    )
    # a dictionary's thumb index: every letter, the empty ones greyed out
    thumbs = "".join(
        f'<a href="#{anchor[letter]}">{letter}</a>' if letter in letters else f'<span>{letter}</span>'
        for letter in [*"ABCDEFGHIJKLMNOPQRSTUVWXYZ", *(["#"] if "#" in letters else [])]
    )
    return (f'<section class="zdd-tag-index" aria-label="标签索引">'
            f'<header class="zdd-tag-index-head"><span>Index</span><span>{len(counts)} 个标签</span></header>'
            f'<nav class="zdd-tag-thumbs" aria-label="按首字母跳转">{thumbs}</nav>'
            f'{blocks}</section>')


def _tag_option(tag, count):
    size = "is-large" if count >= 8 else "is-medium" if count >= 3 else ""
    return (f'<a class="{size}" href="/tags/?tag={html.escape(tag)}"><span>{html.escape(tag)}</span>'
            f'<small>{count}</small></a>')


def _tag_explorer():
    articles = _article_data()
    counts = _tag_counts(articles)
    options = _tag_index(counts)
    cards = "".join(_post_card(article, "tagged") for article in sorted(articles, key=lambda x: x["sort_key"], reverse=True))
    return f"""
<div class="zdd-tag-page">
  <header class="zdd-band">
    <div class="zdd-band-row"><h1 id="zdd-tag-heading" class="zdd-band-title">All Tags</h1></div>
  </header>
  <div class="zdd-post-list zdd-tag-results">{cards}</div>
  <div class="zdd-tag-cloud">{options}</div>
</div>
<script>
(function() {{
  var params = new URLSearchParams(window.location.search);
  var tag = params.get("tag");
  var heading = document.getElementById("zdd-tag-heading");
  var list = document.querySelector(".zdd-tag-results");
  var cards = document.querySelectorAll(".zdd-tag-results .zdd-post-card");
  if (tag) {{
    heading.textContent = "#" + tag;
    cards.forEach(function(card) {{
      var tags = (card.getAttribute("data-tags") || "").split(/\\s+/);
      card.style.display = tags.indexOf(tag) >= 0 ? "" : "none";
    }});
  }} else {{
    list.style.display = "none";
  }}
}})();
</script>
"""


STATEMENT_INDEX_FIELDS = ("id", "kind", "label", "number", "title", "name", "url", "article", "section", "tags")
STATEMENT_TEXT_LIMIT = 240


def _truncate_math_text(text, limit):
    r"""Shorten text without leaving an unclosed \( or \[ formula behind."""
    if len(text) <= limit:
        return text
    cut = text[:limit]
    for opener, closer in ((r"\(", r"\)"), (r"\[", r"\]")):
        if cut.count(opener) > cut.count(closer):
            cut = cut[:cut.rindex(opener)]
    return cut.rstrip() + "…"


def _statement_book(record):
    """Book holding a statement on the shelf map; its article title otherwise."""
    source = record["id"].split("#", 1)[0] + ".md"
    _, book = shelf_for_source(source)
    return book["name"] if book else record["article"]


def _statement_payloads():
    """Split extracted statements into a light index and the quiz card deck."""
    store = content_store()
    order = {article["src_path"]: index for index, article in enumerate(
        sorted(_article_data(), key=lambda item: item["src_path"]))}
    records = [
        record
        for source in sorted(store.statements, key=lambda item: order.get(item, len(order)))
        for record in store.statements[source]
    ]
    index = []
    cards = []
    for record in records:
        item = {key: record[key] for key in STATEMENT_INDEX_FIELDS}
        item["book"] = _statement_book(record)
        item["text"] = _truncate_math_text(record["text"], STATEMENT_TEXT_LIMIT)
        index.append(item)
        has_answer = bool(record.get("answer_html"))
        recall = bool(record["name"]) and record["kind"] != "problem"
        if has_answer or recall:
            card = {key: record[key] for key in ("id", "kind", "label", "title", "name", "html", "url", "article", "tags")}
            if has_answer:
                card["answer_title"] = record["answer_title"]
                card["answer_html"] = record["answer_html"]
            cards.append(card)
    return (
        {"version": 1, "count": len(index), "statements": index},
        {"version": 1, "count": len(cards), "cards": cards},
    )


def _statement_index_shell():
    return """
<div class="zdd-statement-index" data-zdd-statements>
  <form class="zdd-statement-controls" role="search" onsubmit="return false">
    <input type="search" data-zdd-statement-query placeholder="搜索定理、定义、习题，如：Hahn-Banach" aria-label="搜索定理、定义与习题" autocomplete="off">
    <div class="zdd-statement-filters">
      <div class="zdd-statement-kinds" role="group" aria-label="类型筛选"></div>
      <label class="zdd-statement-book">
        <span class="zdd-statement-book-label">按书筛选</span>
        <select data-zdd-statement-book><option value="">全部书目</option></select>
      </label>
    </div>
  </form>
  <p class="zdd-statement-summary" role="status" aria-live="polite">正在加载索引…</p>
  <ol class="zdd-statement-list"></ol>
  <button type="button" class="zdd-statement-more" hidden>显示更多</button>
</div>
"""


def _exclude_sitemap_urls(site_dir, site_url, excluded_paths):
    sitemap_path = Path(site_dir) / "sitemap.xml"
    all_excluded = (*excluded_paths, "404/", "404.html")
    if not sitemap_path.exists() or not all_excluded:
        return 0

    namespace = "http://www.sitemaps.org/schemas/sitemap/0.9"
    ElementTree.register_namespace("", namespace)
    try:
        tree = ElementTree.parse(sitemap_path)
    except (OSError, ElementTree.ParseError) as exc:
        print(f"[sitemap] Unable to filter {sitemap_path}: {exc}")
        return 0

    excluded_urls = {
        urljoin(site_url.rstrip("/") + "/", str(path).lstrip("/"))
        for path in (*excluded_paths, "404/", "404.html")
    }
    root = tree.getroot()
    removed = 0
    for entry in list(root.findall(f"{{{namespace}}}url")):
        location = entry.find(f"{{{namespace}}}loc")
        if location is not None and location.text in excluded_urls:
            root.remove(entry)
            removed += 1

    if not removed:
        return 0
    ElementTree.indent(tree, space="    ")
    tree.write(sitemap_path, encoding="utf-8", xml_declaration=True)
    with sitemap_path.open("rb") as source, gzip.open(sitemap_path.with_suffix(".xml.gz"), "wb") as target:
        target.write(source.read())
    print(f"[sitemap] Excluded {removed} non-indexable URL(s)")
    return removed


FEED_ITEM_LIMIT = 20
FEED_TIMEZONE = timezone(timedelta(hours=8))
ATOM_NAMESPACE = "http://www.w3.org/2005/Atom"
CONTENT_NAMESPACE = "http://purl.org/rss/1.0/modules/content/"


def _rss_date(value):
    """RFC 822 date of a YYYY-MM-DD string (midnight, site time zone) or a datetime."""
    if isinstance(value, str):
        value = datetime.strptime(value, "%Y-%m-%d")
    if value.tzinfo is None:
        value = value.replace(tzinfo=FEED_TIMEZONE)
    return format_datetime(value)


def _rss_content_html(article, max_chars=900):
    """Build safe HTML lead/content for RSS ``<content:encoded>`` without breaking LaTeX."""
    body = article.get("_body") or ""
    if not body:
        desc = article.get("description") or ""
        return f"<p>{html.escape(desc)}</p>" if desc else ""
    cleaned = re.sub(r"<!--[\s\S]*?-->", " ", body)
    cleaned = re.sub(r"```[\s\S]*?```", " ", cleaned)
    cleaned = re.sub(r"~~~[\s\S]*?~~~", " ", cleaned)
    blocks = [b.strip() for b in re.split(r"\n\s*\n", cleaned) if b.strip()]
    picked = []
    total = 0
    for block in blocks:
        if (
            block.startswith("#")
            or block.startswith("<div")
            or "<embed" in block
            or "application/pdf" in block
            or block.startswith("[点击下载")
            or re.fullmatch(r"\[[^\]]+\]\([^)]+\.pdf(?:[?#][^)]*)?\)(?:\{[^}]*\})?", block, re.I)
            or re.fullmatch(r"-{3,}", block)
            or re.match(r"^(title|date|categories|tags):", block, re.I)
        ):
            continue
        if picked and total + len(block) > max_chars:
            break
        picked.append(block)
        total += len(block)
        if total >= max_chars:
            break
    if not picked:
        desc = article.get("description") or ""
        return f"<p>{html.escape(desc)}</p>" if desc else ""
    rendered_parts = []
    for block in picked:
        piece = _render_math_text(block, limit=max_chars)
        rendered_parts.append(f"<p>{piece}</p>")
    return "\n".join(rendered_parts)


def _rss_feed(articles, site_name, site_url, site_description, now=None, limit=FEED_ITEM_LIMIT, site_author=""):
    """RSS 2.0 document (UTF-8 bytes) for the most recently published articles."""
    base = (site_url or "").rstrip("/") + "/"
    author = (site_author or site_name or "").strip()
    posts = sorted((a for a in articles if a["published"]), key=lambda a: a["sort_key"], reverse=True)[:limit]
    ElementTree.register_namespace("atom", ATOM_NAMESPACE)
    ElementTree.register_namespace("content", CONTENT_NAMESPACE)
    rss = ElementTree.Element("rss", {"version": "2.0"})
    channel = ElementTree.SubElement(rss, "channel")

    def text(parent, tag, value, **attrs):
        element = ElementTree.SubElement(parent, tag, attrs)
        element.text = value
        return element

    def cdata(parent, tag, raw_html):
        element = ElementTree.SubElement(parent, tag)
        safe = (raw_html or "").replace("]]>", "]]]]><![CDATA[>")
        element.text = f"<![CDATA[{safe}]]>"
        return element

    text(channel, "title", site_name or "")
    text(channel, "link", base)
    text(channel, "description", site_description or site_name or "")
    text(channel, "language", "zh-CN")
    if author:
        text(channel, "author", author)
    text(channel, "lastBuildDate", _rss_date(now or datetime.now().astimezone()))
    ElementTree.SubElement(channel, f"{{{ATOM_NAMESPACE}}}link",
                           {"href": urljoin(base, "feed.xml"), "rel": "self", "type": "application/rss+xml"})
    for article in posts:
        link = urljoin(base, article["url"].lstrip("/"))
        item = ElementTree.SubElement(channel, "item")
        text(item, "title", article["title"])
        text(item, "link", link)
        text(item, "guid", link, isPermaLink="true")
        text(item, "pubDate", _rss_date(article["date"]))
        if author:
            text(item, "author", author)
        text(item, "description", article.get("description") or "")
        content_html = _rss_content_html(article)
        if content_html:
            cdata(item, f"{{{CONTENT_NAMESPACE}}}encoded", content_html)
        for tag in article["tags"]:
            text(item, "category", tag)
    ElementTree.indent(rss, space="  ")
    return ElementTree.tostring(rss, encoding="utf-8", xml_declaration=True)


def _write_feed(site_dir, config):
    def setting(key):
        value = config.get(key, "") if hasattr(config, "get") else getattr(config, key, "")
        return value or ""

    feed = _rss_feed(
        _article_data(),
        setting("site_name"),
        setting("site_url"),
        setting("site_description"),
        site_author=setting("site_author"),
    )
    output = Path(site_dir) / "feed.xml"
    output.write_bytes(feed)
    return output




def on_post_build(env=None, config=None, **kwargs):
    config = config or getattr(env, "_conf", None) or getattr(env, "config", env)
    try:
        site_dir = config["site_dir"]
    except (KeyError, TypeError):
        site_dir = config.site_dir
    public_index = _public_search_index(compact=True)
    public_output = Path(site_dir) / "assets" / "zdd-public-search-index.json"
    public_output.parent.mkdir(parents=True, exist_ok=True)
    public_output.write_text(json.dumps(public_index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    catalog = {
        "scope": "public",
        "version": 1,
        "contentHash": public_index["contentHash"],
        "documents": public_index["documents"],
    }
    catalog_output = Path(site_dir) / "assets" / "zdd-content-catalog.json"
    catalog_output.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    statement_index, quiz_deck = _statement_payloads()
    for name, payload in (("zdd-statements.json", statement_index), ("zdd-quiz.json", quiz_deck)):
        (Path(site_dir) / "assets" / name).write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    extra = config.get("extra", {}) if hasattr(config, "get") else getattr(config, "extra", {})
    site_url = config.get("site_url", "") if hasattr(config, "get") else getattr(config, "site_url", "")
    _write_feed(site_dir, config)
    _exclude_sitemap_urls(site_dir, site_url, extra.get("sitemap_exclude", []))


def _recent_updates(articles, max_items=3):
    """Compact centered list of the most recently updated published articles for the home page."""
    posts = sorted(
        (a for a in articles if a["published"]),
        key=lambda a: (a.get("modified") or a["date"], a["sort_key"]),
        reverse=True,
    )[:max_items]
    items = []
    for post in posts:
        raw_date = post.get("modified") or post["date"]
        date_label = raw_date.replace("-", ".")
        book = post["categories"][-1] if post["categories"] else ""
        line = f"{book} — {post['title']}" if book and book != post["title"] else post["title"]
        items.append(
            f'<li><a href="{html.escape(post["url"])}">'
            f'<time class="zdd-home-recent-date" datetime="{html.escape(raw_date)}">{html.escape(date_label)}</time>'
            f'<span class="zdd-home-recent-name">{html.escape(line)}</span>'
            f'</a></li>'
        )
    return ('<section class="zdd-home-recent" aria-label="最近更新"><h2 class="zdd-home-recent-title">What\'s New?</h2>'
            f'<ol class="zdd-home-recent-list">{"".join(items)}</ol></section>')


def define_env(env):
    @env.macro
    def article_count():
        return len(_article_data())

    @env.macro
    def category_count():
        return len({a["folder_parts"][0] for a in _article_data() if a["folder_parts"]})

    @env.macro
    def recent_posts(max_items=6):
        posts = [article for article in _article_data() if article["published"]]
        posts = sorted(posts, key=lambda x: x["sort_key"], reverse=True)[:max_items]
        return '<div class="zdd-post-list">' + "".join(_post_card(post, "recent") for post in posts) + "</div>"

    @env.macro
    def recent_updates(max_items=3):
        return _recent_updates(_article_data(), max_items)

    @env.macro
    def search_index_data():
        return json.dumps(_search_index_items(), ensure_ascii=False)

    @env.macro
    def blog_catalog():
        tree = {}
        for article in _article_data():
            _tree_insert(tree, article)
        return '<div class="zdd-blog-catalog">' + _render_tree(tree) + "</div>"

    @env.macro
    def lab_catalog():
        return _lab_catalog()

    @env.macro
    def tag_explorer():
        return _tag_explorer()

    @env.macro
    def statement_index():
        return _statement_index_shell()
