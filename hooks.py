# hooks.py
import html
import os
import re

from zdd_build.blog_taxonomy import article_tags
from zdd_build.book_layout import apply_bilingual_book_layout, apply_book_layout
from zdd_build.blog_content import begin_build, end_build, content_store, normalize_metadata
from zdd_build.blog_links import backlink_map
from zdd_build.blog_statements import extract_statements, statement_records
from zdd_build.blog_text import article_description, rendered_headings
from zdd_build.site_catalog import course_for_folder, course_for_source, refresh_site_catalog, shelf_categories, shelf_for_source
from pathlib import Path
from mkdocs.utils import get_relative_url
from zdd_build.reading_features import article_dates, page_needs_math
from zdd_build.code_notes import add_code_notes, prune_note_toc
from zdd_build.math_ssr import close_math_worker, render_page_math_ssr


PDF_EMBED_RE = re.compile(r'(<embed\s+[^>]*?src=")([^"]+\.pdf)("[^>]*>)', re.IGNORECASE)
# A paragraph that is nothing but one emphasised run ("*图 1：…*") is a figure caption.
CAPTION_RE = re.compile(r'<p>(\s*<em>(?:(?!</?em>).)*</em>\s*)</p>', re.S)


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
        page.meta['reading_updated'] = modified if modified != published else ''
        from main import _word_count  # local import keeps hook start-up independent of the macros module
        if "<!-- zdd-lang:en -->" in markdown:
            zh_md, en_md = markdown.split("<!-- zdd-lang:en -->", 1)
            words = _word_count(zh_md)
            words_en = _word_count(en_md)
            page.meta['reading_words_en'] = words_en
            page.meta['reading_minutes_en'] = max(1, round(words_en / 220))
        else:
            zh_md = markdown
            words = _word_count(markdown)
        page.meta['reading_words'] = words
        page.meta['reading_minutes'] = max(1, round(words / 350))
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
    html = add_code_notes(html, page.meta.get("code_notes"))
    if page.meta.get("code_notes"):
        prune_note_toc(html, page.toc)
    source = page.file.src_path.replace("\\", "/")
    page_dir = Path(page.file.abs_src_path).parent if getattr(page, "file", None) and getattr(page.file, "abs_src_path", None) else None
    if source.startswith("blog/") and not source.endswith("index.md"):
        store = content_store(config["docs_dir"])
        if "<!-- zdd-lang:en -->" in html:
            zh_part, en_part = html.split("<!-- zdd-lang:en -->", 1)
            zh_part, items = extract_statements(zh_part)
            en_part, _ = extract_statements(en_part, anchor_prefix="en-")
            records = statement_records(items, page.title, "/" + page.url, source, page.meta.get("tags", []))
            html, page.meta["book_opener"], numbers = apply_bilingual_book_layout(
                zh_part + "<!-- zdd-lang:en -->" + en_part, page.meta, page.title, page_dir=page_dir
            )
            store.rendered_headings[source] = rendered_headings(html)
        else:
            store.rendered_headings[source] = rendered_headings(html)
            html, items = extract_statements(html)
            records = statement_records(items, page.title, "/" + page.url, source, page.meta.get("tags", []))
            html, page.meta["book_opener"], numbers = apply_book_layout(html, page.title, page_dir=page_dir)
        for record in records:
            record["number"] = numbers.get(record["url"].rsplit("#", 1)[1], "")
        store.statements[source] = records
    html = render_page_math_ssr(html, page.meta, source)
    page.meta['reading_math'] = bool(page.meta.get("code_notes")) or page_needs_math(html, source)
    return html
