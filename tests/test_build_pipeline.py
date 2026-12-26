import sys
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import hooks  # noqa: E402
from main import _exclude_sitemap_urls, _rss_feed, _word_count  # noqa: E402
from zdd_build.blog_text import article_description  # noqa: E402


class BuildPipelineTests(unittest.TestCase):
    def test_pdf_embed_accessibility_injection(self):
        page = SimpleNamespace(title="实分析讲义", file=SimpleNamespace(src_path="blog/real/index.md"))
        single = '<embed src="../a.pdf" type="application/pdf" width="100%" height="100%">'
        out_single = hooks._enhance_pdf_embeds(single, page)
        self.assertIn('title="实分析讲义 (PDF)"', out_single)
        self.assertIn('aria-label="实分析讲义 (PDF)"', out_single)

        # Existing attributes are preserved; missing ones are filled; non-PDF embeds untouched.
        multi = (
            '<embed src="../a.pdf" type="application/pdf" title="已有标题">\n'
            '<embed src="../b.pdf" type="application/pdf" aria-label="已有标签">\n'
            '<embed src="../audio.mp3" type="audio/mpeg">'
        )
        out_multi = hooks._enhance_pdf_embeds(multi, page)
        self.assertIn('title="已有标题"', out_multi)
        self.assertIn('aria-label="实分析讲义（PDF 1）"', out_multi)
        self.assertIn('title="实分析讲义（PDF 2）"', out_multi)
        self.assertIn('aria-label="已有标签"', out_multi)
        self.assertNotIn('audio/mpeg" title=', out_multi)

    def test_reading_updated_fallback_and_structured_data(self):
        with TemporaryDirectory() as temporary:
            docs_dir = Path(temporary)
            page = SimpleNamespace(
                title="测试文章",
                url="blog/demo/post/",
                canonical_url="https://zdd14990.github.io/blog/demo/post/",
                file=SimpleNamespace(src_path="blog/demo/post.md", abs_src_path=str(docs_dir / "blog/demo/post.md")),
                meta={"date": "2026-09-01", "tags": ["pde"]},
            )
            config = {
                "docs_dir": str(docs_dir),
                "site_url": "https://zdd14990.github.io/",
                "site_name": "zdd14990",
                "site_description": "zdd'blog",
                "site_author": "zdd",
                "extra": {"page_assets": {}, "social": [{"icon": "github", "link": "https://github.com/zdd14990"}]},
            }
            hooks.on_page_markdown("# 测试文章\n\n正文 $x^2 + y^2 = z^2$。\n", page, config, [])
            self.assertEqual(page.meta["reading_date"], "2026-09-01")
            self.assertEqual(page.meta["reading_updated"], "2026-09-01")
            seo = page.meta["zdd_structured_data"]
            self.assertEqual(seo["date_modified"], "2026-09-01")
            self.assertEqual(seo["website"]["@type"], "WebSite")
            self.assertEqual(seo["person"]["@type"], "Person")
            self.assertEqual(seo["person"]["sameAs"], ["https://github.com/zdd14990"])
            self.assertEqual(seo["breadcrumb"]["@type"], "BreadcrumbList")
            crumbs = seo["breadcrumb"]["itemListElement"]
            self.assertEqual([c["position"] for c in crumbs], [1, 2, 3])
            self.assertEqual(crumbs[-1]["name"], "测试文章")
            self.assertEqual(crumbs[-1]["item"], "https://zdd14990.github.io/blog/demo/post/")

    def test_word_count_excludes_latex_and_description_preserves_formulas(self):
        md = (
            "---\ntitle: 测试\n---\n"
            "正文内容。\n"
            "$$\n\\frac{\\partial u}{\\partial t} = \\Delta u + \\alpha\\beta\\gamma\n$$\n"
            "行内 $\\int_0^1 f(x)\\,dx$ 以及 \\(\\sum_{k=1}^n a_k\\)。\n"
            "~~~python\nignored_identifier = 42\n~~~\n"
        )
        # Only "正文内容" (4) + "行内" (2) + "以及" (2) = 8 CJK chars should be counted; LaTeX macros & tilde code excluded.
        self.assertEqual(_word_count(md), 8)

        # Description must not slice through a formula or strip braces inside LaTeX.
        long_lead = (
            "这是导语段落，讨论算子 $\\frac{1}{2}\\Delta u$ 的正则性。"
            "随后我们给出一个非常长的行内公式 $\\int_0^1 \\frac{x^{p-1}}{1+x}\\,dx = \\sum_{n=0}^{\\infty} \\frac{(-1)^n}{n+p}$ "
            "用于验证截断不会把公式劈成两半。"
        )
        desc = article_description(long_lead, limit=55)
        self.assertEqual(desc.count("$") % 2, 0, f"Unclosed formula in description: {desc!r}")

    def test_rss_feed_includes_author_and_content_encoded_and_excludes_404_sitemap(self):
        articles = [{
            "title": "PDE 笔记",
            "url": "/blog/pde/",
            "date": "2026-10-05",
            "published": True,
            "sort_key": __import__("datetime").datetime(2026, 10, 5),
            "tags": ["pde", "analysis"],
            "description": "椭圆与抛物方程笔记。",
            "_body": "第一段介绍 $u_t = \\Delta u$。\n\n第二段给出能量估计。",
        }]
        xml_bytes = _rss_feed(
            articles,
            "zdd14990",
            "https://zdd14990.github.io/",
            "zdd'blog",
            site_author="zdd",
        )
        root = ElementTree.fromstring(xml_bytes)
        self.assertEqual(root.findtext("./channel/author"), "zdd")
        item = root.find("./channel/item")
        self.assertEqual(item.findtext("author"), "zdd")
        encoded = item.findtext("{http://purl.org/rss/1.0/modules/content/}encoded")
        self.assertIn("第一段介绍", encoded)
        self.assertIn("<p>", encoded)

        with TemporaryDirectory() as temporary:
            site_dir = Path(temporary)
            sitemap = site_dir / "sitemap.xml"
            sitemap.write_text(
                '<?xml version="1.0" encoding="UTF-8"?>\n'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                '  <url><loc>https://zdd14990.github.io/blog/pde/</loc></url>\n'
                '  <url><loc>https://zdd14990.github.io/404.html</loc></url>\n'
                '  <url><loc>https://zdd14990.github.io/404/</loc></url>\n'
                '</urlset>\n',
                encoding="utf-8",
            )
            removed = _exclude_sitemap_urls(site_dir, "https://zdd14990.github.io/", [])
            self.assertEqual(removed, 2)
            remaining = sitemap.read_text(encoding="utf-8")
            self.assertIn("/blog/pde/", remaining)
            self.assertNotIn("404", remaining)


if __name__ == "__main__":
    unittest.main()
