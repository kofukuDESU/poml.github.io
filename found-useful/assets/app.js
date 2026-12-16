/* Found Useful - static site logic. No dependencies, no tracking, no build step. */
(function () {
  'use strict';

  var DATA_FILE = 'data/entries.json';
  var THEME_KEY = 'fu-theme';
  var TAG_PREVIEW = 12;

  var state = {
    site: {},
    categories: [],
    entries: [],
    q: '',
    tags: [],
    showAllTags: false,
    theme: 'dark'
  };

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    return n;
  }
  function text(node, value) { node.textContent = value == null ? '' : value; return node; }

  function slug(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item';
  }

  /* Lenient JSON: tolerates // comments, /* *\/ comments and trailing commas,
     so a small mistake in the data file never takes the whole site down. */
  function parseJsonc(input) {
    var out = '', i = 0, inStr = false, esc = false;
    while (i < input.length) {
      var c = input.charAt(i);
      if (inStr) {
        out += c;
        if (esc) { esc = false; }
        else if (c === '\\') { esc = true; }
        else if (c === '"') { inStr = false; }
        i++;
        continue;
      }
      if (c === '"') { inStr = true; out += c; i++; continue; }
      if (c === '/' && input.charAt(i + 1) === '/') {
        while (i < input.length && input.charAt(i) !== '\n') i++;
        continue;
      }
      if (c === '/' && input.charAt(i + 1) === '*') {
        i += 2;
        while (i < input.length && !(input.charAt(i) === '*' && input.charAt(i + 1) === '/')) i++;
        i += 2;
        continue;
      }
      if (c === ',') {
        var j = i + 1;
        while (j < input.length && /\s/.test(input.charAt(j))) j++;
        var nxt = input.charAt(j);
        if (nxt === '}' || nxt === ']') { i++; continue; }
      }
      out += c;
      i++;
    }
    return JSON.parse(out);
  }

  function norm(v) {
    return String(v == null ? '' : v).toLowerCase().trim();
  }

  function entryTags(e) {
    return Array.isArray(e.tags) ? e.tags.filter(Boolean).map(String) : [];
  }

  function catName(id) {
    for (var i = 0; i < state.categories.length; i++) {
      if (state.categories[i].id === id) return state.categories[i].name;
    }
    return id;
  }

  /* ---------- theme ---------- */
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
    var btn = $('#theme-toggle');
    var next = theme === 'dark' ? 'light' : (theme === 'light' ? 'amoled' : 'dark');
    var names = { dark: 'Dark', light: 'Light', amoled: 'AMOLED (true black)' };
    if (btn) {
      btn.setAttribute('title', 'Theme: ' + names[theme] + '. Click for ' + names[next].toLowerCase() + '.');
      btn.setAttribute('aria-label', 'Theme: ' + names[theme]);
    }
  }

  function cycleTheme() {
    applyTheme(state.theme === 'dark' ? 'light' : (state.theme === 'light' ? 'amoled' : 'dark'));
  }

  /* ---------- filtering ---------- */
  function entryHaystack(e) {
    return norm([e.title, e.note, e.url, catName(e.category)].concat(entryTags(e)).join(' '));
  }

  function matches(e) {
    if (state.tags.length) {
      var tags = entryTags(e).map(norm);
      for (var i = 0; i < state.tags.length; i++) {
        if (tags.indexOf(norm(state.tags[i])) === -1) return false;
      }
    }
    if (state.q) {
      if (entryHaystack(e).indexOf(norm(state.q)) === -1) return false;
    }
    return true;
  }

  function visibleEntries() {
    return state.entries.filter(matches);
  }

  /* ---------- rendering ---------- */
  function highlightInto(node, value) {
    node.textContent = '';
    var str = value == null ? '' : String(value);
    if (!state.q) { node.textContent = str; return; }
    var hay = str.toLowerCase(), needle = norm(state.q), pos = 0, idx = hay.indexOf(needle);
    if (idx === -1 || !needle) { node.textContent = str; return; }
    while (idx !== -1) {
      if (idx > pos) node.appendChild(document.createTextNode(str.slice(pos, idx)));
      var mark = el('mark');
      mark.textContent = str.slice(idx, idx + needle.length);
      node.appendChild(mark);
      pos = idx + needle.length;
      idx = hay.indexOf(needle, pos);
    }
    node.appendChild(document.createTextNode(str.slice(pos)));
  }

  function renderEntry(e) {
    var li = el('li', 'entry');
    var title = el('a', 'entry-title' + (e.url ? '' : ' is-note'));
    title.href = e.url || '#';
    if (e.url) {
      title.target = '_blank';
      title.rel = 'noopener noreferrer';
    }
    highlightInto(title, e.title);
    var ext = el('span', 'ext');
    ext.textContent = e.url ? '\u2197' : '\u2022';
    title.appendChild(ext);

    var chips = el('div', 'entry-chips');
    entryTags(e).forEach(function (t) {
      var b = el('button', 'chip');
      b.type = 'button';
      b.textContent = '#' + t;
      b.title = 'Filter by #' + t;
      b.addEventListener('click', function () { toggleTag(t); });
      chips.appendChild(b);
    });
    if (e.free) {
      var f = el('span', 'chip free');
      f.textContent = 'free';
      chips.appendChild(f);
    }
    if (e.date) {
      var d = el('span', 'chip date');
      d.textContent = e.date;
      chips.appendChild(d);
    }
    if (e.url) {
      var cp = el('button', 'copy-btn');
      cp.type = 'button';
      cp.textContent = 'copy link';
      cp.addEventListener('click', function () { copyText(e.url, 'Link copied'); });
      chips.appendChild(cp);
    }

    li.appendChild(title);
    if (e.note) {
      var p = el('p', 'entry-note');
      highlightInto(p, e.note);
      li.appendChild(p);
    }
    li.appendChild(chips);
    return li;
  }

  function orderedCategories() {
    var known = state.categories.slice();
    var seen = {};
    known.forEach(function (c) { seen[c.id] = true; });
    var extras = [];
    state.entries.forEach(function (e) {
      var id = e.category || 'misc';
      if (!seen[id]) { seen[id] = true; extras.push({ id: id, name: id, icon: '\u2022', blurb: '' }); }
    });
    return known.concat(extras);
  }

  function renderSections() {
    var root = $('#entries');
    root.textContent = '';
    var visible = visibleEntries();
    var groups = {};
    visible.forEach(function (e) {
      var id = e.category || 'misc';
      (groups[id] = groups[id] || []).push(e);
    });

    var cats = orderedCategories();
    var rendered = 0;
    cats.forEach(function (c) {
      var list = groups[c.id];
      if (!list || !list.length) return;
      rendered++;
      var sec = el('section', 'cat');
      sec.id = 'cat-' + slug(c.id);
      var head = el('div', 'cat-head');
      var h2 = el('h2');
      var emo = el('span', 'cat-emoji');
      emo.textContent = c.icon || '\u2022';
      h2.appendChild(emo);
      var nm = el('span');
      nm.textContent = c.name;
      h2.appendChild(nm);
      head.appendChild(h2);
      var cnt = el('span', 'cat-count');
      cnt.textContent = list.length;
      head.appendChild(cnt);
      sec.appendChild(head);
      if (c.blurb) {
        var b = el('p', 'cat-blurb');
        b.textContent = c.blurb;
        sec.appendChild(b);
      }
      var ul = el('ul', 'entries');
      list.forEach(function (e) { ul.appendChild(renderEntry(e)); });
      sec.appendChild(ul);
      root.appendChild(sec);
    });

    $('#empty').hidden = rendered !== 0;
    var total = state.entries.length;
    $('#result-count').textContent = state.q || state.tags.length
      ? visible.length + ' of ' + total + ' entries'
      : total + ' entries';
  }

  function renderNav() {
    var nav = $('#cat-nav');
    nav.textContent = '';
    var counts = {};
    state.entries.forEach(function (e) {
      var id = e.category || 'misc';
      counts[id] = (counts[id] || 0) + 1;
    });

    var all = el('a', 'nav-item');
    all.href = '#content';
    all.textContent = '';
    var allEmo = el('span', 'nav-emoji'); allEmo.textContent = '\u2726';
    var allName = el('span', 'nav-name'); allName.textContent = 'All entries';
    all.appendChild(allEmo); all.appendChild(allName);
    var allCount = el('span', 'nav-count'); allCount.textContent = state.entries.length;
    all.appendChild(allCount);
    all.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setActiveNav('');
    });
    nav.appendChild(all);

    orderedCategories().forEach(function (c) {
      var count = counts[c.id] || 0;
      if (!count) return;
      var a = el('a', 'nav-item');
      a.href = '#cat-' + slug(c.id);
      a.dataset.cat = c.id;
      var emo = el('span', 'nav-emoji'); emo.textContent = c.icon || '\u2022';
      var nm = el('span', 'nav-name'); nm.textContent = c.name;
      var ct = el('span', 'nav-count'); ct.textContent = count;
      a.appendChild(emo); a.appendChild(nm); a.appendChild(ct);
      a.addEventListener('click', function () {
        setTimeout(function () { setActiveNav(c.id); }, 60);
      });
      nav.appendChild(a);
    });
  }

  function setActiveNav(catId) {
    var items = document.querySelectorAll('.nav-item');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle('active', items[i].dataset.cat === catId);
    }
  }

  function renderTagbar() {
    var bar = $('#tagbar');
    bar.textContent = '';
    var counts = {};
    state.entries.forEach(function (e) {
      entryTags(e).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
    });
    var tags = Object.keys(counts).sort(function (a, b) {
      if (counts[b] !== counts[a]) return counts[b] - counts[a];
      return a.localeCompare(b);
    });
    if (!tags.length) return;

    var label = el('span', 'chip chip-count');
    label.textContent = 'tags';
    bar.appendChild(label);

    var limit = (window.innerWidth && window.innerWidth < 680) ? 6 : TAG_PREVIEW;
    var shown = state.showAllTags ? tags.slice() : tags.slice(0, limit);
    state.tags.forEach(function (t) {
      if (shown.indexOf(t) === -1) shown.push(t);
    });

    shown.forEach(function (t) {
      var b = el('button', 'chip' + (state.tags.indexOf(t) !== -1 ? ' is-active' : ''));
      b.type = 'button';
      b.textContent = '#' + t;
      b.title = counts[t] + ' entries tagged #' + t;
      b.addEventListener('click', function () { toggleTag(t); });
      bar.appendChild(b);
    });

    if (tags.length > limit) {
      var more = el('button', 'chip chip-more');
      more.type = 'button';
      more.textContent = state.showAllTags ? 'show less' : '+' + (tags.length - limit) + ' more';
      more.addEventListener('click', function () {
        state.showAllTags = !state.showAllTags;
        renderTagbar();
      });
      bar.appendChild(more);
    }

    if (state.tags.length) {
      var clear = el('button', 'chip');
      clear.type = 'button';
      clear.textContent = '\u00d7 clear';
      clear.addEventListener('click', function () {
        state.tags = [];
        render();
      });
      bar.appendChild(clear);
    }
  }

  function render() {
    renderSections();
    renderTagbar();
    var q = state.q ? '?q=' + encodeURIComponent(state.q) : '';
    var hash = location.hash || '';
    try {
      history.replaceState(null, '', location.pathname + q + hash);
    } catch (e) {}
  }

  function toggleTag(tag) {
    var i = state.tags.indexOf(tag);
    if (i === -1) state.tags.push(tag);
    else state.tags.splice(i, 1);
    render();
  }

  /* ---------- markdown export ---------- */
  function asMarkdown() {
    var visible = visibleEntries();
    var groups = {};
    visible.forEach(function (e) {
      var id = e.category || 'misc';
      (groups[id] = groups[id] || []).push(e);
    });
    var lines = [];
    lines.push('# ' + (state.site.title || 'Found Useful'));
    if (state.site.tagline) lines.push('> ' + state.site.tagline);
    lines.push('');
    orderedCategories().forEach(function (c) {
      var list = groups[c.id];
      if (!list || !list.length) return;
      lines.push('## ' + (c.icon || '') + ' ' + c.name);
      lines.push('');
      list.forEach(function (e) {
        var head = e.url ? '[' + e.title + '](' + e.url + ')' : '**' + e.title + '**';
        var meta = [];
        if (e.free) meta.push('free');
        if (entryTags(e).length) meta.push(entryTags(e).map(function (t) { return '#' + t; }).join(' '));
        if (e.date) meta.push(e.date);
        lines.push('- ' + head + (e.note ? ' - ' + e.note : '') + (meta.length ? ' _(' + meta.join(' | ') + ')_' : ''));
      });
      lines.push('');
    });
    return lines.join('\n');
  }

  /* ---------- small utilities ---------- */
  function copyText(str, msg) {
    var done = function () { toast(msg || 'Copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(str).then(done, function () { fallbackCopy(str, done); });
    } else {
      fallbackCopy(str, done);
    }
  }

  function fallbackCopy(str, done) {
    var ta = document.createElement('textarea');
    ta.value = str;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { toast('Copy failed'); }
    document.body.removeChild(ta);
  }

  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 1800);
  }

  /* ---------- boot ---------- */
  function showBanner(title, body) {
    var b = el('div', 'banner');
    var h = el('h3'); h.textContent = title;
    var p = el('p'); p.textContent = body;
    var p2 = el('p');
    p2.innerHTML = 'Open the site through a local server (for example <code>python3 -m http.server</code> in the project folder) or publish it with GitHub Pages.';
    b.appendChild(h); b.appendChild(p); b.appendChild(p2);
    var main = $('#content');
    main.insertBefore(b, main.firstChild);
  }

  function applyConfig() {
    var s = state.site || {};
    if (s.title) {
      document.title = s.title;
      var t = $('#site-title');
      if (t) t.textContent = s.title;
    }
    if (s.tagline) {
      var tg = $('#site-tagline');
      if (tg) tg.textContent = s.tagline;
    }
    if (s.repo) {
      var branch = s.branch || 'main';
      var path = s.path || DATA_FILE;
      var url = 'https://github.com/' + s.repo + '/edit/' + branch + '/' + path;
      var e1 = $('#edit-link'), e2 = $('#foot-edit');
      if (e1) { e1.href = url; e1.hidden = false; }
      if (e2) { e2.href = url; e2.hidden = false; }
    }
    var foot = $('#foot-line');
    if (foot) {
      var parts = [];
      if (s.author) parts.push('Kept by ' + s.author);
      parts.push(state.entries.length + ' entries');
      parts.push('Updated ' + new Date().toISOString().slice(0, 10));
      foot.textContent = parts.join(' \u00b7 ');
    }
  }

  function readStateFromUrl() {
    var params = new URLSearchParams(location.search);
    state.q = params.get('q') || '';
    var input = $('#search');
    if (input) input.value = state.q;
  }

  function bindEvents() {
    var input = $('#search');
    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        state.q = input.value.trim();
        render();
      }, 110);
    });

    $('#theme-toggle').addEventListener('click', cycleTheme);

    $('#copy-md').addEventListener('click', function () {
      copyText(asMarkdown(), 'Markdown copied to clipboard');
    });

    $('#clear-filters').addEventListener('click', function () {
      state.q = '';
      state.tags = [];
      $('#search').value = '';
      render();
    });

    $('#foot-top').addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    document.addEventListener('keydown', function (e) {
      var tag = (e.target && e.target.tagName || '').toLowerCase();
      var typing = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        input.focus();
        input.select();
      } else if (e.key === 'Escape' && typing) {
        input.blur();
        if (state.q) { state.q = ''; input.value = ''; render(); }
      }
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (state.entries.length) renderTagbar();
      }, 200);
    });

    window.addEventListener('hashchange', function () {
      var id = location.hash.replace('#cat-', '');
      setActiveNav(id);
    });
  }

  function load() {
    fetch(DATA_FILE, { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then(function (raw) {
        var data = parseJsonc(raw);
        state.site = data.site || {};
        state.categories = Array.isArray(data.categories) ? data.categories : [];
        state.entries = Array.isArray(data.entries) ? data.entries : [];
        state.entries.forEach(function (e) {
          if (!e.title) return;
          if (!e.tags) e.tags = [];
        });
        applyConfig();
        renderNav();
        render();
        bindEvents();
        if (location.hash) {
          var target = document.querySelector(location.hash);
          if (target) target.scrollIntoView();
        }
      })
      .catch(function (err) {
        showBanner('Could not load the content file', 'The file ' + DATA_FILE + ' could not be read (' + err.message + ').');
      });
  }

  function init() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved) applyTheme(saved);
      else applyTheme(window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    } catch (e) {
      applyTheme('dark');
    }
    readStateFromUrl();
    load();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
