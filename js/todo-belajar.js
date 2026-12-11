(function () {
  'use strict';
  var KEY = 'belajarpas-study-tasks-v1';   // kunci lama, supaya tugas tersimpan tetap terbaca
  var LOG_KEY = 'belajarpas-study-log-v1'; // catatan tugas selesai untuk grafik dan beruntun
  var $ = function (id) { return document.getElementById(id); };
  var form = $('task-form'), editForm = $('edit-form'), dialog = $('edit-dialog'), list = $('task-list');
  var search = $('task-search'), sort = $('task-sort'), toast = $('toast');
  var filters = Array.from(document.querySelectorAll('[data-filter]'));
  var activeFilter = 'all', tasks = [], log = {}, sequence = 0, freshId = '', editingId = '', undoItems = [], toastTimer = 0;
  var openSteps = {};

  function isoDate(offset) { var d = new Date(); d.setDate(d.getDate() + (offset || 0)); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
  function uid() { return Date.now().toString(36) + '-' + (++sequence).toString(36) + Math.random().toString(36).slice(2, 6); }
  function load(key, fallback) { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(tasks)); localStorage.setItem(LOG_KEY, JSON.stringify(log)); }
    catch (e) { $('form-note').textContent = 'Penyimpanan tidak tersedia. Daftar ini hanya ada selama halaman terbuka.'; }
  }
  function clean(raw) {
    if (!raw || typeof raw.title !== 'string' || !raw.title.trim()) return null;
    var date = /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : '';
    return {
      id: String(raw.id || uid()), title: raw.title.trim(), subject: String(raw.subject || ''), kind: String(raw.kind || 'Materi'),
      priority: ['high', 'low'].indexOf(raw.priority) >= 0 ? raw.priority : 'normal', minutes: Number(raw.minutes) || 25, date: date,
      done: Boolean(raw.done), created: Number(raw.created) || Date.now(), updatedDate: String(raw.updatedDate || ''),
      steps: Array.isArray(raw.steps) ? raw.steps.filter(function (s) { return s && s.t; }).map(function (s) { return { t: String(s.t), done: Boolean(s.done) }; }) : []
    };
  }
  function parseSteps(text, old) {
    return String(text || '').split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 20).map(function (t) {
      return { t: t, done: (old || []).some(function (s) { return s.t === t && s.done; }) };
    });
  }
  function isLate(task) { return !task.done && task.date && task.date < isoDate(); }
  function rank(task) { return task.priority === 'high' ? 0 : task.priority === 'normal' ? 1 : 2; }
  function byDate(a, b) { return (a.date || '9999').localeCompare(b.date || '9999'); }
  function matches(task, filter) {
    return filter === 'all' || (filter === 'today' && !task.done && task.date === isoDate()) || (filter === 'late' && isLate(task)) || (filter === 'open' && !task.done) || (filter === 'done' && task.done);
  }
  function el(tag, className, text) { var node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; }
  function icon(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); svg.classList.add('todo-icon');
    use.setAttribute('href', '#todo-icon-' + name); svg.append(use); return svg;
  }
  function badge(iconName, text, className) { var span = el('span', className || ''); span.append(icon(iconName), document.createTextNode(' ' + text)); return span; }
  function action(name, iconName, label) { var b = el('button'); b.type = 'button'; b.append(icon(iconName)); b.dataset.action = name; b.title = label; b.setAttribute('aria-label', label); return b; }

  function taskNode(task) {
    var li = el('li', 'task p-' + task.priority + (task.done ? ' is-done' : '') + (task.id === freshId ? ' is-new' : '')); li.dataset.id = task.id;
    var check = el('button', 'check'); check.type = 'button'; if (task.done) check.append(icon('check')); check.dataset.action = 'toggle';
    check.setAttribute('aria-pressed', String(task.done)); check.setAttribute('aria-label', (task.done ? 'Tandai belum selesai: ' : 'Tandai selesai: ') + task.title);
    var body = el('div'), tags = el('div', 'tags'); body.append(el('h3', '', task.title), tags);
    var when = !task.date ? 'Tanpa target' : task.date === isoDate() ? 'Hari ini' : task.date === isoDate(1) ? 'Besok' : new Date(task.date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    tags.append(badge('tag', task.subject || 'Umum'), el('span', '', task.kind), badge(task.priority === 'high' ? 'flame' : task.priority === 'low' ? 'leaf' : 'pin', { high: 'Penting', normal: 'Biasa', low: 'Santai' }[task.priority]),
      badge(isLate(task) ? 'alert' : 'calendar', (isLate(task) ? 'Terlewat · ' : '') + when, isLate(task) ? 'late' : ''), badge('clock', task.minutes + ' menit'));
    if (task.steps.length) {
      var details = el('details', 'steps'); details.open = Boolean(openSteps[task.id]);
      details.append(el('summary', '', 'Langkah kecil ' + task.steps.filter(function (s) { return s.done; }).length + '/' + task.steps.length));
      details.addEventListener('toggle', function () { openSteps[task.id] = details.open; });
      task.steps.forEach(function (step, i) {
        var label = el('label'), box = el('input'); box.type = 'checkbox'; box.checked = step.done; box.dataset.step = i;
        label.append(box, el('span', '', step.t)); details.append(label);
      });
      body.append(details);
    }
    var actions = el('div', 'actions'), focus = el('a', '', '▶ Fokus');
    focus.href = 'session.html?topic=' + encodeURIComponent(task.subject || task.title); focus.setAttribute('aria-label', 'Mulai sesi fokus untuk ' + task.title);
    actions.append(focus, action('edit', 'pencil', 'Ubah tugas'), action('copy', 'copy', 'Duplikat tugas'), action('delete', 'trash', 'Hapus tugas'));
    li.append(check, body, actions);
    return li;
  }

  function renderWeek() {
    var counts = [], i;
    for (i = -6; i <= 0; i++) {
      var day = isoDate(i);
      counts.push({ day: day, n: Object.keys(log).filter(function (id) { return log[id] === day; }).length });
    }
    var max = Math.max.apply(null, counts.map(function (c) { return c.n; }).concat(1));
    $('week').replaceChildren.apply($('week'), counts.map(function (c) {
      var li = el('li'), track = el('div'), bar = el('i'), name = new Date(c.day + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'short' });
      bar.style.height = (c.n / max * 100) + '%'; track.append(bar);
      li.setAttribute('aria-label', name + ': ' + c.n + ' tugas selesai'); li.append(el('b', '', c.n), track, el('span', '', name));
      return li;
    }));
  }

  function render() {
    var q = search.value.trim().toLocaleLowerCase('id');
    var visible = tasks.filter(function (t) { return matches(t, activeFilter) && (!q || (t.title + ' ' + t.subject + ' ' + t.kind).toLocaleLowerCase('id').indexOf(q) >= 0); }).sort(function (a, b) {
      if (sort.value === 'time') return a.minutes - b.minutes;
      if (sort.value === 'newest') return b.created - a.created;
      if (sort.value === 'date') return byDate(a, b) || b.created - a.created;
      return a.done - b.done || rank(a) - rank(b) || byDate(a, b);
    });
    list.replaceChildren.apply(list, visible.map(taskNode)); freshId = '';
    $('empty-state').hidden = visible.length > 0;
    $('empty-state').querySelector('h3').textContent = tasks.length ? 'Tidak ada tugas yang cocok' : 'Daftarmu masih kosong';

    filters.forEach(function (b) { $('count-' + b.dataset.filter).textContent = tasks.filter(function (t) { return matches(t, b.dataset.filter); }).length; });
    var done = tasks.filter(function (t) { return t.done; }).length, open = tasks.filter(function (t) { return !t.done; });
    var pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    $('ring-pct').textContent = pct + '%'; $('ring-fill').style.strokeDashoffset = 314.16 * (1 - pct / 100); $('ring-fill').style.opacity = pct ? 1 : 0;
    document.querySelector('.ring').setAttribute('aria-valuenow', pct);
    $('progress-label').textContent = done + ' dari ' + tasks.length + ' tugas';
    var minutes = open.reduce(function (sum, t) { return sum + t.minutes; }, 0);
    $('remaining-time').textContent = minutes >= 60 ? Math.floor(minutes / 60) + ' j ' + (minutes % 60) + ' m' : minutes + ' mnt';
    var days = Object.keys(log).map(function (id) { return log[id]; });
    $('done-count').textContent = days.filter(function (d) { return d === isoDate(); }).length;
    var streak = 0, offset = days.indexOf(isoDate()) >= 0 ? 0 : -1;
    while (days.indexOf(isoDate(offset - streak)) >= 0) streak++;
    $('streak').textContent = streak + ' hari';
    $('overdue-count').textContent = tasks.filter(isLate).length;

    var next = open.slice().sort(function (a, b) { return Number(isLate(b)) - Number(isLate(a)) || rank(a) - rank(b) || byDate(a, b); })[0];
    $('next-title').textContent = next ? next.title : tasks.length ? 'Semua beres. Waktunya istirahat.' : 'Tambahkan tugas pertamamu';
    $('next-focus').hidden = !next;
    if (next) $('next-focus').href = 'session.html?topic=' + encodeURIComponent(next.subject || next.title);
    $('motivation').textContent = !tasks.length ? 'Tuangkan yang perlu dipelajari, lalu kerjakan satu per satu.' : open.length ? open.length + ' tugas menunggu. Mulai dari satu dulu.' : 'Keren, semua tugas di daftar sudah selesai.';
    var subjects = Array.from(new Set(tasks.map(function (t) { return t.subject; }).filter(Boolean)));
    $('subject-options').replaceChildren.apply($('subject-options'), subjects.map(function (s) { var o = el('option'); o.value = s; return o; }));
    renderWeek();
  }

  function confetti() {
    var colors = ['#ffc27d', '#2f6b56', '#d9643a', '#3f7f9f', '#8a6bbd'];
    for (var i = 0; i < 60; i++) {
      var bit = el('span', 'confetti'); bit.setAttribute('aria-hidden', 'true');
      bit.style.left = Math.random() * 100 + 'vw'; bit.style.background = colors[i % colors.length]; bit.style.animationDelay = Math.random() * .6 + 's';
      document.querySelector('.todo-page').append(bit); setTimeout(function (node) { node.remove(); }, 3200, bit);
    }
  }
  function showUndo(removed, message) {
    undoItems = removed; toast.firstElementChild.textContent = message; toast.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toast.hidden = true; undoItems = []; }, 8000);
  }
  function remove(ids, message) {
    var removed = tasks.filter(function (t) { return ids.indexOf(t.id) >= 0; });
    tasks = tasks.filter(function (t) { return ids.indexOf(t.id) < 0; });
    save(); render(); showUndo(removed, message);
  }
  toast.querySelector('button').addEventListener('click', function () {
    tasks = undoItems.concat(tasks); undoItems = []; toast.hidden = true; save(); render(); $('list-message').textContent = 'Tugas dikembalikan.';
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var data = Object.fromEntries(new FormData(form)); data.steps = parseSteps(data.steps);
    var task = clean(data); if (!task) { $('task-title').focus(); return; }
    tasks.unshift(task); freshId = task.id; form.reset();
    activeFilter = 'all'; search.value = ''; filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === 'all')); });
    $('form-note').textContent = 'Tugas ditambahkan ke daftar.'; save(); render();
  });
  list.addEventListener('click', function (event) {
    var button = event.target.closest('[data-action]'); if (!button) return;
    var item = button.closest('.task'), task = tasks.find(function (t) { return t.id === item.dataset.id; }); if (!task) return;
    var name = button.dataset.action;
    if (name === 'toggle') {
      task.done = !task.done; task.updatedDate = task.done ? isoDate() : '';
      if (task.done) log[task.id] = isoDate(); else delete log[task.id];
      freshId = task.id; save(); render();
      if (task.done && tasks.every(function (t) { return t.done; })) confetti();
      var again = list.querySelector('[data-id="' + CSS.escape(task.id) + '"] .check'); (again || search).focus({ preventScroll: true });
    } else if (name === 'delete') {
      item.classList.add('is-leaving'); button.disabled = true;
      setTimeout(function () { remove([task.id], 'Tugas dihapus.'); }, 260);
    } else if (name === 'copy') {
      var copy = clean(Object.assign({}, task, { id: uid(), done: false, updatedDate: '', created: Date.now(), steps: task.steps.map(function (s) { return { t: s.t }; }) }));
      tasks.unshift(copy); freshId = copy.id; save(); render(); $('list-message').textContent = 'Tugas diduplikat.';
    } else {
      editingId = task.id;
      ['title', 'subject', 'kind', 'priority', 'minutes', 'date'].forEach(function (key) { editForm.elements[key].value = task[key]; });
      editForm.elements.steps.value = task.steps.map(function (s) { return s.t; }).join('\n');
      dialog.showModal();
    }
  });
  list.addEventListener('change', function (event) {
    if (event.target.dataset.step === undefined) return;
    var id = event.target.closest('.task').dataset.id, index = Number(event.target.dataset.step);
    var task = tasks.find(function (t) { return t.id === id; });
    task.steps[index].done = event.target.checked; openSteps[id] = true; save(); render();
    var box = list.querySelector('[data-id="' + CSS.escape(id) + '"] [data-step="' + index + '"]'); if (box) box.focus({ preventScroll: true });
  });
  editForm.addEventListener('submit', function (event) {
    var data = Object.fromEntries(new FormData(editForm));
    if (!data.title.trim()) { event.preventDefault(); editForm.elements.title.value = ''; editForm.reportValidity(); return; }
    tasks = tasks.map(function (t) { return t.id === editingId ? clean(Object.assign({}, t, data, { steps: parseSteps(data.steps, t.steps) })) : t; });
    freshId = editingId; save(); render(); $('list-message').textContent = 'Perubahan disimpan.';
  });
  $('edit-cancel').addEventListener('click', function () { dialog.close(); });
  $('clear-done').addEventListener('click', function () {
    var ids = tasks.filter(function (t) { return t.done; }).map(function (t) { return t.id; });
    if (!ids.length) { $('list-message').textContent = 'Belum ada tugas selesai untuk dihapus.'; return; }
    remove(ids, ids.length + ' tugas selesai dihapus.');
  });

  document.querySelectorAll('[data-template]').forEach(function (b) { b.addEventListener('click', function () { $('task-title').value = b.dataset.template; $('task-kind').value = b.dataset.kind; $('task-title').focus(); }); });
  document.querySelectorAll('[data-days]').forEach(function (b) { b.addEventListener('click', function () { $('task-date').value = isoDate(Number(b.dataset.days)); }); });
  filters.forEach(function (b) { b.addEventListener('click', function () { activeFilter = b.dataset.filter; filters.forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); }); $('list-message').textContent = ''; render(); }); });
  search.addEventListener('input', render); sort.addEventListener('change', render);
  function writeNew() { $('compose').scrollIntoView({ behavior: 'smooth', block: 'start' }); $('task-title').focus({ preventScroll: true }); }
  $('empty-add').addEventListener('click', writeNew); $('fab').addEventListener('click', writeNew);
  document.addEventListener('keydown', function (event) {
    if (dialog.open || event.ctrlKey || event.metaKey || event.altKey || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (event.key === '/') { event.preventDefault(); search.focus(); }
    if (event.key === 'n' || event.key === 'N') { event.preventDefault(); writeNew(); }
  });

  $('export').addEventListener('click', function () {
    var link = el('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify({ tasks: tasks, log: log }, null, 2)], { type: 'application/json' }));
    link.download = 'belajarpas-tugas-' + isoDate() + '.json'; link.click(); setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  });
  $('import').addEventListener('click', function () { $('import-file').click(); });
  $('import-file').addEventListener('change', function () {
    var input = this, file = input.files[0]; if (!file) return;
    file.text().then(function (text) {
      var data = JSON.parse(text), incoming = (Array.isArray(data) ? data : data.tasks).map(clean).filter(Boolean);
      var known = tasks.map(function (t) { return t.id; });
      var added = incoming.filter(function (t) { return known.indexOf(t.id) < 0; });
      tasks = tasks.concat(added); log = Object.assign({}, data.log || {}, log); save(); render();
      $('list-message').textContent = added.length + ' tugas diimpor.';
    }).catch(function () { $('list-message').textContent = 'File tidak bisa dibaca. Pilih file hasil ekspor.'; }).then(function () { input.value = ''; });
  });

  var hour = new Date().getHours();
  $('greeting').textContent = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
  $('today-label').textContent = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  $('task-date').min = isoDate();
  var stored = load(KEY, []);
  tasks = (Array.isArray(stored) ? stored : []).map(clean).filter(Boolean);
  log = load(LOG_KEY, {});
  tasks.forEach(function (t) { if (t.done && t.updatedDate && !log[t.id]) log[t.id] = t.updatedDate; });
  save(); render();
})();
