(function () {
  var root = document.documentElement;
  try { var theme = localStorage.getItem('pearls-theme'); if (theme) root.dataset.theme = theme; } catch (e) {}
  var toggle = document.getElementById('theme');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      try { localStorage.setItem('pearls-theme', root.dataset.theme); } catch (e) {}
    });
  }

  var cat = document.querySelector('main.catalog');
  if (cat) initCatalog(cat);
  initSelection();
  initQr();

  var main = document.querySelector('main[data-mode]');
  if (!main) return;
  var buttons = document.querySelectorAll('.segmented button');
  function setMode(mode) {
    main.dataset.mode = mode;
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
    try { localStorage.setItem('pearls-mode', mode); } catch (e) {}
  }
  buttons.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
  try { var saved = localStorage.getItem('pearls-mode'); if (saved) setMode(saved); } catch (e) {}
  initCopy();

  function initCopy() {
    var copyIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';
    var doneIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';
    var poet = poetNames();

    function colText(article, col) {
      var t = titles(article);
      var link = '\n\n' + poemUrl(article);
      if (col.classList.contains('col-en')) {
        return (t.en || t.ru) + '\n' + poet.en + '\n\n' + verseText(col) + link;
      }
      var credit = col.querySelector('.credit');
      return t.ru + '\n' + poet.ru + '\n\n' + verseText(col) + (credit ? '\n\n' + credit.textContent.trim() : '') + link;
    }

    document.querySelectorAll('article.poem .col').forEach(function (col) {
      var article = col.closest('article.poem');
      var label = col.querySelector('.label');
      if (!label || !col.querySelector('.verse')) return;
      var name = col.classList.contains('col-en') ? 'Скопировать оригинал' : 'Скопировать перевод';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'poem-copy';
      btn.setAttribute('aria-label', name);
      btn.innerHTML = copyIcon;
      btn.addEventListener('click', function () {
        copy(colText(article, col)).then(function () {
          btn.innerHTML = doneIcon;
          btn.classList.add('done');
          btn.setAttribute('aria-label', 'Скопировано');
          setTimeout(function () {
            btn.innerHTML = copyIcon;
            btn.classList.remove('done');
            btn.setAttribute('aria-label', name);
          }, 1600);
        });
      });
      label.appendChild(btn);
    });
  }

  function verseText(col) {
    var stanzas = col.querySelectorAll('.verse .stanza');
    var parts = stanzas.length ? Array.prototype.map.call(stanzas, function (p) { return p.textContent.trim(); }) : [col.querySelector('.verse').textContent.trim()];
    return parts.join('\n\n');
  }
  // Pages that collect one poet's poems under another heading name the poet on <main>.
  function poetNames() {
    var main = document.querySelector('main[data-mode]');
    var h1 = document.querySelector('h1');
    var alt = h1 && h1.nextElementSibling && h1.nextElementSibling.classList.contains('alt') ? h1.nextElementSibling : null;
    var ru = main && main.dataset.poetRu || (h1 ? h1.textContent.trim() : '');
    return { ru: ru, en: main && main.dataset.poetEn || (alt ? alt.textContent.trim() : ru) };
  }
  // On a sonnet page the heading names the translator; the title and the original live in data attributes.
  function titles(article) {
    var h2 = article.querySelector('.poem-head h2');
    var enTitle = article.querySelector('.poem-head .en-title');
    return {
      ru: article.dataset.title || (h2 ? headingText(h2) : ''),
      en: article.dataset.enTitle || (enTitle ? enTitle.textContent.trim() : '')
    };
  }
  function originalCol(article) {
    var src = article.dataset.en ? document.getElementById(article.dataset.en) : article;
    return src && src.querySelector('.col-en');
  }
  function headingText(h2) {
    var c = h2.cloneNode(true);
    c.querySelectorAll('a, button').forEach(function (n) { n.remove(); });
    return c.textContent.trim();
  }
  function copy(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(); } catch (e) { reject(e); }
      ta.remove();
    });
  }
  function siteBase() {
    var local = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|\[::1\])/.test(location.hostname);
    return local ? 'https://jfeldman777.github.io/poetry_pearls/design/' : new URL('./', location.href).href;
  }
  function pageFile() {
    var file = decodeURIComponent(location.pathname.split('/').pop() || '');
    if (!file || file === 'index.html' || file === 'index') return 'index.html';
    if (!/\.[a-z0-9]+$/i.test(file)) file += '.html';
    return file;
  }
  function poemUrl(article) {
    return siteBase() + pageFile() + '#' + encodeURIComponent(article.id);
  }
  function initQr() {
    var tools = document.querySelector('.site-header .tools');
    if (!tools) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.textContent = 'QR';
    btn.title = 'QR-код сайта';
    tools.insertBefore(btn, tools.firstChild);
    btn.addEventListener('click', function () {
      var show = function () {
        var site = siteBase();
        var file = pageFile();
        var targets = [{ label: 'Сайт', url: site }];
        if (file && file !== 'index.html') targets.push({ label: 'Эта страница', url: site + file + location.hash });
        window.QR.show('Жемчужины английской поэзии', targets);
      };
      if (window.QR) return show();
      var s = document.createElement('script');
      s.src = 'qr.js?v=2';
      s.onload = show;
      document.head.appendChild(s);
    });
  }
  function plural(n, one, few, many) {
    var m10 = n % 10, m100 = n % 100;
    return n + ' ' + (m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many);
  }

  // Selection: poems are stored with their texts, so the selection page needs no other data.
  function initSelection() {
    var KEY = 'pearls-selection';
    var SITE = 'Жемчужины английской поэзии';
    var page = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
    var picks = [];
    var selPage = document.querySelector('main.selection');
    var listEl, modeButtons, titleInput;
    var showEl, showStage, showPrev, showNext, showExit;
    var showSlides = [];
    var showAt = 0;
    var showOpen = false;
    var showGen = 0;
    var showMode = 1;
    var showOrder = '';
    var showTouchX = 0;
    var showTouchY = 0;

    function load() {
      try { var v = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(v) ? v : []; } catch (e) { return []; }
    }
    function writeLocal(list) {
      try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { alert('Не удалось сохранить подборку: ' + e.message); }
    }
    var selectionSync = null;
    if (window.PoemVoice && PoemVoice.syncSelection) {
      selectionSync = PoemVoice.syncSelection('pearls', {
        loadLocal: load,
        key: function (it) { return it.page + '#' + it.slug; },
        saveLocal: function (items) {
          var list = (Array.isArray(items) ? items : []).filter(function (it) {
            return it && typeof it.page === 'string' && typeof it.slug === 'string';
          });
          try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {}
        },
        onChange: function () { refresh(load()); refreshStoredTexts(); },
      });
    }
    function save(list) {
      writeLocal(list);
      refresh(list);
      if (selectionSync) selectionSync.note(list);
    }
    function keyOf(item) { return item.page + '#' + item.slug; }
    // Подборка хранит текст на момент добавления. Если страница стихотворения потом
    // получила пропавшую первую строку, старая запись иначе так и остаётся без неё.
    function refreshStoredTexts() {
      if (!selPage) return Promise.resolve();
      var list = load();
      if (!list.length) return Promise.resolve();
      var pages = [];
      var seen = {};
      list.forEach(function (it) {
        if (it.page && !seen[it.page]) { seen[it.page] = true; pages.push(it.page); }
      });
      var docs = {};
      return Promise.all(pages.map(function (name) {
        return fetch(name, { cache: 'no-store' }).then(function (res) {
          if (!res.ok) throw new Error();
          return res.text();
        }).then(function (html) {
          docs[name] = new DOMParser().parseFromString(html, 'text/html');
        }).catch(function () {});
      })).then(function () {
        var current = load();
        var changed = false;
        current.forEach(function (it) {
          var doc = docs[it.page];
          if (!doc) return;
          var article = doc.getElementById(it.slug);
          if (!article || !article.querySelector('.verse')) return;
          var ruCol = article.querySelector('.col-ru');
          var src = article.getAttribute('data-en') ? doc.getElementById(article.getAttribute('data-en')) : article;
          var enCol = src ? src.querySelector('.col-en') : null;
          if (ruCol && ruCol.querySelector('.verse')) {
            var ru = verseText(ruCol);
            if (ru && ru !== it.ru) { it.ru = ru; changed = true; }
          }
          if (enCol && enCol.querySelector('.verse')) {
            var en = verseText(enCol);
            if (en && en !== it.en) { it.en = en; changed = true; }
          }
          var creditEl = ruCol && ruCol.querySelector('.credit');
          if (creditEl) {
            var credit = creditEl.textContent.trim();
            if (credit !== (it.credit || '')) { it.credit = credit; changed = true; }
          }
        });
        if (!changed) return;
        writeLocal(current);
        refresh(current);
      });
    }
    function refresh(list) {
      document.querySelectorAll('.nav a[href="selection.html"]').forEach(function (a) {
        var badge = a.querySelector('.nav-count');
        if (!list.length) { if (badge) badge.remove(); return; }
        if (!badge) { badge = document.createElement('span'); badge.className = 'nav-count'; a.appendChild(badge); }
        badge.textContent = list.length;
      });
      var keys = list.map(keyOf);
      picks.forEach(function (p) { paintPick(p.btn, keys.indexOf(p.key) >= 0); });
      if (selPage) {
        var order = keys.join('\n');
        if (showOpen && showOrder && order !== showOrder) stopShow();
        showOrder = order;
        renderPage(list);
      }
    }

    function paintPick(btn, on) {
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? '✓ В подборке' : '+ В подборку';
      btn.title = on ? 'Убрать из подборки' : 'Добавить в подборку';
    }
    function capture(article) {
      var poet = poetNames();
      var t = titles(article);
      var ruCol = article.querySelector('.col-ru');
      var enCol = originalCol(article);
      var credit = ruCol && ruCol.querySelector('.credit');
      var ru = ruCol && ruCol.querySelector('.verse') ? verseText(ruCol) : '';
      var en = enCol && enCol.querySelector('.verse') ? verseText(enCol) : '';
      return {
        page: page,
        slug: article.id,
        poetRu: poet.ru,
        poetEn: poet.en,
        titleRu: ru ? t.ru : '',
        titleEn: t.en || (en ? t.ru : ''),
        ru: ru,
        en: en,
        credit: credit ? credit.textContent.trim() : ''
      };
    }
    document.querySelectorAll('main[data-mode] article.poem[id]').forEach(function (article) {
      var head = article.querySelector('.poem-head');
      if (!head || !article.querySelector('.verse')) return;
      var pick = { key: page + '#' + article.id, btn: document.createElement('button') };
      pick.btn.type = 'button';
      pick.btn.className = 'poem-pick';
      pick.btn.addEventListener('click', function () {
        var list = load();
        var keys = list.map(keyOf);
        var i = keys.indexOf(pick.key);
        if (i >= 0) list.splice(i, 1); else list.push(capture(article));
        save(list);
      });
      head.appendChild(pick.btn);
      picks.push(pick);

      var linkBtn = document.createElement('button');
      linkBtn.type = 'button';
      linkBtn.className = 'poem-link';
      linkBtn.textContent = 'Скопировать ссылку';
      linkBtn.title = 'Ссылка откроет это стихотворение';
      linkBtn.addEventListener('click', function () {
        copy(poemUrl(article)).then(function () {
          linkBtn.textContent = 'Ссылка скопирована';
          setTimeout(function () { linkBtn.textContent = 'Скопировать ссылку'; }, 1600);
        });
      });
      head.appendChild(linkBtn);
      if (window.PoemVoice) head.insertAdjacentElement('afterend', PoemVoice.bar(pick.key));
      if (window.PoemArt) {
        var anchor = head.nextElementSibling && head.nextElementSibling.classList.contains('voice-bar') ? head.nextElementSibling : head;
        anchor.insertAdjacentElement('afterend', PoemArt.mount('pearls', pick.key));
      }
    });
    if (window.PoemVoice) {
      document.querySelectorAll('ol.toc a[href^="#"]').forEach(function (a) {
        var slug = decodeURIComponent(a.getAttribute('href').slice(1));
        var article = document.getElementById(slug);
        if (!article || !article.classList.contains('poem') || !article.querySelector('.verse')) return;
        if (a.parentNode.querySelector('.voice-slot')) return;
        var slot = document.createElement('span');
        slot.className = 'voice-slot';
        a.insertAdjacentElement('afterend', slot);
        slot.appendChild(PoemVoice.play(page + '#' + slug));
      });
    }

    var folded = {};
    var OP_ICON = {
      exclude: 'M6 6l12 12M18 6L6 18',
      up: 'M12 19V5M6 12l6-6 6 6',
      down: 'M12 5v14M6 12l6 6 6-6'
    };

    if (selPage) {
      initPage();
      var syncStatus = document.createElement('p');
      syncStatus.className = 'muted';
      var takeBtn = document.createElement('button');
      takeBtn.type = 'button';
      takeBtn.className = 'chip sel-take';
      takeBtn.textContent = 'Взять подборку с сервера';
      takeBtn.addEventListener('click', function () { if (selectionSync) selectionSync.take(); });
      var syncBtn = document.createElement('button');
      syncBtn.type = 'button';
      syncBtn.className = 'chip sel-upload';
      syncBtn.hidden = true;
      syncBtn.textContent = 'Выгрузить подборку на сервер';
      syncBtn.addEventListener('click', function () { if (selectionSync) selectionSync.upload(); });
      var wrap = selPage.querySelector('.wrap');
      if (wrap) wrap.insertBefore(syncStatus, wrap.firstChild);
      if (wrap) wrap.insertBefore(syncBtn, wrap.firstChild);
      if (wrap) wrap.insertBefore(takeBtn, wrap.firstChild);
      if (selectionSync) {
        selectionSync.setStatus(function (text) { syncStatus.textContent = text || ''; });
        selectionSync.bind(syncBtn);
      }
    }
    refresh(load());
    refreshStoredTexts();
    if (selectionSync) selectionSync.pull();
    window.addEventListener('storage', function (e) { if (e.key === KEY) { refresh(load()); refreshStoredTexts(); } });

    function initPage() {
      listEl = selPage.querySelector('.sel-list');
      modeButtons = selPage.querySelectorAll('.sel-mode button');
      titleInput = selPage.querySelector('.sel-title');
      var mode = 'both';
      try {
        mode = localStorage.getItem('pearls-sel-mode') || mode;
        titleInput.value = localStorage.getItem('pearls-sel-title') || titleInput.value;
      } catch (e) {}
      function setMode(m) {
        mode = m;
        selPage.dataset.selMode = m;
        modeButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === m)); });
        try { localStorage.setItem('pearls-sel-mode', m); } catch (e) {}
        if (listEl) renderPage(load());
      }
      setMode(mode);
      modeButtons.forEach(function (b) { b.addEventListener('click', function () { setMode(b.dataset.mode); }); });
      titleInput.addEventListener('input', function () {
        try { localStorage.setItem('pearls-sel-title', titleInput.value); } catch (e) {}
      });

      selPage.querySelectorAll('[data-sort]').forEach(function (b) {
        b.addEventListener('click', function () {
          var list = load();
          var name = function (it) { return it.titleRu || it.titleEn; };
          if (b.dataset.sort === 'reverse') list.reverse();
          else if (b.dataset.sort === 'title') list.sort(function (a, c) { return name(a).localeCompare(name(c), 'ru'); });
          else list.sort(function (a, c) { return a.poetRu.localeCompare(c.poetRu, 'ru') || name(a).localeCompare(name(c), 'ru'); });
          save(list);
        });
      });

      var dragFrom = null;
      function clearMarks() {
        listEl.querySelectorAll('.drop-target, .dragging').forEach(function (li) { li.classList.remove('drop-target', 'dragging'); });
      }
      listEl.addEventListener('dragstart', function (e) {
        var li = e.target.closest('li');
        if (!li) return;
        dragFrom = +li.dataset.pos;
        li.classList.add('dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', li.dataset.pos);
      });
      listEl.addEventListener('dragover', function (e) {
        var li = e.target.closest('li');
        if (dragFrom === null || !li) return;
        e.preventDefault();
        listEl.querySelectorAll('.drop-target').forEach(function (x) { x.classList.remove('drop-target'); });
        li.classList.add('drop-target');
      });
      listEl.addEventListener('drop', function (e) {
        var li = e.target.closest('li');
        if (dragFrom === null || !li) return;
        e.preventDefault();
        move(dragFrom, +li.dataset.pos);
        dragFrom = null;
      });
      listEl.addEventListener('dragend', function () { dragFrom = null; clearMarks(); });

      function current() {
        return { title: titleInput.value.trim() || 'Подборка стихов', poems: feedPoems(load(), mode) };
      }
      function file() {
        var c = current();
        var name = c.title.replace(/[\\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() + '.docx';
        return new File([window.PearlsDocx.build(c.poems, { title: c.title, site: SITE })], name, { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
      }
      function download(f) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(f);
        a.download = f.name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
      }
      selPage.querySelector('.sel-download').addEventListener('click', function () { download(file()); });

      var share = selPage.querySelector('.sel-share');
      var canShare = false;
      try {
        canShare = !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'test.docx', { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' })] }));
      } catch (e) {}
      share.hidden = !canShare;
      share.addEventListener('click', function () {
        var f = file();
        navigator.share({ files: [f], title: current().title, text: current().title + ' — ' + SITE }).catch(function (e) {
          if (e.name !== 'AbortError') download(f);
        });
      });

      var copyBtn = selPage.querySelector('.sel-copy');
      var copyLabel = copyBtn.textContent;
      copyBtn.addEventListener('click', function () {
        var c = current();
        copy(feedText(c.poems, c.title)).then(function () {
          copyBtn.textContent = 'Скопировано';
          setTimeout(function () { copyBtn.textContent = copyLabel; }, 1600);
        });
      });

      selPage.querySelector('.sel-clear').addEventListener('click', function () {
        if (confirm('Убрать все стихотворения из подборки?')) save([]);
      });

      var showBtn = selPage.querySelector('.sel-slideshow');
      if (showBtn) showBtn.addEventListener('click', function () { startShow(1); });
      var showBtn2 = selPage.querySelector('.sel-slideshow-2');
      if (showBtn2) showBtn2.addEventListener('click', function () { startShow(2); });
    }

    function imagesFor(it) {
      var key = it.page + '#' + it.slug;
      if (!window.PoemArt || !PoemArt.images) return Promise.resolve([]);
      return PoemArt.images('pearls', key).then(function (urls) {
        return Array.isArray(urls) ? urls : [];
      }).catch(function () { return []; });
    }

    function ensureShow() {
      if (showEl) return;
      showEl = document.createElement('div');
      showEl.className = 'sel-show';
      showEl.hidden = true;
      showEl.tabIndex = -1;
      showEl.setAttribute('role', 'dialog');
      showEl.setAttribute('aria-modal', 'true');
      showEl.setAttribute('aria-label', 'Слайд-шоу');
      showStage = document.createElement('div');
      showStage.className = 'sel-show-stage';
      var bar = document.createElement('div');
      bar.className = 'sel-show-bar';
      showPrev = document.createElement('button');
      showPrev.type = 'button';
      showPrev.textContent = 'Назад';
      showNext = document.createElement('button');
      showNext.type = 'button';
      showNext.textContent = 'Далее';
      showExit = document.createElement('button');
      showExit.type = 'button';
      showExit.className = 'sel-show-exit';
      showExit.textContent = 'Выйти';
      showPrev.addEventListener('click', function () { stepShow(-1); });
      showNext.addEventListener('click', function () { stepShow(1); });
      showExit.addEventListener('click', stopShow);
      bar.appendChild(showPrev);
      bar.appendChild(showNext);
      bar.appendChild(showExit);
      showEl.appendChild(showStage);
      showEl.appendChild(bar);
      document.body.appendChild(showEl);
      document.addEventListener('keydown', onShowKey);
      showStage.addEventListener('touchstart', function (e) {
        if (!e.changedTouches[0]) return;
        showTouchX = e.changedTouches[0].clientX;
        showTouchY = e.changedTouches[0].clientY;
      }, { passive: true });
      showStage.addEventListener('touchend', function (e) {
        var t = e.changedTouches[0];
        if (!t) return;
        var dx = t.clientX - showTouchX;
        var dy = t.clientY - showTouchY;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
        if (dx < 0) stepShow(1);
        else stepShow(-1);
      }, { passive: true });
    }

    function onShowKey(e) {
      if (!showOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        stopShow();
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        stepShow(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        stepShow(-1);
      }
    }

    function poemAuthor(it) {
      return it.poetEn || it.poetRu || '';
    }
    function poemCaption(it, n) {
      var title = n + '. ' + (it.titleRu || it.titleEn || '');
      var author = poemAuthor(it);
      return author ? title + ' · ' + author : title;
    }
    function fillShowLabel(el, it, n) {
      el.textContent = '';
      var head = document.createElement('span');
      head.className = 'sel-show-label-title';
      head.textContent = n + '. ' + (it.titleRu || it.titleEn || '');
      el.appendChild(head);
      var author = poemAuthor(it);
      if (author) {
        var sub = document.createElement('span');
        sub.className = 'sel-show-label-author';
        sub.textContent = author;
        el.appendChild(sub);
      }
    }

    function startShow(mode) {
      ensureShow();
      showMode = mode === 2 ? 2 : 1;
      showEl.setAttribute('aria-label', showMode === 2 ? 'Слайд-шоу 2' : 'Слайд-шоу');
      var my = ++showGen;
      refreshStoredTexts().then(function () {
        if (my !== showGen) return;
        var list = load();
        if (!list.length) return;
        return Promise.all(list.map(function (it, i) {
          return imagesFor(it).then(function (urls) { return { item: it, urls: urls, n: i + 1 }; });
        })).then(function (rows) {
          if (my !== showGen) return;
          showSlides = [];
          rows.forEach(function (row) {
            if (showMode === 2) {
              if (!row.urls.length) {
                showSlides.push({ type: 'title', item: row.item, n: row.n });
                return;
              }
              row.urls.forEach(function (src) {
                showSlides.push({ type: 'image', src: src, item: row.item, n: row.n });
              });
              return;
            }
            showSlides.push({ type: 'poem', item: row.item });
            row.urls.forEach(function (src) {
              showSlides.push({ type: 'image', src: src, item: row.item });
            });
          });
          if (!showSlides.length) return;
          showAt = 0;
          showOpen = true;
          document.documentElement.classList.add('sel-show-open');
          showEl.hidden = false;
          paintShow();
          try { showEl.focus({ preventScroll: true }); } catch (e) { try { showEl.focus(); } catch (e2) {} }
        });
      });
    }

    function stopShow() {
      showGen++;
      showOpen = false;
      showSlides = [];
      showAt = 0;
      document.documentElement.classList.remove('sel-show-open');
      if (showEl) {
        showEl.hidden = true;
        if (showStage) showStage.textContent = '';
      }
    }

    function stepShow(delta) {
      if (!showOpen) return;
      var next = showAt + delta;
      if (next < 0 || next >= showSlides.length) return;
      showAt = next;
      paintShow();
    }

    function paintShow() {
      var slide = showSlides[showAt];
      if (!slide || !showStage) return;
      showStage.textContent = '';
      showEl.classList.toggle('is-art', slide.type === 'image');
      showEl.classList.toggle('is-title', slide.type === 'title');
      if (slide.type === 'title') {
        var titleOnly = document.createElement('div');
        titleOnly.className = 'sel-show-title';
        fillShowLabel(titleOnly, slide.item, slide.n);
        showStage.appendChild(titleOnly);
      } else if (slide.type === 'image') {
        var img = document.createElement('img');
        img.src = slide.src;
        img.alt = showMode === 2 ? poemCaption(slide.item, slide.n) : 'Иллюстрация';
        if (showMode === 2) {
          var art = document.createElement('div');
          art.className = 'sel-show-art';
          var cap = document.createElement('p');
          cap.className = 'sel-show-caption';
          fillShowLabel(cap, slide.item, slide.n);
          art.appendChild(img);
          art.appendChild(cap);
          showStage.appendChild(art);
        } else {
          showStage.appendChild(img);
        }
      } else {
        var it = slide.item;
        var box = document.createElement('div');
        box.className = 'sel-show-poem';
        var h = document.createElement('h2');
        h.textContent = it.titleRu || it.titleEn;
        var sub = document.createElement('p');
        sub.className = 'sub';
        sub.textContent = it.poetRu + (it.titleRu && it.titleEn && it.titleEn !== it.titleRu ? ' · ' + it.titleEn : '');
        box.appendChild(h);
        box.appendChild(sub);
        var parts = shownParts(it);
        parts.forEach(function (part) {
          var block = document.createElement('div');
          block.className = 'block';
          if (parts.length > 1) {
            var lang = document.createElement('p');
            lang.className = 'lang';
            lang.textContent = part.label;
            block.appendChild(lang);
          }
          var verse = document.createElement('div');
          verse.className = 'verse' + (part.en ? ' en' : '');
          part.text.split(/\n{2,}/).forEach(function (stanza) {
            var p = document.createElement('p');
            p.className = 'stanza';
            p.textContent = stanza.trim();
            verse.appendChild(p);
          });
          block.appendChild(verse);
          if (part.credit) {
            var credit = document.createElement('p');
            credit.className = 'credit';
            credit.textContent = part.credit;
            block.appendChild(credit);
          }
          box.appendChild(block);
        });
        showStage.appendChild(box);
      }
      showPrev.disabled = showAt === 0;
      showNext.disabled = showAt >= showSlides.length - 1;
      showStage.scrollTop = 0;
    }

    function move(from, to) {
      var list = load();
      if (to < 0 || to >= list.length || from === to) return;
      list.splice(to, 0, list.splice(from, 1)[0]);
      save(list);
    }

    function opButton(kind, label, disabled, onClick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'sel-op';
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + OP_ICON[kind] + '"/></svg>';
      b.title = label;
      b.setAttribute('aria-label', label);
      b.disabled = disabled;
      b.addEventListener('click', onClick);
      return b;
    }
    function appendOps(parent, i, total) {
      parent.appendChild(opButton('exclude', 'Исключить', false, function () {
        var l = load();
        l.splice(i, 1);
        save(l);
      }));
      parent.appendChild(opButton('up', 'Вверх', i === 0, function () { move(i, i - 1); }));
      parent.appendChild(opButton('down', 'Вниз', i === total - 1, function () { move(i, i + 1); }));
    }
    function shownParts(it) {
      var mode = selPage.dataset.selMode || 'both';
      var useRu = !!it.ru && (mode !== 'en' || !it.en);
      var useEn = !!it.en && (mode !== 'ru' || !it.ru);
      var parts = [];
      if (useRu) parts.push({ label: 'Перевод', text: it.ru, credit: it.credit });
      if (useEn) parts.push({ label: 'Оригинал', text: it.en, en: true });
      return parts;
    }

    function localMark(it) {
      if (!selectionSync || !selectionSync.isLocal(it)) return null;
      var s = document.createElement('span');
      s.className = 'local-mark';
      s.textContent = 'только в браузере';
      return s;
    }
    function renderPage(list) {
      selPage.querySelector('.sel-count').textContent = list.length ? plural(list.length, 'стихотворение', 'стихотворения', 'стихотворений') : '';
      selPage.querySelector('.sel-empty').hidden = list.length > 0;
      selPage.querySelector('.sel-body').hidden = !list.length;
      var read = selPage.querySelector('.sel-read');
      read.textContent = '';
      list.forEach(function (it, i) {
        var art = document.createElement('article');
        art.className = 'sel-poem';
        var key = it.page + '#' + it.slug;
        if (folded[key]) art.classList.add('folded');
        var head = document.createElement('div');
        head.className = 'sel-poem-head';
        var fold = document.createElement('button');
        fold.type = 'button';
        fold.className = 'sel-fold';
        fold.textContent = folded[key] ? '▸' : '▾';
        fold.title = folded[key] ? 'Развернуть' : 'Свернуть';
        fold.setAttribute('aria-label', fold.title);
        fold.setAttribute('aria-expanded', folded[key] ? 'false' : 'true');
        fold.addEventListener('click', function () {
          var now = art.classList.toggle('folded');
          folded[key] = now;
          var label = now ? 'Развернуть' : 'Свернуть';
          fold.title = label;
          fold.setAttribute('aria-label', label);
          fold.setAttribute('aria-expanded', String(!now));
          fold.textContent = now ? '▸' : '▾';
        });
        var h = document.createElement('h3');
        var link = document.createElement('a');
        link.href = it.page + '#' + it.slug;
        link.textContent = (i + 1) + '. ' + (it.titleRu || it.titleEn);
        var sub = document.createElement('span');
        sub.className = 'sub';
        sub.textContent = it.poetRu + (it.titleRu && it.titleEn && it.titleEn !== it.titleRu ? ' · ' + it.titleEn : '');
        h.appendChild(link);
        if (window.PoemVoice && PoemVoice.durationLabel) h.appendChild(PoemVoice.durationLabel(key));
        var mark = localMark(it);
        if (mark) h.appendChild(mark);
        h.appendChild(sub);
        var ops = document.createElement('div');
        ops.className = 'sel-ops';
        appendOps(ops, i, list.length);
        head.appendChild(fold);
        head.appendChild(h);
        head.appendChild(ops);
        art.appendChild(head);
        if (window.PoemVoice) art.appendChild(PoemVoice.bar(key));
        if (window.PoemArt) art.appendChild(PoemArt.mount('pearls', key));
        var parts = shownParts(it);
        parts.forEach(function (part) {
          var block = document.createElement('div');
          block.className = 'block';
          if (parts.length > 1) {
            var lang = document.createElement('p');
            lang.className = 'lang';
            lang.textContent = part.label;
            block.appendChild(lang);
          }
          var verse = document.createElement('div');
          verse.className = 'verse' + (part.en ? ' en' : '');
          part.text.split(/\n{2,}/).forEach(function (stanza) {
            var p = document.createElement('p');
            p.className = 'stanza';
            p.textContent = stanza.trim();
            verse.appendChild(p);
          });
          block.appendChild(verse);
          if (part.credit) {
            var credit = document.createElement('p');
            credit.className = 'credit';
            credit.textContent = part.credit;
            block.appendChild(credit);
          }
          art.appendChild(block);
        });
        read.appendChild(art);
      });
      listEl.textContent = '';
      list.forEach(function (it, i) {
        var li = document.createElement('li');
        li.draggable = true;
        li.dataset.pos = i;
        var handle = document.createElement('span');
        handle.className = 'sel-handle';
        handle.title = 'Перетащите, чтобы поменять порядок';
        handle.textContent = '⋮⋮';
        var num = document.createElement('span');
        num.className = 'sel-num';
        num.textContent = i + 1;
        var text = document.createElement('div');
        text.className = 'sel-item';
        var a = document.createElement('a');
        a.href = it.page + '#' + it.slug;
        a.textContent = it.titleRu || it.titleEn;
        var line = document.createElement('div');
        line.className = 'voice-line';
        line.appendChild(a);
        if (window.PoemVoice) {
          if (PoemVoice.durationLabel) line.appendChild(PoemVoice.durationLabel(keyOf(it)));
          line.appendChild(PoemVoice.play(keyOf(it)));
        }
        text.appendChild(line);
        var rowMark = localMark(it);
        if (rowMark) text.appendChild(rowMark);
        li.appendChild(handle);
        li.appendChild(num);
        li.appendChild(text);
        appendOps(li, i, list.length);
        listEl.appendChild(li);
      });
    }

    // mode: both — translation, then original; ru / en — one text (falls back to the other if missing).
    function feedPoems(list, mode) {
      return list.map(function (it) {
        var useRu = !!it.ru && (mode !== 'en' || !it.en);
        var useEn = !!it.en && (mode !== 'ru' || !it.ru);
        var parts = [];
        if (useRu) parts.push({ title: it.titleRu, poet: it.poetRu, text: it.ru, credit: it.credit });
        if (useEn) parts.push({ title: it.titleEn || it.titleRu, poet: it.poetEn, text: it.en, en: true });
        if (!parts.length) return null;
        return {
          title: parts[0].title,
          poet: parts[0].poet,
          url: new URL(it.page + '#' + it.slug, location.href).href,
          parts: parts
        };
      }).filter(Boolean);
    }
    function feedText(poems, title) {
      return title + '\n' + SITE + '\n\n\n' + poems.map(function (p) {
        var blocks = [];
        p.parts.forEach(function (part, i) {
          blocks.push((i ? part.title + '\n' + part.poet : p.title + '\n' + p.poet) + '\n\n' + part.text);
          if (part.credit) blocks.push(part.credit);
        });
        blocks.push(p.url);
        return blocks.join('\n\n');
      }).join('\n\n* * *\n\n');
    }
  }

  function initCatalog(cat) {
    var views = cat.querySelectorAll('.cat-view');
    var tabs = cat.querySelectorAll('.cat-tabs button');
    var search = cat.querySelector('.cat-search');
    var empty = cat.querySelector('.cat-empty');
    var current = null;

    function filter() {
      var q = (search.value || '').trim().toLowerCase().replace(/ё/g, 'е');
      var view = cat.querySelector('.cat-view[data-view="' + current + '"]');
      var shown = 0;
      view.querySelectorAll('[data-q]').forEach(function (el) {
        var hit = !q || el.dataset.q.indexOf(q) >= 0;
        el.hidden = !hit;
        if (hit) shown++;
      });
      view.querySelectorAll('.cat-group').forEach(function (g) {
        g.hidden = !!q && !g.querySelector('[data-q]:not([hidden])');
      });
      view.querySelectorAll('.letters').forEach(function (n) { n.hidden = !!q; });
      empty.hidden = shown > 0;
    }

    function show(name, keepHash) {
      if (!cat.querySelector('.cat-view[data-view="' + name + '"]')) name = 'ru';
      current = name;
      views.forEach(function (v) { v.hidden = v.dataset.view !== name; });
      tabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === name)); });
      if (!keepHash) history.replaceState(null, '', '#' + name);
      filter();
    }

    tabs.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.view); }); });
    search.addEventListener('input', filter);

    var now = new Date();
    var md = (now.getMonth() + 1) + '-' + now.getDate();
    var today = cat.querySelectorAll('[data-md="' + md + '"]');
    if (today.length) {
      var banner = cat.querySelector('.cat-today');
      var links = [];
      today.forEach(function (li) {
        li.classList.add('today');
        var a = li.querySelector('a');
        links.push('<a href="' + a.getAttribute('href') + '">' + a.textContent + '</a>');
      });
      banner.innerHTML = '<span class="pearl" aria-hidden="true"></span><span>Сегодня день рождения: ' + links.join(', ') + '</span>';
      banner.hidden = false;
    }

    var hash = decodeURIComponent(location.hash.slice(1));
    var target = hash && document.getElementById(hash);
    var owner = target && target.closest('.cat-view');
    if (owner) {
      show(owner.dataset.view, true);
      target.scrollIntoView();
    } else {
      show(hash || 'ru', !hash);
    }
  }
})();

// Telegram channel block for pages built without it.
(function () {
  var footer = document.querySelector('.site-footer');
  if (!footer || document.querySelector('.tg-channel')) return;
  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '../telegram-channel.css?v=1';
  document.head.appendChild(css);
  footer.insertAdjacentHTML('beforebegin', "<!--tg-channel--><aside class=\"tg-channel\" lang=\"ru\" aria-label=\"Telegram-канал автора\"><p class=\"tg-channel__p tg-channel__title\"><strong>Инженер-философия | Яков Фельдман</strong></p><p class=\"tg-channel__p tg-channel__text\">Инструменты для понимания и точных решений. Диалог, воспитание, выбор, стратегия.</p><p class=\"tg-channel__p tg-channel__cta\"><a class=\"tg-channel__link\" href=\"https://t.me/tuai_school\" target=\"_blank\" rel=\"me noopener\">Подписаться на Telegram-канал</a></p></aside><!--/tg-channel-->");
})();

// Visit counter for pages built without it.
(function () {
  if (document.querySelector('script[src$="/v-worlds/pulse.js"]')) return;
  var s = document.createElement("script");
  s.src = "https://jfeldman777.github.io/v-worlds/pulse.js";
  s.defer = true;
  document.head.appendChild(s);
})();
