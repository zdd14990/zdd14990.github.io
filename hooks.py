# hooks.py
import html
import os
import re
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

from zdd_build.blog_taxonomy import article_tags
from zdd_build.book_layout import apply_bilingual_book_layout, apply_book_layout
from zdd_build.blog_content import begin_build, end_build, content_store, normalize_metadata
from zdd_build.blog_links import backlink_map
from zdd_build.blog_statements import anchor_tagged_equations, extract_statements, statement_records
from zdd_build.blog_text import article_description, count_words, rendered_headings
from zdd_build.site_catalog import course_for_folder, course_for_source, refresh_site_catalog, shelf_categories, shelf_for_source
from mkdocs.utils import get_relative_url
from zdd_build.reading_features import article_dates, page_needs_math
from zdd_build.code_notes import add_code_notes, prune_note_toc
from zdd_build.math_ssr import close_math_worker, render_page_math_ssr


PDF_EMBED_RE = re.compile(r'(<embed\s+[^>]*?src=")([^"]+\.pdf)("[^>]*>)', re.IGNORECASE)
PDF_TAG_RE = re.compile(r'<embed\b[^>]*>', re.IGNORECASE)
# A paragraph that is nothing but one emphasised run ("*图 1：…*") is a figure caption.
CAPTION_RE = re.compile(r'<p>(\s*<em>(?:(?!</?em>).)*</em>\s*)</p>', re.S)


def _enhance_pdf_embeds(html_text, page):
    """Ensure every ``<embed type="application/pdf" ...>`` has ``title`` and ``aria-label``."""
    if "application/pdf" not in html_text.lower() or "<embed" not in html_text.lower():
        return html_text
    matches = list(PDF_TAG_RE.finditer(html_text))
    if not matches:
        return html_text
    pdf_matches = [
        m for m in matches
        if re.search(r'\btype\s*=\s*["\']application/pdf["\']', m.group(0), re.I)
    ]
    if not pdf_matches:
        return html_text
    total = len(pdf_matches)
    base_title = str(getattr(page, "title", "") or "").strip()
    if not base_title and getattr(page, "file", None) is not None:
        base_title = Path(page.file.src_path).stem.replace("-", " ")
    out = []
    pos = 0
    for idx, match in enumerate(pdf_matches, 1):
        tag = match.group(0)
        label_base = base_title or "PDF 文档"
        label = f"{label_base}（PDF {idx}）" if total > 1 else label_base
        if "pdf" not in label.lower():
            label = f"{label} (PDF)"
        escaped = html.escape(label, quote=True)
        extra = ""
        if not re.search(r'\btitle\s*=', tag, re.I):
            extra += f' title="{escaped}"'
        if not re.search(r'\baria-label\s*=', tag, re.I):
            extra += f' aria-label="{escaped}"'
        if extra:
            if tag.endswith("/>"):
                tag = tag[:-2].rstrip() + extra + " />"
            else:
                tag = tag[:-1].rstrip() + extra + ">"
        out.append(html_text[pos:match.start()])
        out.append(tag)
        pos = match.end()
    out.append(html_text[pos:])
    return "".join(out)


