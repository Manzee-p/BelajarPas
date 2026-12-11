(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function iconMarkup(name) { return '<svg class="game-icon icon-' + name + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#icon-' + name + '"/></svg>'; }
  var reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  function setStat(id, value) {
    var el = $(id);
    if (el.textContent === String(value)) return;
    el.textContent = value; restart(el, 'bump');
  }
  function restart(el, name) { el.classList.remove(name); void el.offsetWidth; el.classList.add(name); }
  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var temp = list[i]; list[i] = list[j]; list[j] = temp; }
    return list;
  }
  function confetti() {
    if (reducedQuery.matches) return;
    // Popover berada di lapisan teratas, jadi konfeti tampil di atas dialog juga.
    var layer = document.createElement('div'); layer.className = 'confetti-layer'; layer.setAttribute('aria-hidden', 'true');
    document.body.append(layer);
    if (layer.showPopover) { layer.popover = 'manual'; layer.showPopover(); }
    window.setTimeout(function () { layer.remove(); }, 4000);
    var palette = ['#ffb070', '#ffd66b', '#5b4bc4', '#d9599b', '#3aa981', '#3c8dcc'];
    for (var i = 0; i < 70; i++) {
      var bit = document.createElement('span'); bit.className = 'confetti';
      bit.style.left = Math.random() * 100 + 'vw'; bit.style.background = palette[i % palette.length];
      bit.style.animationDelay = Math.random() * .5 + 's';
      bit.style.setProperty('--time', (1.6 + Math.random() * 1.6) + 's');
      bit.style.setProperty('--drift', (Math.random() * 160 - 80) + 'px');
      layer.append(bit);
    }
  }
  var soundOn = false;
  var soundButtons = Array.from(document.querySelectorAll('.sound-toggle'));
  soundButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      soundOn = !soundOn;
      soundButtons.forEach(function (b) { b.setAttribute('aria-pressed', String(soundOn)); b.innerHTML = iconMarkup(soundOn ? 'sound' : 'mute') + (soundOn ? ' Suara aktif' : ' Suara mati'); });
    });
  });
  var audioContext = null;
  function beep(from, to, length, volume) {
    var AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!soundOn || !AudioCtor) return;
    try {
      audioContext = audioContext || new AudioCtor();
      if (audioContext.state === 'suspended') audioContext.resume();
      var oscillator = audioContext.createOscillator(); var gain = audioContext.createGain(); var now = audioContext.currentTime;
      oscillator.frequency.setValueAtTime(from, now); oscillator.frequency.exponentialRampToValueAtTime(to, now + length);
      gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + length);
      oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(); oscillator.stop(now + length + .01);
    } catch (_) { /* The games still work when the browser blocks audio. */ }
  }

  var tabs = Array.from(document.querySelectorAll('.game-tab'));
  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () { showGame(index, false); });
    tab.addEventListener('keydown', function (event) {
      var next = event.key === 'ArrowRight' ? (index + 1) % tabs.length : event.key === 'ArrowLeft' ? (index - 1 + tabs.length) % tabs.length : -1;
      if (next >= 0) { event.preventDefault(); showGame(next, true); }
    });
  });
  function showGame(index, focus) {
    tabs.forEach(function (tab, i) {
      var selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      var panel = document.getElementById(tab.getAttribute('aria-controls'));
      panel.hidden = !selected;
      if (selected) {
        panel.classList.remove('is-entering');
        void panel.offsetWidth;
        panel.classList.add('is-entering');
      }
    });
    if (focus) tabs[index].focus();
  }

  var canvas = document.getElementById('wheel-canvas');
  var ctx = canvas.getContext('2d');
  var entries = document.getElementById('wheel-entries');
  var spinButton = document.getElementById('spin-wheel');
  var spinButtons = [spinButton].concat(['add-entry', 'shuffle-entries', 'sort-entries', 'clear-entries', 'restore-entries'].map($));
  var result = document.getElementById('wheel-result');
  var entryCount = document.getElementById('wheel-count');
  var historyList = document.getElementById('spin-history');
  var historyCount = document.getElementById('history-count');
  var wheelStage = document.querySelector('.wheel-stage');
  var newEntry = document.getElementById('new-entry');
  var winnerDialog = document.getElementById('winner-dialog');
  var winnerName = document.getElementById('winner-name');
  var defaultEntries = ['Buat peta konsep', 'Baca ringkasan', 'Jelaskan materi', 'Kerjakan 3 soal', 'Buat flashcard', 'Cari contoh nyata', 'Ulang catatan', 'Istirahat 5 menit'];
  var colors = ['#2f6b56', '#c25a32', '#5b4bc4', '#b8468a', '#1f6f8b', '#9a6a0c', '#3d7d3d', '#a8434a', '#3f62a8', '#76508f'];
  var spinning = false;
  var currentRotation = 0;
  var winnerIndex = -1;
  var winnerValue = '';
  var lastSpinTrigger = spinButton;
  var history = [];
  var spinCount = 0;
  var dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2));
  if (canvas && ctx) { canvas.width = 360 * dpr; canvas.height = 360 * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function getEntries() { return entries.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 100); }
  function updateEntryCount() { var count = entries.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean).length; entryCount.textContent = Math.min(count, 100) + ' / 100'; setStat('stat-options', Math.min(count, 100)); }
  function writeEntries(list, message) {
    entries.value = list.join('\n'); winnerIndex = -1; updateEntryCount(); drawWheel();
    result.textContent = message || (list.length < 2 ? 'Tambahkan minimal dua pilihan dulu.' : 'Pilihan diperbarui. Siap menentukan aktivitas?');
  }
  function drawWheel() {
    if (!ctx) return;
    var list = getEntries();
    var center = 180;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var radius = center - 5;
    ctx.clearRect(0, 0, 360, 360);
    if (!list.length) { ctx.fillStyle = '#e8eee7'; ctx.beginPath(); ctx.arc(center, center, radius, 0, Math.PI * 2); ctx.fill(); return; }
    var arc = Math.PI * 2 / list.length;
    list.forEach(function (label, i) {
      var start = -Math.PI / 2 + i * arc;
      ctx.beginPath(); ctx.moveTo(center, center); ctx.arc(center, center, radius, start, start + arc); ctx.closePath();
      ctx.fillStyle = colors[i === list.length - 1 && i % colors.length === 0 && i ? 1 : i % colors.length]; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; ctx.stroke();
      if (i === winnerIndex) { ctx.beginPath(); ctx.arc(center, center, radius - 3, start + .04, start + arc - .04); ctx.strokeStyle = '#fff8e9'; ctx.lineWidth = 5; ctx.stroke(); }
      ctx.save(); ctx.translate(center, center); ctx.rotate(start + arc / 2); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      if (list.length <= 16) {
        ctx.fillStyle = '#fffdf7'; ctx.font = '700 13px DM Sans, sans-serif';
        var text = label.length > 15 ? label.slice(0, 14) + '…' : label; ctx.fillText(text, radius - 18, 0);
      }
      ctx.restore();
    });
    ctx.beginPath(); ctx.arc(center, center, 27, 0, Math.PI * 2); ctx.fillStyle = '#fffefa'; ctx.fill(); ctx.strokeStyle = '#7a8983'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(center, center, 7, 0, Math.PI * 2); ctx.fillStyle = '#2f6b56'; ctx.fill();
  }
  function addHistory(label) {
    history.unshift(label); history = history.slice(0, 6); renderHistory();
  }
  function renderHistory() {
    historyCount.textContent = history.length + ' / 6'; historyList.replaceChildren();
    if (!history.length) { var empty = document.createElement('li'); empty.className = 'history-empty'; empty.textContent = 'Belum ada hasil.'; historyList.append(empty); return; }
    history.forEach(function (item, index) {
      var row = document.createElement('li'); var number = document.createElement('span'); var text = document.createElement('span');
      number.className = 'history-number'; number.textContent = String(index + 1).padStart(2, '0'); text.textContent = item;
      row.append(number, text); historyList.append(row);
    });
  }
  function playTick() { beep(920, 520, .04, .045); }
  function easeOutQuint(t) { return 1 - Math.pow(1 - t, 5); }
  function setRotation(degrees) { canvas.style.transform = 'rotate(' + degrees + 'deg)'; }
  if (entries) {
    entries.addEventListener('input', function () {
      var allEntries = entries.value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
      if (allEntries.length > 100) { entries.value = allEntries.slice(0, 100).join('\n'); result.textContent = 'Batasnya 100 pilihan. Baris tambahan sudah dipotong.'; }
      winnerIndex = -1; updateEntryCount();
      drawWheel();
      if (allEntries.length <= 100) result.textContent = getEntries().length < 2 ? 'Isi minimal dua aktivitas agar roda bisa diputar.' : 'Pilihan diperbarui. Siap menentukan aktivitas?';
    });
    updateEntryCount(); drawWheel();
  }
  document.getElementById('add-entry').addEventListener('click', function () {
    var value = newEntry.value.trim(); var list = getEntries();
    if (!value) { newEntry.focus(); result.textContent = 'Tulis pilihan baru terlebih dahulu.'; return; }
    if (list.length >= 100) { result.textContent = 'Daftar sudah mencapai batas 100 pilihan.'; return; }
    list.push(value); writeEntries(list, 'Pilihan ditambahkan.'); newEntry.value = ''; newEntry.focus();
  });
  newEntry.addEventListener('keydown', function (event) { if (event.key === 'Enter') { event.preventDefault(); document.getElementById('add-entry').click(); } });
  document.getElementById('shuffle-entries').addEventListener('click', function () { writeEntries(shuffle(getEntries()), 'Urutan pilihan diacak.'); });
  document.getElementById('sort-entries').addEventListener('click', function () { writeEntries(getEntries().sort(function (a, b) { return a.localeCompare(b, 'id'); }), 'Pilihan diurutkan A–Z.'); });
  document.getElementById('clear-entries').addEventListener('click', function () { writeEntries([], 'Daftar dikosongkan. Tambahkan minimal dua pilihan untuk memutar roda.'); });
  document.getElementById('restore-entries').addEventListener('click', function () { writeEntries(defaultEntries.slice(), 'Pilihan contoh dipulihkan.'); });
  document.getElementById('clear-history').addEventListener('click', function () { history = []; renderHistory(); });
  var lights = $('wheel-lights');
  for (var l = 0; l < 24; l++) {
    var bulb = document.createElement('i'); var angle = l / 24 * Math.PI * 2;
    bulb.style.left = (50 + 47.3 * Math.sin(angle)) + '%'; bulb.style.top = (50 - 47.3 * Math.cos(angle)) + '%';
    lights.append(bulb);
  }
  function spinWheel(trigger) {
    var list = getEntries();
    if (spinning) return;
    if (list.length < 2) { result.textContent = 'Tambahkan minimal dua pilihan dulu.'; return; }
    lastSpinTrigger = trigger || spinButton;
    spinning = true; winnerIndex = -1; entries.disabled = true; wheelStage.classList.add('is-spinning'); result.classList.remove('is-result');
    spinButtons.forEach(function (b) { b.disabled = true; }); result.textContent = 'Rodanya sedang berputar…';
    var selected = Math.floor(Math.random() * list.length); var arcDegrees = 360 / list.length;
    var target = (360 - (selected + .5) * arcDegrees) % 360;
    var remainder = (target - (currentRotation % 360) + 360) % 360;
    var startRotation = currentRotation; var endRotation = currentRotation + (5 + Math.floor(Math.random() * 3)) * 360 + remainder;
    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) endRotation = startRotation + remainder;
    var duration = reducedMotion ? 180 : 5200;
    var startedAt = 0; var previousTick = Math.floor(startRotation / arcDegrees);
    function frame(time) {
      if (!startedAt) startedAt = time;
      var progress = Math.min(1, (time - startedAt) / duration);
      currentRotation = startRotation + (endRotation - startRotation) * easeOutQuint(progress);
      setRotation(currentRotation);
      var tick = Math.floor(currentRotation / arcDegrees);
      if (tick !== previousTick && progress < .94) { playTick(); previousTick = tick; }
      if (progress < 1) { window.requestAnimationFrame(frame); return; }
      currentRotation = endRotation; setRotation(currentRotation); winnerIndex = selected; winnerValue = list[selected]; drawWheel(); addHistory(winnerValue); setStat('stat-spins', ++spinCount); wheelStage.classList.remove('is-spinning');
      result.textContent = 'Pemenang: ' + winnerValue; spinning = false; entries.disabled = false;
      result.classList.remove('is-result'); void result.offsetWidth; result.classList.add('is-result');
      spinButtons.forEach(function (b) { b.disabled = false; });
      winnerName.textContent = winnerValue;
      if (typeof winnerDialog.showModal === 'function') winnerDialog.showModal(); else winnerDialog.setAttribute('open', '');
      confetti(); beep(520, 1040, .3, .07);
    }
    window.requestAnimationFrame(frame);
  }
  spinButton.addEventListener('click', function () { spinWheel(spinButton); });
  document.querySelector('.winner-close').addEventListener('click', function () { winnerDialog.close(); });
  winnerDialog.addEventListener('click', function (event) { if (event.target === winnerDialog) winnerDialog.close(); });
  winnerDialog.addEventListener('close', function () { if (lastSpinTrigger && lastSpinTrigger.isConnected) lastSpinTrigger.focus({ preventScroll: true }); });
  document.getElementById('spin-again').addEventListener('click', function () { winnerDialog.close(); spinWheel(spinButton); });
  document.getElementById('remove-winner').addEventListener('click', function () {
    var removed = false;
    var remaining = entries.value.split(/\r?\n/).map(function (line) { var clean = line.trim(); if (!removed && clean === winnerValue) { removed = true; return null; } return clean || null; }).filter(Boolean);
    winnerDialog.close(); writeEntries(remaining, removed ? winnerValue + ' dihapus dari daftar.' : 'Pemenang tidak ditemukan di daftar.');
  });

  var flashCards = [
    ['Apa tujuan membuat jeda singkat saat belajar?', 'Jeda memberi otak waktu beristirahat sebelum fokus kembali.', 'break', 'Jeda singkat'],
    ['Apa yang dimaksud menjelaskan ulang?', 'Menyampaikan kembali ide dengan kata-katamu sendiri untuk mengecek pemahaman.', 'speak', 'Menjelaskan ulang'],
    ['Kapan peta konsep berguna?', 'Saat ingin melihat hubungan antar gagasan dalam satu topik.', 'map', 'Peta konsep'],
    ['Apa manfaat latihan mengambil kembali informasi dari ingatan?', 'Latihan itu membantu menguatkan ingatan dan menunjukkan bagian yang perlu diulang.', 'brain', 'Latihan mengingat'],
    ['Apa langkah kecil setelah membaca satu bagian materi?', 'Tutup catatan, sebutkan tiga ide utama, lalu cek bagian yang terlewat.', 'steps', 'Setelah membaca']
  ];
  var flashIndex = 0;
  var marks = {};
  var flashCard = $('flash-card');
  var flashList = $('flash-list');
  flashCards.forEach(function (card, i) {
    var item = document.createElement('button'); item.type = 'button';
    var icon = document.createElement('span'); icon.innerHTML = iconMarkup(card[2]); icon.setAttribute('aria-hidden', 'true');
    var name = document.createElement('span'); name.textContent = card[3];
    item.append(icon, name, document.createElement('i'));
    item.addEventListener('click', function () { goFlash(i, i < flashIndex ? 'prev' : 'next'); });
    flashList.append(item);
  });
  function setFlipped(flipped) {
    flashCard.classList.toggle('is-flipped', flipped); flashCard.setAttribute('aria-pressed', String(flipped));
    flashCard.setAttribute('aria-label', (flipped ? 'Jawaban: ' + flashCards[flashIndex][1] + ' Balik ke pertanyaan' : 'Pertanyaan: ' + flashCards[flashIndex][0] + ' Balik untuk jawaban'));
    document.querySelector('.flash-front').setAttribute('aria-hidden', String(flipped));
    document.querySelector('.flash-back').setAttribute('aria-hidden', String(!flipped));
  }
  function renderFlash() {
    $('flash-count').textContent = (flashIndex + 1) + ' / ' + flashCards.length;
    $('flash-front').textContent = flashCards[flashIndex][0];
    $('flash-back').textContent = flashCards[flashIndex][1];
    $('flash-emoji').innerHTML = iconMarkup(flashCards[flashIndex][2]);
    setFlipped(false);
    Array.from(flashList.children).forEach(function (item, i) {
      item.setAttribute('aria-current', String(i === flashIndex));
      item.lastChild.innerHTML = marks[i] ? iconMarkup(marks[i] === 'known' ? 'check' : 'repeat') : ''; item.lastChild.setAttribute('aria-label', marks[i] === 'known' ? 'Sudah paham' : marks[i] === 'review' ? 'Perlu diulang' : '');
    });
    var values = Object.keys(marks).map(function (key) { return marks[key]; });
    var known = values.filter(function (v) { return v === 'known'; }).length;
    setStat('stat-known', known); setStat('stat-review', values.length - known);
    $('flash-progress').style.width = (known / flashCards.length * 100) + '%';
  }
  function goFlash(index, direction) {
    flashIndex = (index + flashCards.length) % flashCards.length;
    // Jangan tampilkan jawaban kartu baru saat kartu lama berputar balik.
    var inner = flashCard.firstElementChild; inner.style.transition = 'none';
    renderFlash(); void inner.offsetWidth; inner.style.transition = '';
    flashCard.classList.remove('slide-next', 'slide-prev'); restart(flashCard, 'slide-' + direction);
  }
  function rate(mark) {
    marks[flashIndex] = mark;
    var known = flashCards.filter(function (_, i) { return marks[i] === 'known'; }).length;
    $('flash-feedback').textContent = known === flashCards.length ? 'Semua kartu sudah kamu pahami!' : mark === 'known' ? 'Mantap! Lanjut ke kartu berikutnya.' : 'Ditandai untuk diulang.';
    if (known === flashCards.length) { confetti(); beep(520, 1040, .3, .07); } else beep(mark === 'known' ? 600 : 400, mark === 'known' ? 900 : 300, .12, .05);
    goFlash(flashIndex + 1, 'next');
  }
  flashCard.addEventListener('click', function () { setFlipped(!flashCard.classList.contains('is-flipped')); });
  $('next-flash').addEventListener('click', function () { goFlash(flashIndex + 1, 'next'); });
  $('prev-flash').addEventListener('click', function () { goFlash(flashIndex - 1, 'prev'); });
  $('shuffle-flash').addEventListener('click', function () {
    var next = (flashIndex + 1 + Math.floor(Math.random() * (flashCards.length - 1))) % flashCards.length;
    goFlash(next, 'next');
  });
  $('flash-again').addEventListener('click', function () { rate('review'); });
  $('flash-known').addEventListener('click', function () { rate('known'); });
  renderFlash();

  var pairs = [
    ['Peta konsep', 'Hubungkan gagasan dengan cabang', 'map'], ['Jelaskan ulang', 'Ucapkan inti materi dengan kata sendiri', 'speak'],
    ['Latihan singkat', 'Coba jawab tanpa melihat catatan', 'write'], ['Jeda fokus', 'Istirahat sebentar sebelum lanjut', 'break']
  ];
  var matchBoard = $('match-board');
  var matchFeedback = $('match-feedback');
  var openCards = []; var matched = 0; var locked = false; var mismatchTimer = 0;
  var moves = 0; var combo = 0; var seconds = 0; var clock = 0;
  function showTime() { $('stat-time').textContent = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0'); }
  function updateMatch() {
    setStat('stat-moves', moves); setStat('stat-combo', combo);
    $('match-count').textContent = matched + ' / ' + pairs.length;
    $('match-progress').style.width = (matched / pairs.length * 100) + '%';
  }
  function closedLabel(index) { return 'Kartu ' + (index + 1) + ' tertutup'; }
  function setupMatch() {
    window.clearTimeout(mismatchTimer); window.clearInterval(clock); clock = 0;
    openCards = []; matched = 0; locked = false; moves = 0; combo = 0; seconds = 0; showTime(); updateMatch();
    matchBoard.replaceChildren(); matchFeedback.textContent = 'Temukan empat pasangan.';
    var list = $('pair-list'); list.replaceChildren();
    pairs.forEach(function () { var row = document.createElement('li'); row.innerHTML = iconMarkup('question') + ' Belum ditemukan'; list.append(row); });
    var deck = [];
    pairs.forEach(function (pair, id) { deck.push({ id: id, text: pair[0], icon: pair[2] }, { id: id, text: pair[1], icon: 'write' }); });
    shuffle(deck).forEach(function (item, index) {
      var card = document.createElement('button'); card.type = 'button'; card.className = 'match-card';
      card.setAttribute('aria-label', closedLabel(index)); card.style.setProperty('--delay', (index * 60) + 'ms');
      var inner = document.createElement('span'); inner.className = 'match-card-inner';
      var front = document.createElement('span'); front.className = 'match-card-face match-card-front';
      var mark = document.createElement('em'); mark.innerHTML = iconMarkup('question'); front.append(mark);
      var back = document.createElement('span'); back.className = 'match-card-face match-card-back';
      var icon = document.createElement('em'); icon.innerHTML = iconMarkup(item.icon);
      var text = document.createElement('span'); text.textContent = item.text; back.append(icon, text);
      front.setAttribute('aria-hidden', 'true'); back.setAttribute('aria-hidden', 'true');
      inner.append(front, back); card.append(inner);
      // Lepas animasi pembagian agar tidak terulang setelah kelas lain dilepas.
      card.addEventListener('animationend', function (event) { if (event.animationName === 'deal-in') card.style.animation = 'none'; if (event.animationName === 'shake') card.classList.remove('is-wrong'); });
      card.addEventListener('click', function () {
        if (locked || card.classList.contains('is-open') || card.classList.contains('is-matched')) return;
        if (!clock) clock = window.setInterval(function () { seconds++; showTime(); }, 1000);
        card.style.animation = 'none';
        card.classList.add('is-open'); card.setAttribute('aria-label', item.text); openCards.push({ card: card, id: item.id, index: index });
        beep(500, 700, .06, .04);
        if (openCards.length < 2) return;
        moves++;
        var pair = openCards.slice();
        if (pair[0].id === pair[1].id) {
          matched++; combo++; openCards = [];
          pair.forEach(function (c) { c.card.style.animation = ''; c.card.classList.add('is-matched'); c.card.setAttribute('aria-disabled', 'true'); });
          var row = list.children[matched - 1]; row.replaceChildren(); var rowIcon = document.createElement('span'); rowIcon.innerHTML = iconMarkup(pairs[item.id][2]); row.append(rowIcon, document.createTextNode(' ' + pairs[item.id][0])); row.className = 'found';
          if (matched === pairs.length) {
            window.clearInterval(clock); matchFeedback.textContent = 'Semua pasangan ketemu dalam ' + moves + ' langkah. Bagus!';
            confetti(); beep(520, 1040, .35, .07);
          } else { matchFeedback.textContent = 'Cocok! Cari pasangan berikutnya.'; beep(660, 990, .15, .06); }
        } else {
          locked = true; combo = 0; matchFeedback.textContent = 'Belum cocok. Coba ingat letaknya.';
          pair.forEach(function (c) { c.card.style.animation = ''; c.card.classList.add('is-wrong'); });
          mismatchTimer = window.setTimeout(function () {
            pair.forEach(function (c) { c.card.style.animation = 'none'; c.card.classList.remove('is-open', 'is-wrong'); c.card.setAttribute('aria-label', closedLabel(c.index)); });
            openCards = []; locked = false;
          }, 1000);
        }
        updateMatch();
      });
      matchBoard.append(card);
    });
  }
  $('reset-match').addEventListener('click', setupMatch); setupMatch();
  // Bagikan ulang kartu setiap tab dibuka supaya animasinya terlihat.
  $('game-tab-match').addEventListener('click', function () { if (!moves && !openCards.length) setupMatch(); });

  var sequence = []; var inputIndex = 0; var recallLocked = true; var best = 0; var timers = [];
  var tiles = Array.from(document.querySelectorAll('.recall-tile'));
  var status = $('recall-status');
  var arena = document.querySelector('.recall-arena');
  var tones = [330, 392, 494, 587];
  function later(fn, ms) { timers.push(window.setTimeout(fn, ms)); }
  function enableTiles(on) { recallLocked = !on; tiles.forEach(function (tile) { tile.disabled = !on; }); }
  function flashTile(index) { tiles[index].classList.add('is-lit'); beep(tones[index], tones[index], .28, .08); window.setTimeout(function () { tiles[index].classList.remove('is-lit'); }, 360); }
  function drawDots() {
    var dots = $('sequence-dots'); dots.replaceChildren();
    sequence.forEach(function (_, i) { var dot = document.createElement('i'); if (i < inputIndex) dot.className = 'done'; dots.append(dot); });
  }
  function newRound() {
    sequence.push(Math.floor(Math.random() * tiles.length)); inputIndex = 0; drawDots(); setStat('stat-round', sequence.length);
    enableTiles(false); arena.classList.remove('is-correct', 'is-wrong'); status.textContent = 'Ingat urutannya…';
    sequence.forEach(function (tile, i) { later(function () { flashTile(tile); }, 650 * (i + 1)); });
    later(function () { enableTiles(true); status.textContent = 'Giliranmu! Ulangi urutannya.'; }, 650 * sequence.length + 480);
  }
  $('start-recall').addEventListener('click', function () {
    timers.forEach(window.clearTimeout); timers = []; sequence = []; this.textContent = '↻ Ulang dari awal'; newRound();
  });
  tiles.forEach(function (tile) { tile.addEventListener('click', function () {
    if (recallLocked) return;
    var chosen = Number(tile.dataset.tile); flashTile(chosen);
    if (chosen !== sequence[inputIndex]) {
      enableTiles(false); arena.classList.add('is-wrong'); beep(180, 90, .4, .09);
      status.textContent = 'Hampir! Kamu berhasil mengingat ' + (sequence.length - 1) + ' urutan. Tekan ulang untuk coba lagi.';
      sequence = []; return;
    }
    inputIndex++; drawDots();
    if (inputIndex === sequence.length) {
      enableTiles(false); arena.classList.add('is-correct'); status.textContent = 'Benar! Urutan bertambah. Siap?';
      best = Math.max(best, sequence.length); setStat('stat-best', best);
      var newBadge = false;
      document.querySelectorAll('.badges li').forEach(function (badge) {
        if (best >= Number(badge.dataset.goal) && !badge.classList.contains('earned')) { badge.classList.add('earned'); newBadge = true; }
      });
      if (newBadge) confetti();
      later(newRound, 900);
    }
  }); });
  document.addEventListener('keydown', function (event) {
    if ($('game-recall').hidden || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    var tile = tiles[Number(event.key) - 1];
    if (tile) tile.click();
  });
})();
