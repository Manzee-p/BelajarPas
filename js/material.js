(function () {
  'use strict';

  var page = document.getElementById('konten');
  if (!page) return;

  var chapters = Array.prototype.slice.call(document.querySelectorAll('.material-chapter'));
  var ids = chapters.map(function (chapter) { return chapter.id; });
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.material-toc a[data-material]'));
  var pager = document.getElementById('reader-pager');
  var prevBtn = document.getElementById('pager-prev');
  var nextBtn = document.getElementById('pager-next');
  var statusEl = document.getElementById('reader-status');
  var fillEl = document.getElementById('reader-fill');
  var backBtn = document.getElementById('reader-back');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var current = null;

  function titleOf(id) {
    var heading = document.querySelector('#' + id + ' h2');
    return heading ? heading.textContent : '';
  }

  function fillReadTimes() {
    var total = 0;
    chapters.forEach(function (chapter) {
      var words = (chapter.textContent || '').trim().split(/\s+/).filter(Boolean).length;
      var minutes = Math.max(1, Math.round(words / 200));
      total += minutes;
      var time = document.querySelector('[data-read-time="' + chapter.id + '"]');
      if (time) time.textContent = minutes;
    });
    var totalTime = document.querySelector('[data-total-minutes]');
    if (totalTime) totalTime.textContent = total;
  }

  /* ---------- Fitur tambahan: progres, lanjutkan, ukuran teks ---------- */
  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem('bp-materi-' + key)); return v === null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem('bp-materi-' + key, JSON.stringify(value)); } catch (e) {}
  }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    node.className = className;
    if (tag === 'button') node.type = 'button';
    if (text) node.textContent = text;
    return node;
  }

  var done = load('selesai', []);
  if (!Array.isArray(done)) done = [];
  var last = load('terakhir', null);
  var size = Number(load('ukuran', 1));
  var bar = document.querySelector('.reader-bar');
  var scrollFill = el('span', 'reader-scroll');
  var resume, summary;

  function paintDone() {
    var count = 0;
    chapters.forEach(function (chapter) {
      var isDone = done.indexOf(chapter.id) !== -1;
      if (isDone) count += 1;
      Array.prototype.forEach.call(document.querySelectorAll('[data-material="' + chapter.id + '"]'), function (link) {
        link.classList.toggle('is-done', isDone);
      });
      var button = chapter.querySelector('.done-btn');
      if (button) {
        button.setAttribute('aria-pressed', String(isDone));
        button.textContent = isDone ? '✓ Sudah selesai' : 'Tandai selesai';
      }
    });
    if (summary) summary.textContent = count + ' dari ' + ids.length + ' selesai';
    if (resume) {
      var target = ids.indexOf(last) !== -1 ? last : '';
      resume.hidden = !target;
      if (target) {
        resume.href = '#' + target;
        resume.textContent = 'Lanjutkan: ' + titleOf(target) + ' →';
      }
    }
  }

  function setSize(next) {
    size = Math.min(1.25, Math.max(0.9, next || 1));
    page.style.setProperty('--reading-scale', size);
    save('ukuran', size);
  }

  function updateScroll() {
    var content = document.getElementById('material-content');
    if (!content || !current) return;
    var box = content.getBoundingClientRect();
    var distance = box.height - window.innerHeight;
    var ratio = distance > 0 ? Math.min(1, Math.max(0, -box.top / distance)) : 1;
    scrollFill.style.transform = 'scaleX(' + ratio + ')';
  }

  /* Bar membaca menempel tepat di bawah header, berapa pun tingginya */
  function measureHeader() {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var position = window.getComputedStyle(header).position;
    var height = position === 'sticky' || position === 'fixed' ? header.offsetHeight : 0;
    document.documentElement.style.setProperty('--header-h', height + 'px');
  }

  function setupExtras() {
    chapters.forEach(function (chapter) {
      var button = el('button', 'done-btn');
      button.addEventListener('click', function () {
        var at = done.indexOf(chapter.id);
        if (at === -1) done.push(chapter.id); else done.splice(at, 1);
        save('selesai', done);
        paintDone();
      });
      chapter.appendChild(button);
    });

    if (bar) {
      var tools = el('div', 'reader-tools');
      [['A−', 'Perkecil teks', -0.05], ['A+', 'Perbesar teks', 0.05]].forEach(function (item) {
        var button = el('button', 'size-btn', item[0]);
        button.setAttribute('aria-label', item[1]);
        button.addEventListener('click', function () { setSize(Math.round((size + item[2]) * 100) / 100); });
        tools.appendChild(button);
      });
      var progress = bar.querySelector('.reader-progress');
      if (progress) progress.appendChild(tools);
      bar.appendChild(scrollFill);
    }

    var meta = document.querySelector('.material-meta');
    if (meta) {
      var row = el('div', 'hero-actions');
      resume = el('a', 'resume-link');
      summary = el('span', 'done-summary');
      meta.parentNode.insertBefore(row, meta);
      row.appendChild(resume);
      row.appendChild(meta);
      row.appendChild(summary);
    }

    paintDone();
    setSize(size);
    measureHeader();
    window.addEventListener('resize', measureHeader);
    window.addEventListener('scroll', updateScroll, { passive: true });
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  }

  function show(id, options) {
    options = options || {};
    current = id;

    if (!id) {
      page.setAttribute('data-view', 'picker');
      chapters.forEach(function (chapter) { chapter.hidden = false; });
      document.title = 'Materi belajar efektif | BelajarPas';
      paintDone();
      if (!options.silent) scrollToTop();
      return;
    }

    var all = id === 'semua';
    page.setAttribute('data-view', 'reader');
    chapters.forEach(function (chapter) { chapter.hidden = !all && chapter.id !== id; });

    var index = all ? -1 : ids.indexOf(id);
    if (statusEl) statusEl.textContent = all ? 'Semua bagian' : 'Bagian ' + (index + 1) + ' dari ' + ids.length;
    if (fillEl) fillEl.style.width = (all ? 100 : (index + 1) / ids.length * 100) + '%';

    tocLinks.forEach(function (link) {
      if (link.getAttribute('data-material') === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    if (pager) pager.hidden = all;
    if (!all && prevBtn && nextBtn) {
      var prevId = ids[index - 1] || '';
      var nextId = ids[index + 1] || '';
      prevBtn.disabled = !prevId;
      nextBtn.disabled = !nextId;
      prevBtn.dataset.target = prevId;
      nextBtn.dataset.target = nextId;
      var prevTitle = prevBtn.querySelector('.pager-title');
      var nextTitle = nextBtn.querySelector('.pager-title');
      if (prevTitle) prevTitle.textContent = prevId ? titleOf(prevId) : '';
      if (nextTitle) nextTitle.textContent = nextId ? titleOf(nextId) : '';
    }

    document.title = (all ? 'Semua materi' : titleOf(id)) + ' | BelajarPas';
    if (!all) { last = id; save('terakhir', id); }

    /* Di layar kecil, geser daftar isi ke bagian yang aktif */
    var toc = document.querySelector('.material-toc');
    var active = toc && toc.querySelector('[aria-current="true"]');
    if (active) toc.scrollLeft += active.getBoundingClientRect().left - toc.getBoundingClientRect().left - 16;
    updateScroll();

    if (!options.silent) {
      scrollToTop();
      var heading = all ? document.querySelector('.material-chapter h2') : document.querySelector('#' + id + ' h2');
      if (heading) heading.focus({ preventScroll: true });
    }

    if (options.anchor) {
      var anchor = document.getElementById(options.anchor);
      if (anchor) anchor.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function route(options) {
    var hash = decodeURIComponent(location.hash.slice(1));
    if (hash === 'mulai') return show('rencana', { anchor: 'mulai', silent: true });
    if (hash === 'semua' || ids.indexOf(hash) !== -1) return show(hash, options);
    show(null, options);
  }

  function go(id) {
    var nextHash = id ? '#' + id : '';
    if (location.hash !== nextHash) {
      if (id) location.hash = id;
      else {
        history.pushState('', document.title, location.pathname + location.search);
        route();
      }
    } else {
      route();
    }
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href^="#"]');
    if (!link) return;
    var hash = link.getAttribute('href').slice(1);
    if (hash !== 'mulai' && hash !== 'semua' && ids.indexOf(hash) === -1) return;

    event.preventDefault();
    var menu = document.getElementById('nav-menu');
    var toggle = document.getElementById('nav-toggle');
    if (menu && menu.classList.contains('open')) {
      menu.classList.remove('open');
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Buka menu');
      }
    }
    if (location.hash === '#' + hash) route();
    else location.hash = hash;
  });

  if (backBtn) backBtn.addEventListener('click', function () { go(null); });
  if (prevBtn) prevBtn.addEventListener('click', function () { if (prevBtn.dataset.target) go(prevBtn.dataset.target); });
  if (nextBtn) nextBtn.addEventListener('click', function () { if (nextBtn.dataset.target) go(nextBtn.dataset.target); });

  window.addEventListener('hashchange', function () { route(); });
  window.addEventListener('popstate', function () { route(); });

  document.addEventListener('keydown', function (event) {
    if (!current || current === 'semua' || event.altKey || event.ctrlKey || event.metaKey) return;
    var tag = (event.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || event.target.isContentEditable) return;
    var index = ids.indexOf(current);
    if (event.key === 'ArrowRight' && ids[index + 1]) go(ids[index + 1]);
    if (event.key === 'ArrowLeft' && ids[index - 1]) go(ids[index - 1]);
  });

  fillReadTimes();
  setupExtras();
  route({ silent: true });
})();