def _seo_structured_data(page, config):
    """Build WebSite, Person and BreadcrumbList JSON-LD entries for article pages."""
    site_url = str(config.get("site_url") or "").strip()
    if not site_url:
        site_url = "https://zdd14990.github.io/"
    base = site_url.rstrip("/") + "/"
    site_name = str(config.get("site_name") or "").strip()
    site_desc = str(config.get("site_description") or site_name).strip()
    site_author = str(config.get("site_author") or "").strip()
    canonical = getattr(page, "canonical_url", "") or urljoin(base, getattr(page, "url", "").lstrip("/"))
    date_published = str(page.meta.get("reading_date") or page.meta.get("date") or "")
    date_modified = str(page.meta.get("reading_updated") or date_published)

    website = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "name": site_name,
        "url": base,
        "description": site_desc,
        "inLanguage": "zh-CN",
    }
    person = {
        "@context": "https://schema.org",
        "@type": "Person",
        "name": site_author or site_name,
        "url": base,
    }
    social_links = [
        item.get("link", "")
        for item in (config.get("extra", {}) or {}).get("social", [])
        if isinstance(item, dict) and item.get("link")
    ]
    if social_links:
        person["sameAs"] = social_links

    crumbs = [
        ("首页", base),
        ("博客", urljoin(base, "blog/")),
    ]
    place = page.meta.get("zdd_place") or []
    seen_urls = {base, urljoin(base, "blog/")}
    for item in place:
        if isinstance(item, (list, tuple)) and len(item) == 2 and item[1]:
            crumb_url = urljoin(base, "blog/") + "#" + str(item[1])
            if crumb_url not in seen_urls:
                crumbs.append((str(item[0]), crumb_url))
                seen_urls.add(crumb_url)
    if canonical and canonical not in seen_urls:
        crumbs.append((str(page.title or ""), canonical))

    breadcrumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": position,
                "name": name,
                "item": item_url,
            }
            for position, (name, item_url) in enumerate(crumbs, 1)
        ],
    }
    return {
        "website": website,
        "person": person,
        "breadcrumb": breadcrumb,
        "date_modified": date_modified,
    }


def _mark_captions(html):
    return CAPTION_RE.sub(r'<p class="zdd-caption">\1</p>', html)


def on_pre_build(config):
    refresh_site_catalog(config["docs_dir"])
    begin_build(config["docs_dir"])


def on_page_read_source(page, config):
    source = page.file.src_path.replace("\\", "/")
    if source.startswith("blog/") and not source.endswith("index.md"):
        return content_store(config["docs_dir"]).read(page.file.abs_src_path).text
    return None


def on_post_build(config):
    close_math_worker()
    end_build()


def on_build_error(error):
    close_math_worker()
    end_build()


def on_serve(server, config, builder):
    root = Path(__file__).resolve().parent
    server.watch(str(root / "data" / "site-catalog.json"), builder)
    return server

def _fix_pdf_embed_paths(markdown, page, config):
    docs_dir = os.path.abspath(config["docs_dir"])
    page_dir = os.path.dirname(page.file.abs_src_path)

    def replace(match):
        prefix, src, suffix = match.groups()
        if src.startswith(("http://", "https://", "/", "{{")):
            return match.group(0)

        abs_target = os.path.abspath(os.path.join(page_dir, src.replace("/", os.sep)))
        if os.path.commonpath([docs_dir, abs_target]) != docs_dir:
            return match.group(0)

        target_src_path = os.path.relpath(abs_target, docs_dir).replace(os.sep, "/")
        fixed_src = get_relative_url(target_src_path, page.url)
        return f'{prefix}{fixed_src}{suffix}'

    return PDF_EMBED_RE.sub(replace, markdown)


def _as_list(value):
    if not value:
        return []
    if isinstance(value, (list, tuple)):
        return [str(item) for item in value]
    return [str(value)]


def _append_taxonomy(markdown, page):
    path = page.file.src_path.replace("\\", "/")
    page.meta.pop("taxonomy", None)
    if not path.startswith("blog/") or path.endswith("index.md"):
        return markdown

    # The shelf map decides the category shown; front matter is only a fallback.
    categories = shelf_categories(path) or _as_list(page.meta.get("categories"))
    tags = article_tags(page.meta.get("tags"), path)
    if not categories and not tags:
        return markdown

    # Rendered by overrides/partials/article-end.html together with the
    # series pager and backlinks.
    tags_url = get_relative_url("tags/", page.url)
    page.meta["taxonomy"] = {
        "categories": categories,
        "tags": [{"name": tag, "url": f"{tags_url}?tag={tag}"} for tag in tags],
    }
    return markdown


