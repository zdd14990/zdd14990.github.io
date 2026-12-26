import hashlib
import json
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from scripts.check_site import check_site, local_target


class SiteChecksTests(unittest.TestCase):
    def fixture(self, root, anchor='details'):
        article = root / 'blog/one/index.html'
        article.parent.mkdir(parents=True)
        posting = {'@type': 'BlogPosting', 'headline': 'One', 'url': 'https://zdd14990.github.io/blog/one/',
                   'datePublished': '2026-09-01', 'keywords': ['math'], 'image': 'https://example.test/cover.jpg'}
        article.write_text('<link rel="canonical" href="https://zdd14990.github.io/blog/one/">'
                           '<meta name="description" content="Content"><meta property="og:description" content="Content">'
                           '<meta property="og:url" content="https://zdd14990.github.io/blog/one/">'
                           '<meta property="og:image" content="https://example.test/cover.jpg">'
                           '<meta name="twitter:image" content="https://example.test/cover.jpg">'
                           f'<script type="application/ld+json">{json.dumps(posting)}</script>'
                           '<h2 id="details">Details</h2>', encoding='utf-8')
        assets = root / 'assets'
        assets.mkdir()
        documents = [{'id': 'one', 'type': 'post', 'visibility': 'public', 'title': 'One', 'url': '/blog/one/', 'date': '2026-09-01', 'tags': ['math']}]
        passages = [{'id': 'one:0', 'documentId': 'one', 'url': f'/blog/one/#{anchor}', 'location': {'anchor': anchor}}]
        payload = json.dumps({'documents': documents, 'passages': passages}, ensure_ascii=False, sort_keys=True, separators=(',', ':'))
        checksum = hashlib.sha256(payload.encode()).hexdigest()
        index = {'scope': 'public', 'version': 2, 'documents': documents, 'passages': passages, 'contentHash': checksum, 'documentCount': 1, 'passageCount': 1}
        (assets / 'zdd-public-search-index.json').write_text(json.dumps(index), encoding='utf-8')
        (assets / 'zdd-content-catalog.json').write_text(json.dumps({'scope': 'public', 'version': 1, 'documents': documents, 'contentHash': checksum}), encoding='utf-8')
        return article

    def test_valid_site_and_missing_search_anchor(self):
        for anchor, succeeds in [('details', True), ('missing', False)]:
            with TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.fixture(root, anchor)
                if succeeds:
                    self.assertEqual(check_site(root)['documents'], 1)
                else:
                    with self.assertRaisesRegex(ValueError, 'missing anchor'):
                        check_site(root)

    def test_private_output_and_missing_assets_are_rejected(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            article = self.fixture(root)
            with article.open('a', encoding='utf-8') as target:
                target.write('<script src="../../javascripts/missing.js"></script>')
            (root / 'private-search-index.json').write_text('{}', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'Private data was published'):
                check_site(root)
            with self.assertRaisesRegex(ValueError, 'missing.js'):
                check_site(root)

    def test_version_mismatch_and_seo_inconsistency_are_rejected(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            article = self.fixture(root)
            catalog_path = root / 'assets/zdd-content-catalog.json'
            catalog = json.loads(catalog_path.read_text(encoding='utf-8'))
            catalog['contentHash'] = 'older'
            catalog_path.write_text(json.dumps(catalog), encoding='utf-8')
            article.write_text(article.read_text(encoding='utf-8').replace('"headline": "One"', '"headline": "Different"'), encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'versions do not match'):
                check_site(root)
            with self.assertRaisesRegex(ValueError, 'structured title differs'):
                check_site(root)

    def test_relative_links_subpaths_and_escaped_paths(self):
        root = Path('.artifacts/site-check-fixture').resolve()
        self.assertEqual(local_target(root, 'blog/one/index.html', '../../assets/image.png', 'https://example.test/notebook/')[0], root / 'assets/image.png')
        self.assertIsNone(local_target(root, 'index.html', 'https://elsewhere.test/', 'https://example.test/'))
        with self.assertRaises(ValueError):
            local_target(root, 'index.html', '/%2e%2e/private.json', 'https://example.test/')

    def test_inconsistent_sharing_images_are_rejected(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            article = self.fixture(root)
            article.write_text(article.read_text(encoding='utf-8').replace('"image": "https://example.test/cover.jpg"',
                                                                       '"image": "https://example.test/other.jpg"'), encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'sharing images'):
                check_site(root)

    def test_forbidden_artifact_extensions_are_rejected(self):
        for ext in ('.bak', '.aux', '.log', '.tmp', '.swp'):
            with self.subTest(ext=ext), TemporaryDirectory() as temporary:
                root = Path(temporary)
                self.fixture(root)
                (root / f'leftover{ext}').write_text('junk', encoding='utf-8')
                with self.assertRaisesRegex(ValueError, 'Forbidden temporary or build artifact'):
                    check_site(root)

    def test_404_in_sitemap_and_invalid_feed_are_rejected(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            self.fixture(root)
            (root / 'sitemap.xml').write_text(
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                '<url><loc>https://zdd14990.github.io/404.html</loc></url></urlset>',
                encoding='utf-8',
            )
            (root / 'feed.xml').write_text('<rss><broken>', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, '404 page is present in the sitemap'):
                check_site(root)
            (root / 'sitemap.xml').write_text(
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                '<url><loc>https://zdd14990.github.io/blog/one/</loc></url></urlset>',
                encoding='utf-8',
            )
            with self.assertRaisesRegex(ValueError, 'feed.xml is not valid XML'):
                check_site(root)
            (root / 'feed.xml').write_text(
                '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>z</title></channel></rss>',
                encoding='utf-8',
            )
            self.assertEqual(check_site(root)['documents'], 1)

    def test_duplicate_ids_and_broken_body_links_are_rejected(self):
        with TemporaryDirectory() as temporary:
            root = Path(temporary)
            article = self.fixture(root)
            original = article.read_text(encoding='utf-8')
            # Valid external / mailto / javascript / #top links must pass.
            article.write_text(
                original + '<body><a href="https://elsewhere.test/x#y">ext</a>'
                           '<a href="mailto:test@example.com">mail</a>'
                           '<a href="javascript:void(0)">js</a>'
                           '<a href="#top">top</a>'
                           '<a href="#details">ok</a></body>',
                encoding='utf-8',
            )
            self.assertEqual(check_site(root)['documents'], 1)

            # Missing in-page anchor in body must fail.
            article.write_text(original + '<body><a href="#does-not-exist">bad</a></body>', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'missing anchor #does-not-exist'):
                check_site(root)

            # Missing target page in body must fail.
            article.write_text(original + '<body><a href="../missing-post/">bad</a></body>', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'missing target'):
                check_site(root)

            # Duplicate id must fail.
            article.write_text(original + '<div id="details">dup</div>', encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'duplicate id'):
                check_site(root)


if __name__ == '__main__':
    unittest.main()