/* ===== Elemen tambahan: statistik, pencarian, timer, catatan, kuis, navigasi HP ===== */
(function () {
  'use strict';

  var page = document.getElementById('konten');
  if (!page) return;

  var $ = function (s, root) { return (root || document).querySelector(s); };
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };
  var chapters = $$('.material-chapter');
  var layout = $('.material-layout');
  var grid = $('.picker-grid');
  var head = $('.picker-head');
  if (!chapters.length || !layout || !grid || !head) return;

  function html(tag, className, markup) {
    var node = document.createElement(tag);
    node.className = className;
    node.innerHTML = markup || '';
    return node;
  }
  function read(key) { try { return localStorage.getItem('bp-materi-' + key) || ''; } catch (e) { return ''; } }
  function write(key, value) { try { localStorage.setItem('bp-materi-' + key, value); } catch (e) {} }
  function isDone(chapter) { var b = $('.done-btn', chapter); return !!b && b.getAttribute('aria-pressed') === 'true'; }

  /* ---------- Statistik ---------- */
  var stats = html('div', 'stat-row',
    '<div class="stat"><div class="stat-value"><b data-stat="percent">0%</b><span class="stat-icon" aria-hidden="true">◴</span></div><small>Progres materi</small></div>' +
    '<div class="stat"><div class="stat-value"><b data-stat="done">0</b><span class="stat-icon" aria-hidden="true">✓</span></div><small>Bagian selesai</small></div>' +
    '<div class="stat"><div class="stat-value"><b data-stat="left">0</b><span class="stat-icon" aria-hidden="true">◷</span></div><small>Menit baca tersisa</small></div>' +
    '<div class="stat"><div class="stat-value"><b data-stat="notes">0</b><span class="stat-icon" aria-hidden="true">✎</span></div><small>Catatan tersimpan</small></div>');
  head.parentNode.insertBefore(stats, head);

  /* ---------- Pencarian & filter ---------- */
  var filterBar = html('div', 'filter-bar',
    '<input type="search" class="search-input" placeholder="Cari materi, mis. ingatan" aria-label="Cari materi">' +
    '<div class="chips" role="group" aria-label="Saring materi">' +
    '<button type="button" data-filter="all" aria-pressed="true">Semua</button>' +
    '<button type="button" data-filter="todo" aria-pressed="false">Belum selesai</button>' +
    '<button type="button" data-filter="done" aria-pressed="false">Selesai</button></div>');
  var empty = html('p', 'filter-empty', 'Tidak ada materi yang cocok.');
  grid.parentNode.insertBefore(filterBar, grid);
  grid.parentNode.insertBefore(empty, grid);
  var search = $('.search-input', filterBar);
  var filter = 'all';

  function applyFilter() {
    var query = search.value.trim().toLowerCase();
    var shown = 0;
    $$('li', grid).forEach(function (item) {
      var id = $('.picker-card', item).getAttribute('data-material');
      var chapter = document.getElementById(id);
      var text = (item.textContent + ' ' + chapter.textContent).toLowerCase();
      var ok = text.indexOf(query) !== -1 && (filter === 'all' || (filter === 'done') === isDone(chapter));
      item.hidden = !ok;
      if (ok) shown += 1;
    });
    grid.classList.toggle('is-filtered', shown < chapters.length);
    empty.hidden = shown > 0;
  }
  search.addEventListener('input', applyFilter);
  $$('[data-filter]', filterBar).forEach(function (button) {
    button.addEventListener('click', function () {
      filter = button.getAttribute('data-filter');
      $$('[data-filter]', filterBar).forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      applyFilter();
    });
  });

  /* ---------- Kuis singkat per bagian (pilihan pertama = benar, lalu diacak posisinya) ---------- */
  var quizzes = {
    memahami: ['Setelah membaca satu bagian, apa yang sebaiknya dilakukan?', 'Menjelaskan intinya dengan kalimat sendiri', 'Menyalin paragrafnya sebagai rangkuman', 'Langsung lanjut ke bab berikutnya'],
    mengingat: ['Kapan sumber belajar dibuka kembali?', 'Setelah mencoba mengingat, untuk mencocokkan', 'Selama menjawab, supaya tidak salah', 'Tidak perlu dibuka lagi'],
    jarak: ['Jika sebuah materi masih sering keliru, jaraknya sebaiknya…', 'Dibuat lebih pendek', 'Dibuat lebih panjang', 'Dihapus, ulangi semalam saja'],
    campur: ['Apa dasar memilih cara belajar?', 'Tujuan dan sifat materinya', 'Satu label gaya belajar yang tetap', 'Format yang paling terasa nyaman'],
    rencana: ['Mana sasaran sesi yang bisa diperiksa?', 'Menjelaskan tiga penyebab perubahan iklim', 'Belajar IPA', 'Membaca sebanyak mungkin'],
    evaluasi: ['Apa yang sebaiknya dilakukan di akhir sesi belajar?', 'Catat yang sudah dipahami dan tentukan langkah berikutnya', 'Ulangi semua materi dari awal', 'Lanjut belajar tanpa memeriksa hasil']
  };
  chapters.forEach(function (chapter, index) {
    var quiz = quizzes[chapter.id];
    if (!quiz) return;
    var box = html('div', 'quiz', '<h3>Cek pemahaman</h3><p></p><div class="quiz-options"></div><p class="quiz-result" aria-live="polite"></p>');
    $('p', box).textContent = quiz[0];
    var options = quiz.slice(1);
    var shift = index % options.length;
    options.slice(shift).concat(options.slice(0, shift)).forEach(function (text) {
      var button = html('button', 'quiz-option');
      button.type = 'button';
      button.textContent = text;
      button.addEventListener('click', function () {
        $$('.quiz-option', box).forEach(function (b) { b.classList.remove('is-right', 'is-wrong'); });
        var right = text === quiz[1];
        button.classList.add(right ? 'is-right' : 'is-wrong');
        $('.quiz-result', box).textContent = right ? '✓ Tepat!' : 'Belum tepat, coba lagi.';
      });
      $('.quiz-options', box).appendChild(button);
    });
    chapter.insertBefore(box, $('.done-btn', chapter));
  });

  /* ---------- Panel alat: timer + catatan ---------- */
  var steps = [[5, 'Tinjau tujuan'], [10, 'Pelajari satu bagian'], [8, 'Ingat tanpa melihat'], [5, 'Cocokkan & koreksi'], [2, 'Jadwalkan ulang']];
  var total = 30 * 60;
  var rail = html('aside', 'study-rail',
    '<section class="tool"><h3>Timer sesi 30 menit</h3><div class="timer-time">30:00</div><p class="timer-step"></p>' +
    '<div class="timer-bar"><span></span></div><div class="timer-actions"><button type="button" class="timer-start">Mulai</button><button type="button" class="timer-reset">Ulang</button></div>' +
    '<ol class="timer-list">' + steps.map(function (s) { return '<li><b>' + s[0] + ' mnt</b> ' + s[1] + '</li>'; }).join('') + '</ol></section>' +
    '<section class="tool"><h3>Catatanku</h3><label class="note-label" for="note"></label><textarea id="note" rows="6" placeholder="Tulis dengan kalimatmu sendiri…"></textarea><small class="note-state">Tersimpan di browser ini.</small></section>');
  rail.id = 'alat';
  rail.setAttribute('aria-label', 'Alat belajar');
  layout.appendChild(rail);

  var left = total, endAt = 0, ticker = null;
  var startBtn = $('.timer-start', rail);

  function drawTimer() {
    var used = total - left, sum = 0, step = 0;
    while (step < steps.length - 1 && used >= (sum + steps[step][0]) * 60) { sum += steps[step][0]; step += 1; }
    $('.timer-time', rail).textContent = Math.floor(left / 60) + ':' + ('0' + (left % 60)).slice(-2);
    $('.timer-step', rail).textContent = left ? 'Sekarang: ' + steps[step][1] : 'Sesi selesai. Kerja bagus!';
    $('.timer-bar span', rail).style.width = used / total * 100 + '%';
    $$('.timer-list li', rail).forEach(function (li, i) { li.classList.toggle('is-now', left > 0 && i === step); });
  }
  function stop(label) { clearInterval(ticker); ticker = null; startBtn.textContent = label; }
  startBtn.addEventListener('click', function () {
    if (ticker) return stop('Lanjut');
    if (!left) left = total;
    endAt = Date.now() + left * 1000;
    startBtn.textContent = 'Jeda';
    ticker = setInterval(function () {
      left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      drawTimer();
      if (!left) stop('Mulai lagi');
    }, 500);
    drawTimer();
  });
  $('.timer-reset', rail).addEventListener('click', function () { stop('Mulai'); left = total; drawTimer(); });

  var note = $('#note', rail);
  var noteId = chapters[0].id;
  note.addEventListener('input', function () { write('catatan-' + noteId, note.value); refreshStats(); });

  /* ---------- Navigasi bawah untuk HP ---------- */
  var dock = html('nav', 'mobile-dock',
    '<button type="button" data-act="home"><span aria-hidden="true">☰</span>Materi</button>' +
    '<button type="button" data-act="prev"><span aria-hidden="true">←</span>Sebelumnya</button>' +
    '<button type="button" data-act="next"><span aria-hidden="true">→</span>Berikutnya</button>' +
    '<button type="button" data-act="tools"><span aria-hidden="true">✎</span>Alat</button>');
  dock.setAttribute('aria-label', 'Navigasi cepat');
  $('#reader').appendChild(dock);
  dock.addEventListener('click', function (event) {
    var button = event.target.closest('button');
    if (!button) return;
    var act = button.getAttribute('data-act');
    if (act === 'tools') rail.scrollIntoView({ block: 'start' });
    else $(act === 'home' ? '#reader-back' : '#pager-' + act).click();
  });

  /* ---------- Sinkronisasi ---------- */
  function refreshStats() {
    var done = 0, minutes = 0, notes = 0;
    chapters.forEach(function (chapter) {
      if (isDone(chapter)) done += 1;
      else minutes += Number(($('[data-read-time="' + chapter.id + '"]') || {}).textContent) || 0;
      if (read('catatan-' + chapter.id).trim()) notes += 1;
    });
    var percent = Math.round(done / chapters.length * 100);
    $('[data-stat="percent"]').textContent = percent + '%';
    $('[data-stat="done"]').textContent = done + '/' + chapters.length;
    $('[data-stat="left"]').textContent = minutes;
    $('[data-stat="notes"]').textContent = notes;
  }

  /* Bagian yang sedang dibaca: dipakai catatan dan sorotan daftar isi */
  function track() {
    var visible = chapters.filter(function (c) { return !c.hidden; });
    var now = visible[0];
    visible.forEach(function (c) { if (c.getBoundingClientRect().top < window.innerHeight * 0.4) now = c; });
    $$('.material-toc a').forEach(function (a) { a.classList.toggle('is-reading', visible.length > 1 && a.getAttribute('data-material') === now.id); });
    $('[data-act="prev"]', dock).disabled = visible.length > 1 || now === chapters[0];
    $('[data-act="next"]', dock).disabled = visible.length > 1 || now === chapters[chapters.length - 1];
    if (now.id !== noteId || !note.dataset.ready) {
      noteId = now.id;
      note.dataset.ready = '1';
      note.value = read('catatan-' + noteId);
      $('.note-label', rail).textContent = $('h2', now).textContent;
    }
  }

  var observer = new MutationObserver(function () { refreshStats(); applyFilter(); track(); });
  chapters.forEach(function (c) {
    observer.observe(c, { attributes: true, attributeFilter: ['hidden'] });
    observer.observe($('.done-btn', c), { attributes: true, attributeFilter: ['aria-pressed'] });
  });
  observer.observe(page, { attributes: true, attributeFilter: ['data-view'] });
  window.addEventListener('scroll', track, { passive: true });

  drawTimer(); refreshStats(); applyFilter(); track();
})();