def _set_article_description(markdown, page):
    path = page.file.src_path.replace("\\", "/")
    if not path.startswith("blog/") or path.endswith("index.md") or page.meta.get("description"):
        return
    description = article_description(markdown)
    if not description:
        description = f"{page.title}：zdd 的个人学习笔记与复习资料。"
    page.meta["description"] = description


def _set_course_navigation(page, config):
    source = page.file.src_path.replace("\\", "/")
    page.meta.pop("course_navigation", None)
    course = course_for_source(source)
    if course is None:
        return
    chapters = course["chapters"]
    position = chapters.index(source)

    def chapter_link(index):
        if not 0 <= index < len(chapters):
            return None
        path = chapters[index]
        article = content_store(config["docs_dir"]).read(Path(config["docs_dir"]) / path)
        return {
            "title": article.title,
            "url": get_relative_url(path[:-3] + "/", page.url),
        }

    page.meta["course_navigation"] = {
        "title": course.get("title") or course["id"],
        "position": position + 1,
        "total": len(chapters),
        "catalog_url": get_relative_url("blog/", page.url) + "#" + course["anchor"],
        "previous": chapter_link(position - 1),
        "next": chapter_link(position + 1),
    }


def _set_backlinks(page, config):
    source = page.file.src_path.replace("\\", "/")
    page.meta.pop("backlinks", None)
    if not source.startswith("blog/") or source.endswith("index.md"):
        return
    store = content_store(config["docs_dir"])
    referrers = backlink_map(store).get(source, [])
    if referrers:
        page.meta["backlinks"] = [
            {
                "title": store.read(Path(config["docs_dir"]) / referrer).title,
                "url": get_relative_url(referrer[:-3] + "/", page.url),
            }
            for referrer in referrers
        ]


def _set_place(page, source):
    """Shelf and book of a blog page, as [name, anchor on /blog/] pairs for the running header."""
    shelf, book = shelf_for_source(source) if source.startswith("blog/") else (None, None)
    if not shelf:
        return
    course = course_for_folder((shelf["key"], book["key"]))
    page.meta["zdd_place"] = [[shelf["name"], shelf["key"]], [book["name"], course["anchor"] if course else book["key"]]]


_BARE_ITEM = re.compile(r"^([ \t]*)([-*+])[ \t]*\n(?=[ \t]*\n\1[ \t]{4})", re.M)


def _fix_bare_list_items(markdown):
    """A marker alone on its line ("-", content indented below it) is not a list
    item to Python-Markdown, which then shows the dash and the maths as code.
    Give each one the space after the marker it needs."""
    return _BARE_ITEM.sub(lambda m: m.group(1) + m.group(2) + " \n", markdown)


