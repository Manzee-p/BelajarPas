(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var plans = {
    15: [{ title: 'Tentukan fokus', detail: 'Pilih satu pertanyaan yang ingin dijawab.', part: 2 }, { title: 'Pelajari inti', detail: 'Baca satu bagian dan periksa satu contoh.', part: 5 }, { title: 'Ingat tanpa melihat', detail: 'Tutup catatan, lalu tulis gagasan utama.', part: 5 }, { title: 'Cek dan rencanakan', detail: 'Periksa jawaban dan catat yang perlu diulang.', part: 3 }],
    30: [{ title: 'Tentukan fokus', detail: 'Pilih sasaran kecil dan siapkan bahan belajar.', part: 5 }, { title: 'Pelajari satu bagian', detail: 'Baca dengan tujuan dan kerjakan contoh.', part: 10 }, { title: 'Ingat tanpa melihat', detail: 'Tutup catatan, jawab pertanyaan atau buat ringkasan.', part: 10 }, { title: 'Cek dan rencanakan', detail: 'Periksa pemahaman dan tentukan pengulangan berikutnya.', part: 5 }],
    45: [{ title: 'Tentukan fokus', detail: 'Pilih sasaran kecil dan siapkan bahan belajar.', part: 5 }, { title: 'Pelajari inti', detail: 'Baca dua bagian pendek dan amati contohnya.', part: 15 }, { title: 'Jeda singkat', detail: 'Berdiri, minum, dan istirahatkan mata.', part: 5 }, { title: 'Ingat dan terapkan', detail: 'Jawab latihan atau jelaskan kembali tanpa catatan.', part: 15 }, { title: 'Cek dan rencanakan', detail: 'Tinjau jawaban dan catat bagian yang perlu diulang.', part: 5 }]
  };
  var duration = 30, remaining = 1800, timer = null, running = false;
  var topic = $('session-topic'), goal = $('session-goal'), list = $('session-steps');
  var reflectionForm = $('reflection-form'), reflectionInput = $('reflection-input'), reflectionKind = $('reflection-kind');
  var reflectionList = $('reflection-list'), reflectionDialog = $('reflection-dialog'), reflectionEditForm = $('reflection-edit-form');
  var reflectionNotes = [], editingNoteId = '';
  function save(key, value) { try { localStorage.setItem('belajarpas-session-' + key, value); } catch (e) {} }
  function load(key) { try { return localStorage.getItem('belajarpas-session-' + key) || ''; } catch (e) { return ''; } }
  function persistNotes() { save('notes', JSON.stringify(reflectionNotes)); }
  function renderNotes() {
    reflectionList.replaceChildren();
    reflectionNotes.forEach(function (note) {
      var item = document.createElement('li'), checkLabel = document.createElement('label'), checkbox = document.createElement('input');
      var body = document.createElement('div'), type = document.createElement('span'), text = document.createElement('p'), actions = document.createElement('div');
      item.className = 'reflection-item' + (note.done ? ' is-done' : ''); item.dataset.id = note.id;
      checkLabel.className = 'reflection-check'; checkLabel.setAttribute('aria-label', (note.done ? 'Tandai belum selesai: ' : 'Tandai selesai: ') + note.text);
      checkbox.type = 'checkbox'; checkbox.checked = Boolean(note.done); checkbox.dataset.action = 'toggle'; checkbox.setAttribute('aria-label', (note.done ? 'Tandai belum selesai: ' : 'Tandai selesai: ') + note.text); checkLabel.append(checkbox);
      body.className = 'reflection-note'; type.className = 'reflection-type'; type.textContent = note.kind === 'review' ? 'Perlu kuulang' : 'Sudah kupahami'; text.textContent = note.text; body.append(type, text);
      actions.className = 'reflection-actions';
      [['edit', 'Ubah'], ['delete', 'Hapus']].forEach(function (entry) { var button = document.createElement('button'); button.type = 'button'; button.dataset.action = entry[0]; button.textContent = entry[1]; button.setAttribute('aria-label', entry[1] + ' catatan: ' + note.text); actions.append(button); });
      item.append(checkLabel, body, actions); reflectionList.append(item);
    });
    $('reflection-empty').hidden = reflectionNotes.length > 0;
    var complete = reflectionNotes.filter(function (note) { return note.done; }).length;
    $('reflection-count').textContent = reflectionNotes.length + ' catatan · ' + complete + ' selesai';
  }
  function newNoteId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function phaseData() {
    var items = plans[duration], used = duration * 60 - remaining, elapsed = 0;
    for (var i = 0; i < items.length; i++) { elapsed += items[i].part * 60; if (used < elapsed) return { index: i, item: items[i] }; }
    return { index: items.length - 1, item: items[items.length - 1] };
  }
  function renderPlan() {
    list.replaceChildren();
    plans[duration].forEach(function (item, index) {
      var li = document.createElement('li'), body = document.createElement('div'), title = document.createElement('strong'), detail = document.createElement('p'), time = document.createElement('time');
      title.textContent = item.title; detail.textContent = item.detail; time.textContent = item.part + ' mnt'; body.append(title, detail); li.append(body, time); li.dataset.index = index; list.append(li);
    });
    $('plan-summary').textContent = duration + ' menit dibagi menjadi langkah yang bisa kamu selesaikan satu per satu.';
    draw();
  }
  function draw() {
    var mins = Math.floor(remaining / 60), secs = remaining % 60;
    $('clock-time').textContent = String(mins).padStart(2, '0') + ':' + String(secs).padStart(2, '0');
    $('clock-topic').textContent = topic.value.trim() || 'Pilih tujuan untuk mulai';
    var percent = Math.round((duration * 60 - remaining) / (duration * 60) * 100);
    $('clock-progress').style.width = percent + '%'; document.querySelector('.clock-progress').setAttribute('aria-valuenow', percent);
    var phase = phaseData();
    $('clock-stage').textContent = running ? phase.item.title + ': ' + phase.item.detail : remaining === 0 ? 'Sesi selesai. Catat apa yang sudah kamu pahami.' : phase.item.title + ': ' + phase.item.detail;
    $('session-state').textContent = remaining === 0 ? 'Selesai' : running ? 'Sedang fokus' : percent ? 'Dijeda' : 'Belum dimulai';
    $('session-toggle').textContent = remaining === 0 ? 'Mulai sesi baru' : running ? 'Jeda' : percent ? 'Lanjutkan' : 'Mulai sesi';
    Array.prototype.forEach.call(list.children, function (li, index) { li.classList.toggle('is-current', index === phase.index && remaining > 0); li.classList.toggle('is-done', index < phase.index || remaining === 0); });
    if (remaining === 0) $('clock-note').textContent = 'Sesi selesai. Lihat kembali tujuanmu dan isi refleksi di bawah.';
  }
  function stop() { window.clearInterval(timer); timer = null; running = false; }
  function start() {
    if (!topic.value.trim() || !goal.value.trim()) { $('clock-note').textContent = 'Isi topik dan tujuan kecil terlebih dahulu.'; (topic.value.trim() ? goal : topic).focus(); return; }
    if (remaining === 0) remaining = duration * 60;
    running = true; save('topic', topic.value); save('goal', goal.value); draw();
    timer = window.setInterval(function () { remaining = Math.max(0, remaining - 1); draw(); if (!remaining) stop(); }, 1000);
  }
  var params = new URLSearchParams(window.location.search);
  topic.value = params.get('topic') || load('topic'); goal.value = load('goal');
  try {
    var savedNotes = JSON.parse(localStorage.getItem('belajarpas-session-notes') || 'null');
    if (Array.isArray(savedNotes)) reflectionNotes = savedNotes.filter(function (note) { return note && typeof note.text === 'string' && note.text.trim(); });
    else {
      [['understood', 'understood'], ['review', 'review']].forEach(function (entry) {
        var oldText = localStorage.getItem('belajarpas-session-' + entry[0]);
        if (oldText && oldText.trim()) reflectionNotes.push({ id: newNoteId(), text: oldText.trim(), kind: entry[1], done: false });
      });
    }
  } catch (e) { reflectionNotes = []; }
  renderNotes(); if (reflectionNotes.length) persistNotes();
  [topic, goal].forEach(function (field) { field.addEventListener('input', function () { save(field.id === 'session-topic' ? 'topic' : 'goal', field.value); draw(); }); });
  Array.prototype.forEach.call(document.querySelectorAll('input[name="duration"]'), function (radio) { radio.addEventListener('change', function () { if (running) { document.querySelector('input[name="duration"][value="' + duration + '"]').checked = true; $('clock-note').textContent = 'Jeda timer untuk mengubah lama sesi.'; return; } duration = Number(radio.value); remaining = duration * 60; renderPlan(); }); });
  $('session-toggle').addEventListener('click', function () { if (running) { stop(); draw(); } else start(); });
  $('session-reset').addEventListener('click', function () { stop(); remaining = duration * 60; $('clock-note').textContent = 'Timer berjalan di halaman ini. Kamu bisa jeda kapan saja.'; draw(); });
  reflectionForm.addEventListener('submit', function (event) {
    event.preventDefault(); var text = reflectionInput.value.trim();
    if (!text) { reflectionInput.focus(); $('reflection-status').textContent = 'Tulis catatan terlebih dahulu.'; return; }
    reflectionNotes.unshift({ id: newNoteId(), text: text, kind: reflectionKind.value, done: false });
    persistNotes(); renderNotes(); reflectionInput.value = ''; reflectionInput.focus(); $('reflection-status').textContent = 'Catatan ditambahkan dan tersimpan di perangkat ini.';
  });
  reflectionList.addEventListener('change', function (event) {
    if (event.target.dataset.action !== 'toggle') return;
    var item = event.target.closest('.reflection-item'), note = reflectionNotes.find(function (entry) { return entry.id === item.dataset.id; });
    if (!note) return;
    note.done = event.target.checked; persistNotes(); renderNotes();
    var restored = reflectionList.querySelector('[data-id="' + note.id + '"] input[type="checkbox"]'); if (restored) restored.focus({ preventScroll: true });
    $('reflection-status').textContent = note.done ? 'Catatan ditandai selesai.' : 'Catatan ditandai belum selesai.';
  });
  reflectionList.addEventListener('click', function (event) {
    var button = event.target.closest('button[data-action]'); if (!button) return;
    var item = button.closest('.reflection-item');
    if (button.dataset.action === 'delete') {
      reflectionNotes = reflectionNotes.filter(function (note) { return note.id !== item.dataset.id; });
      persistNotes(); renderNotes(); $('reflection-status').textContent = 'Catatan dihapus.'; reflectionInput.focus({ preventScroll: true }); return;
    }
    var note = reflectionNotes.find(function (entry) { return entry.id === item.dataset.id; }); if (!note) return;
    editingNoteId = note.id; reflectionEditForm.elements.text.value = note.text; reflectionDialog.showModal(); reflectionEditForm.elements.text.focus();
  });
  reflectionEditForm.addEventListener('submit', function (event) {
    event.preventDefault(); var text = reflectionEditForm.elements.text.value.trim(); if (!text) return;
    var note = reflectionNotes.find(function (entry) { return entry.id === editingNoteId; }); if (!note) return;
    note.text = text; persistNotes(); renderNotes(); reflectionDialog.close(); $('reflection-status').textContent = 'Perubahan catatan disimpan.';
    var editButton = reflectionList.querySelector('[data-id="' + note.id + '"] [data-action="edit"]'); if (editButton) editButton.focus({ preventScroll: true });
  });
  $('reflection-cancel').addEventListener('click', function () { reflectionDialog.close(); });
  renderPlan();
})();
