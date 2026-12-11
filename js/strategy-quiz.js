(function () {
  'use strict';
  var questions = [
    { prompt: 'Setelah membaca satu halaman materi, langkah apa yang paling baik untuk mengecek pemahaman?', options: ['Tutup catatan lalu sebutkan ide utamanya', 'Baca halaman yang sama berulang kali tanpa jeda', 'Salin seluruh halaman ke buku lain'], answer: 0, why: 'Mengambil kembali ide dari ingatan membantu mengecek apa yang benar-benar kamu pahami.' },
    { prompt: 'Ujian masih dua minggu lagi. Bagaimana membagi waktu belajar?', options: ['Belajar semua materi hanya malam sebelum ujian', 'Bagi materi menjadi sesi pendek di beberapa hari', 'Baca cepat seluruh buku satu kali hari ini'], answer: 1, why: 'Sesi berjarak memberi waktu untuk mengulang dan memperkuat ingatan.' },
    { prompt: 'Kamu salah menjawab soal latihan. Apa langkah yang paling berguna?', options: ['Lewati saja supaya cepat selesai', 'Baca jawaban benar dan pahami alasan kesalahannya', 'Hafalkan huruf pilihan yang benar saja'], answer: 1, why: 'Mencari sebab kesalahan membantu memperbaiki pemahaman, bukan sekadar mengingat kunci.' },
    { prompt: 'Kamu harus belajar beberapa topik yang mirip. Cara latihan mana yang bisa membantu membedakannya?', options: ['Kerjakan semua soal topik A lalu semua soal B tanpa mencampur', 'Campur beberapa jenis soal dalam satu sesi latihan', 'Hanya ulangi topik yang sudah paling mudah'], answer: 1, why: 'Mencampur latihan topik membantu kamu memilih konsep yang tepat untuk tiap soal.' },
    { prompt: 'Catatanmu sudah penuh. Apa cara ringkas untuk mengulang besok?', options: ['Buat pertanyaan dari catatan lalu coba jawab tanpa melihat', 'Baca judul catatan saja', 'Tandai semua kalimat dengan warna yang sama'], answer: 0, why: 'Pertanyaan singkat mengubah catatan menjadi latihan mengingat aktif.' }
  ];
  var index = 0; var selected = null; var answers = Array(questions.length).fill(null);
  var prompt = document.getElementById('strategy-prompt');
  var options = document.getElementById('strategy-options');
  var feedback = document.getElementById('strategy-feedback');
  var next = document.getElementById('strategy-next');
  var back = document.getElementById('strategy-back');
  function render() {
    var q = questions[index]; selected = answers[index];
    document.getElementById('strategy-count').textContent = 'PERTANYAAN ' + (index + 1) + ' DARI ' + questions.length;
    document.getElementById('strategy-progress').style.width = ((index + 1) / questions.length * 100) + '%';
    prompt.textContent = q.prompt; options.replaceChildren();
    feedback.textContent = selected === null ? 'Pilih satu jawaban untuk melihat alasannya.' : ((selected === q.answer ? 'Tepat. ' : 'Belum tepat. ') + q.why);
    next.disabled = selected === null;
    back.disabled = index === 0; next.innerHTML = index === questions.length - 1 ? 'Lihat hasil <span aria-hidden="true">→</span>' : 'Lanjut <span aria-hidden="true">→</span>';
    q.options.forEach(function (label, optionIndex) {
      var button = document.createElement('button'); button.type = 'button'; button.className = 'strategy-option'; button.textContent = label; button.setAttribute('aria-pressed', String(selected === optionIndex));
      if (selected === optionIndex) button.classList.add(selected === q.answer ? 'is-correct' : 'is-wrong');
      button.addEventListener('click', function () {
        if (selected !== null) return;
        selected = optionIndex; button.setAttribute('aria-pressed', 'true'); button.classList.add(optionIndex === q.answer ? 'is-correct' : 'is-wrong');
        answers[index] = optionIndex;
        feedback.textContent = (optionIndex === q.answer ? 'Tepat. ' : 'Belum tepat. ') + q.why;
        next.disabled = false;
      });
      options.append(button);
    });
  }
  back.addEventListener('click', function () { if (index > 0) { index--; render(); } });
  next.addEventListener('click', function () {
    if (selected === null) return;
    if (index < questions.length - 1) { index++; render(); return; }
    document.getElementById('strategy-question-view').hidden = true;
    document.getElementById('strategy-result').hidden = false;
    var score = answers.filter(function (answer, i) { return answer === questions[i].answer; }).length;
    document.getElementById('strategy-score').textContent = score + ' / ' + questions.length;
    var title = score >= 4 ? 'Kamu sudah punya strategi yang kuat.' : score >= 2 ? 'Ada beberapa strategi bagus untuk dicoba.' : 'Mulai dari satu strategi kecil.';
    document.getElementById('strategy-result-title').textContent = title;
    document.getElementById('strategy-result-copy').textContent = score >= 4 ? 'Terus gunakan latihan mengingat, sesi berjarak, dan tinjau kesalahanmu. Pilih yang terasa membantu dan cek hasilnya.' : 'Coba satu strategi dari materi BelajarPas saat sesi berikutnya. Latihan kecil dan rutin sering lebih berguna daripada menunggu sampai menjelang ujian.';
  });
  document.getElementById('strategy-retry').addEventListener('click', function () { index = 0; answers = Array(questions.length).fill(null); document.getElementById('strategy-result').hidden = true; document.getElementById('strategy-question-view').hidden = false; render(); });
  render();
})();