def on_page_markdown(markdown, page, config, files):
    source = page.file.src_path.replace("\\", "/")
    # Resolve imported attachments at build time without rewriting the manuscript.
    resource_links = page.meta.get("resource_links", {})
    if not isinstance(resource_links, dict) or any(
        not isinstance(key, str) or not isinstance(value, str)
        for key, value in resource_links.items()
    ):
        raise ValueError(f"{source}: resource_links must map strings to strings")
    if resource_links:
        markdown = re.sub(
            r"\]\(<([^>]+)>\)",
            lambda match: "](<" + resource_links.get(match.group(1), match.group(1)) + ">)",
            markdown,
        )
    assets = _as_list(page.meta.get("zdd_assets"))
    registry = config.get("extra", {}).get("page_assets", {})
    for asset in assets:
        if asset not in registry:
            raise ValueError(f"{source}: unknown page asset {asset!r}")
    if source.startswith("lab/") and "lab" in registry:
        assets = ["lab", *assets]  # every lab page shares the playground styles
    page.meta["zdd_assets"] = list(dict.fromkeys(assets))
    if source.startswith("blog/") and not source.endswith("index.md"):
        page.meta.update(normalize_metadata(page.meta, source))
    _set_course_navigation(page, config)
    _set_backlinks(page, config)
    _set_place(page, source)
    markdown = _fix_bare_list_items(markdown)
    if page.file.src_path.replace('\\', '/').startswith('blog/'):
        published, modified = article_dates(page.meta.get('date'), page.meta.get('updated'))
        page.meta['reading_date'] = published
        page.meta['reading_updated'] = modified or published
        if "<!-- zdd-lang:en -->" in markdown:
            zh_md, en_md = markdown.split("<!-- zdd-lang:en -->", 1)
            words = count_words(zh_md)
            words_en = count_words(en_md)
            page.meta['reading_words_en'] = words_en
            page.meta['reading_minutes_en'] = max(1, round(words_en / 220))
        else:
            zh_md = markdown
            words = count_words(markdown)
        page.meta['reading_words'] = words
        page.meta['reading_minutes'] = max(1, round(words / 350))
        if not source.endswith("index.md"):
            page.meta["zdd_structured_data"] = _seo_structured_data(page, config)
    _set_article_description(zh_md if "<!-- zdd-lang:en -->" in markdown else markdown, page)
    markdown = _fix_pdf_embed_paths(markdown, page, config)

    # 判断逻辑：如果当前页面不是首页 (index.md)
    # 注意：MkDocs 中首页的 page.url 通常是 "" 或 "index.html"
    if page.url != "" and page.url != "index.html":
        
        # 如果页面元数据中还没有 hide 属性，初始化它
        if 'hide' not in page.meta:
            page.meta['hide'] = []
        
        # 如果 hide 列表里还没有 navigation，把它加进去
        if 'navigation' not in page.meta['hide']:
            page.meta['hide'].append('navigation')
            
    return _append_taxonomy(markdown, page)


def on_page_content(html, page, config, files):
    html = _mark_captions(html)
    html = _enhance_pdf_embeds(html, page)
    html = add_code_notes(html, page.meta.get("code_notes"))
    if page.meta.get("code_notes"):
        prune_note_toc(html, page.toc)
    source = page.file.src_path.replace("\\", "/")
    page_dir = Path(page.file.abs_src_path).parent if getattr(page, "file", None) and getattr(page.file, "abs_src_path", None) else None
    if source.startswith("blog/") and not source.endswith("index.md"):
        store = content_store(config["docs_dir"])
        if "<!-- zdd-lang:en -->" in html:
            zh_part, en_part = html.split("<!-- zdd-lang:en -->", 1)
            zh_part, _ = anchor_tagged_equations(zh_part)
            en_part, _ = anchor_tagged_equations(en_part, anchor_prefix="en-")
            zh_part, items = extract_statements(zh_part)
            en_part, _ = extract_statements(en_part, anchor_prefix="en-")
            records = statement_records(items, page.title, "/" + page.url, source, page.meta.get("tags", []))
            html, page.meta["book_opener"], numbers = apply_bilingual_book_layout(
                zh_part + "<!-- zdd-lang:en -->" + en_part, page.meta, page.title, page_dir=page_dir
            )
            store.rendered_headings[source] = rendered_headings(html)
        else:
            store.rendered_headings[source] = rendered_headings(html)
            html, _ = anchor_tagged_equations(html)
            html, items = extract_statements(html)
            records = statement_records(items, page.title, "/" + page.url, source, page.meta.get("tags", []))
            html, page.meta["book_opener"], numbers = apply_book_layout(
                html, page.title, preserve_numbers=True, page_dir=page_dir
            )
        for record in records:
            record["number"] = numbers.get(record["url"].rsplit("#", 1)[1], "")
        store.statements[source] = records
    html = render_page_math_ssr(html, page.meta, source)
    page.meta['reading_math'] = bool(page.meta.get("code_notes")) or page_needs_math(html, source)
    return html
