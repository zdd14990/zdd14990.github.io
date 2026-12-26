import unittest

from zdd_build.book_layout import apply_book_layout, chinese_number, split_chapter_title


ARTICLE = """<h1 id="chapter-03">第三章：内积空间</h1>
<h2 id="s1">1. 为什么要引入内积</h2>
<p>范数给出误差大小，但只凭范数未必能谈正交方向，我们还需要角度与投影这些几何工具。</p>
<h2 id="s2">2. 形式</h2>
<div id="def-1" class="admonition definition">
<p class="admonition-title">半双线性形式</p>
</div>
<div id="thm-1" class="admonition theorem">
<p class="admonition-title">推论</p>
</div>
<div id="thm-2" class="admonition theorem">
<p class="admonition-title">定理 3.4（Riesz）</p>
</div>
<details class="proof">
<summary>证明</summary><p>y</p></details>
<p><img alt="主轨迹" src="a.png" /></p>
"""


class BookLayoutTests(unittest.TestCase):
    def test_chinese_numbers(self):
        self.assertEqual([chinese_number(t) for t in ("三", "十", "十二", "二十", "7")], [3, 10, 12, 20, 7])
        self.assertEqual(split_chapter_title("第十二章：谱理论"), (12, "谱理论"))
        self.assertEqual(split_chapter_title("附录 A"), (None, "附录 A"))

    def test_opener_and_numbering(self):
        html, opener, numbers = apply_book_layout(ARTICLE, "ignored", preserve_numbers=False)
        self.assertEqual(opener["number"], 3)
        self.assertEqual(opener["title_html"], "内积空间")
        self.assertEqual(opener["anchor"], "chapter-03")
        self.assertTrue(opener["lead_html"].startswith("范数"))
        self.assertNotIn("<h1", html)
        self.assertNotIn("范数给出", html)
        self.assertIn('<span class="book-secnum">§ 02</span>形式', html)
        self.assertEqual(numbers, {"def-1": "定义 2.1", "thm-1": "推论 2.2", "thm-2": "定理 2.3"})
        self.assertIn('<span class="book-name">Riesz</span>', html)
        self.assertIn("<summary>证明</summary>", html)
        self.assertIn('<b>Fig. 1</b>主轨迹', html)

    def test_diagrams_take_no_figure_number(self):
        html, _, _ = apply_book_layout(
            '<p><img alt="交换图" src="../assets/x/diagrams/fig-01.svg" /></p>\n'
            '<p><img alt="轨迹" src="../assets/x/plot.png" /></p>', "随笔")
        self.assertIn('<p class="book-figure book-diagram"><img alt="交换图"', html)
        self.assertNotIn("</b>交换图", html)
        self.assertIn('<b>Fig. 1</b>轨迹', html)

    def test_unnumbered_sections_use_plain_counter(self):
        html, opener, numbers = apply_book_layout(
            '<h2 id="a">导言</h2>\n<div id="thm-1" class="admonition theorem">\n'
            '<p class="admonition-title">Banach</p>\n</div>', "随笔")
        self.assertIsNone(opener["number"])
        self.assertEqual(opener["title_html"], "随笔")
        self.assertEqual(numbers, {"thm-1": "定理 1"})
        self.assertNotIn("book-secnum", html)

    def test_dropcap_only_marks_long_plain_body_paragraphs(self):
        lead = "<p>" + "导语" * 20 + "。</p>\n"
        prose = "<p>" + "正文的叙述应当足够长才能容纳两行高的下沉首字而不在下方留下空白。" * 3 + "</p>"
        html, _, _ = apply_book_layout("<h1>第一章：导引</h1>\n" + lead + prose, "导引")
        self.assertIn('<p class="has-dropcap">', html)

        for non_dropcap in (
            "<p><strong>写在前面</strong><br />这一段有小标题和换行，不该拆开首字。</p>",
            "<p>短句引出公式：</p>",
            '<p><span class="arithmatex">\\(x\\)</span> ' + "以公式开头的长段落也不应当做首字下沉。" * 4 + "</p>",
        ):
            html, _, _ = apply_book_layout("<h1>第一章：导引</h1>\n" + lead + non_dropcap, "导引")
            self.assertNotIn("has-dropcap", html)

    def test_explicit_numbers_respected_by_default_without_skipping_auto_counter(self):
        html, _, numbers = apply_book_layout(ARTICLE, "ignored", preserve_numbers=True)
        self.assertEqual(numbers, {"def-1": "定义 2.1", "thm-1": "推论 2.2", "thm-2": "定理 3.4"})
        self.assertIn('<span class="book-label">定理 3.4</span><span class="book-name">Riesz</span>', html)

        mixed = (
            '<h2 id="s2">2. 形式</h2>\n'
            '<div id="thm-explicit" class="admonition theorem"><p class="admonition-title">定理 3.4（Riesz）</p></div>\n'
            '<div id="thm-auto" class="admonition theorem"><p class="admonition-title">自动编号定理</p></div>\n'
        )
        _, _, mixed_nums = apply_book_layout(mixed, "随笔", preserve_numbers=True)
        self.assertEqual(mixed_nums, {"thm-explicit": "定理 3.4", "thm-auto": "定理 2.1"})

    def test_numbered_h3_does_not_double_increment_section(self):
        sample = (
            '<h2 id="s1">1. 概述</h2>\n'
            '<h3 id="s1-1">1.1 预备</h3>\n'
            '<div id="def-1" class="admonition definition"><p class="admonition-title">空间</p></div>\n'
            '<h2 id="s2">2. 主结果</h2>\n'
            '<h3 id="s2-1">2.1 引理</h3>\n'
            '<h4 id="s2-1-1">2.1.1 辅助估计</h4>\n'
            '<div id="thm-a" class="admonition theorem"><p class="admonition-title">估计一</p></div>\n'
            '<div id="thm-b" class="admonition theorem"><p class="admonition-title">估计二</p></div>\n'
            '<h3 id="s2-2">2.2 备注</h3>\n'
            '<h4 id="sub-plain">(1) 原因分析</h4>\n'
            '<div id="rem-1" class="admonition remark"><p class="admonition-title">说明</p></div>\n'
            '<h3 id="s3-2">3.2 跨节子标题</h3>\n'
            '<h4 id="s3-2-1">3.2.1 子节</h4>\n'
            '<div id="thm-c" class="admonition theorem"><p class="admonition-title">跨节定理</p></div>\n'
            '<h2 id="s4">4. 总结</h2>\n'
            '<div id="thm-d" class="admonition theorem"><p class="admonition-title">收尾定理</p></div>\n'
        )
        _, _, numbers = apply_book_layout(sample, "测试", preserve_numbers=True)
        self.assertEqual(numbers["def-1"], "定义 1.1.1")
        self.assertEqual(numbers["thm-a"], "定理 2.1.1")
        self.assertEqual(numbers["thm-b"], "定理 2.1.2")
        self.assertEqual(numbers["rem-1"], "注 2.2.1")
        self.assertEqual(numbers["thm-c"], "定理 3.2.1")
        self.assertEqual(numbers["thm-d"], "定理 4.1")

    def test_unified_kinds_claim_remark_assumption_and_collary_alias(self):
        sample = (
            '<h2 id="s1">1. 补充类型</h2>\n'
            '<div id="clm-1" class="admonition claim"><p class="admonition-title">断言</p></div>\n'
            '<div id="rem-1" class="admonition remark"><p class="admonition-title">注 1.1（尺度分离）</p></div>\n'
            '<div id="asm-1" class="admonition assumption"><p class="admonition-title">Assumption</p></div>\n'
            '<div id="cor-1" class="admonition collary"><p class="admonition-title">Collary 1.5</p></div>\n'
        )
        html_zh, _, nums_zh = apply_book_layout(sample, "测试", lang="zh", preserve_numbers=True)
        self.assertEqual(nums_zh, {"clm-1": "断言 1.1", "rem-1": "注 1.1", "asm-1": "假设 1.2", "cor-1": "推论 1.5"})
        self.assertIn('<span class="book-label">注 1.1</span><span class="book-name">尺度分离</span>', html_zh)

        html_en, _, nums_en = apply_book_layout(sample, "Test", lang="en", preserve_numbers=True)
        self.assertEqual(nums_en, {"clm-1": "Claim 1.1", "rem-1": "Remark 1.1", "asm-1": "Assumption 1.2", "cor-1": "Corollary 1.5"})


if __name__ == "__main__":
    unittest.main()
