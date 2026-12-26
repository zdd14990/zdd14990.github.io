(function () {
  "use strict";
  var article = document.querySelector('.md-content__inner');
  var isArticle = document.body.classList.contains('article-layout');
  var media = document.getElementById('zdd-media-dialog');
  if (!article || !isArticle || !media) return;
  var dates = article.querySelector('.zdd-reading-dates');
  var title = article.querySelector('h1');
  if (dates && title) title.after(dates);
  document.querySelectorAll('.md-nav--secondary .md-ellipsis').forEach(function (label) {
    if (!label.title) label.title = label.textContent.trim();
  });
  var lastTrigger = null;

  function closeMedia() {
    if (typeof media.close === 'function' && media.open) media.close();
    else if (media.open) media.open = false;
  }

  media.querySelector('[data-reader-close]').addEventListener('click', closeMedia);
  media.addEventListener('click', function (event) {
    if (event.target !== media) return;
    var box = media.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) closeMedia();
  });
  media.addEventListener('close', function () {
    var trigger = lastTrigger;
    lastTrigger = null;
    if (trigger && trigger.isConnected && typeof trigger.focus === 'function') {
      trigger.focus({ preventScroll: true });
    }
  });

  function ensureTableButtonStyle() {
    if (document.getElementById('zdd-table-expand-style') || !document.head) return;
    var style = document.createElement('style');
    style.id = 'zdd-table-expand-style';
    style.textContent = [
      '.md-typeset__scrollwrap > .zdd-media-expand.zdd-media-expand--table {',
      '  position: absolute; top: 0.35rem; right: 0.35rem; margin: 0; z-index: 2;',
      '  background: var(--ed-paper, var(--md-default-bg-color));',
      '  border: 1px solid var(--ed-rule-strong, var(--zdd-surface-border));',
      '}',
      '.md-typeset__scrollwrap > .zdd-media-expand.zdd-media-expand--table[hidden] { display: none !important; }'
    ].join('\n');
    document.head.appendChild(style);
  }

  function expandButton(label) {
    ensureTableButtonStyle();
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'md-icon zdd-media-expand';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-controls', media.id || 'zdd-media-dialog');
    var tpl = document.getElementById('zdd-icon-expand');
    if (tpl && tpl.content) {
      var fragment = tpl.content.cloneNode(true);
      if (typeof fragment.querySelectorAll === 'function') {
        fragment.querySelectorAll('svg').forEach(function (svg) { svg.setAttribute('aria-hidden', 'true'); });
      }
      button.appendChild(fragment);
    }
    return button;
  }

  function ensureTableHead(table) {
    if (!table || !table.tHead) {
      var firstRow = table.querySelector && table.querySelector('tr');
      if (firstRow && firstRow.querySelector && firstRow.querySelector('th') && table.insertBefore) {
        var thead = document.createElement('thead');
        table.insertBefore(thead, firstRow.parentNode);
        thead.appendChild(firstRow);
      }
    }
    if (table.caption && table.caption.textContent && !table.getAttribute('aria-label')) {
      table.setAttribute('aria-label', table.caption.textContent.trim());
    }
  }

  function openMedia(node, heading, download, trigger) {
    var viewport = media.querySelector('.zdd-media-viewport');
    viewport.replaceChildren();
    var clone = node.cloneNode(true);
    if (node.tagName === 'TABLE') {
      ensureTableHead(clone);
      clone.style.minWidth = Math.max(640, node.scrollWidth) + 'px';
    }
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach(function (element) { element.removeAttribute('id'); });
    viewport.appendChild(clone);
    media.querySelector('strong').textContent = heading || '查看图表';
    var link = media.querySelector('[data-media-download]');
    if (link) {
      link.hidden = !download;
      if (download) link.href = download;
      else link.removeAttribute('href');
    }
    lastTrigger = trigger || document.activeElement;
    if (typeof media.showModal === 'function') media.showModal();
    else media.setAttribute('open', '');
    if (typeof viewport.focus === 'function') viewport.focus({ preventScroll: true });
  }

  function enhanceMedia() {
    if (!isArticle) return;
    article.querySelectorAll('img:not(.twemoji)').forEach(function (img) {
      if (img.closest('a') || img.dataset.readingEnhanced) return;
      if (!img.complete) { img.addEventListener('load', enhanceMedia, {once: true}); return; }
      if (img.naturalWidth < 150 && img.clientWidth < 150) return;
      img.dataset.readingEnhanced = 'true';
      if (img.naturalWidth >= 1000 && img.parentElement.classList.contains('book-figure')) img.parentElement.classList.add('is-wide');
      var button = expandButton('放大图示');
      img.insertAdjacentElement('afterend', button);
      button.addEventListener('click', function () { openMedia(img, img.alt || '图示', img.currentSrc || img.src, button); });
    });
    article.querySelectorAll('table').forEach(function (table) {
      if (table.dataset.readingEnhanced) return;
      table.dataset.readingEnhanced = 'true';
      ensureTableHead(table);
      var wrap = table.closest('.md-typeset__scrollwrap');
      if (!wrap) {
        wrap = document.createElement('div');
        wrap.className = 'md-typeset__scrollwrap';
        if (table.hasAttribute('data-zdd-lang')) {
          wrap.setAttribute('data-zdd-lang', table.getAttribute('data-zdd-lang'));
        }
        var innerWrap = document.createElement('div');
        innerWrap.className = 'md-typeset__table';
        table.parentNode.insertBefore(wrap, table);
        wrap.appendChild(innerWrap);
        innerWrap.appendChild(table);
      }
      if (!wrap.style.position) wrap.style.position = 'relative';
      var button = expandButton('展开表格');
      button.classList.add('zdd-media-expand--table');
      wrap.insertBefore(button, wrap.firstChild);
      function check() {
        var containerW = wrap.clientWidth > 0 ? wrap.clientWidth : article.clientWidth;
        var isWide = table.scrollWidth > containerW + 2;
        button.hidden = !isWide;
        wrap.classList.toggle('is-table-overflow', isWide);
        if (isWide) table.setAttribute('data-zdd-wide', '');
        else table.removeAttribute('data-zdd-wide');
      }
      if (typeof ResizeObserver === 'function') {
        var observer = new ResizeObserver(check);
        observer.observe(wrap);
        observer.observe(table);
      }
      check();
      var captionTitle = table.caption && table.caption.textContent ? table.caption.textContent.trim() : '表格';
      button.addEventListener('click', function () { openMedia(table, captionTitle, '', button); });
    });
  }
  window.zddEnhanceMedia = enhanceMedia;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhanceMedia);
  else enhanceMedia();
})();
