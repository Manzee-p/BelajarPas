# BelajarPas

Kuis gaya belajar fiktif, dibuat dengan HTML, CSS, dan JavaScript tanpa framework atau backend.

## Struktur proyek

```text
BelajarPass/
├── assets/          # Slot untuk media lokal bila nanti diperlukan
├── css/
│   ├── style.css       # Gaya bersama
│   ├── landing.css     # Ekstensi landing page
│   ├── material.css    # Layout bacaan materi lengkap
│   ├── games.css       # Tampilan mini games
│   └── strategy-quiz.css
├── data/
│   └── questions.js # Pertanyaan dan konten hasil
├── js/
│   ├── shared.js    # Baca/tulis status sementara per tab
│   ├── home.js      # Aksi halaman depan
│   ├── landing.js   # Navigasi, tab, reveal, dan footer landing
│   ├── games.js     # Empat mini games
│   ├── strategy-quiz.js
│   ├── quiz.js      # Navigasi pertanyaan dan skor
│   ├── finish.js    # Validasi form dummy
│   └── result.js    # Menampilkan hasil dan tips
├── index.html       # Landing page yang dapat di-scroll
├── pilih-kuis.html  # Pemilihan aktivitas sebelum kuis
├── materi.html      # Panduan panjang strategi belajar
├── kuis-strategi.html
├── games.html       # Roda ide, kartu kilat, pasangan, ingat urutan
├── quiz.html        # Kuis 8 pertanyaan
├── finish.html      # Form nama dan email dummy
└── result.html      # Hasil kuis
```

## Menjalankan lokal

Cara yang disarankan adalah menjalankan server statis dari folder proyek, supaya perpindahan antar file HTML bekerja konsisten.

```powershell
python -m http.server 4173
```

Buka `http://localhost:4173` di browser. Hentikan server dengan `Ctrl+C` di terminal.

## Hosting di Vercel

Impor folder atau repository ini ke Vercel sebagai proyek **Other**. Kosongkan Build Command dan isi Output Directory dengan `.`. Semua HTML, CSS, dan JavaScript adalah file statis, jadi tidak ada proses build.

## Alur dan data

Pengunjung dapat membaca ringkasan di landing page atau panduan lengkap enam bagian di `materi.html`, lalu membuka `pilih-kuis.html`. Panduan membahas pemahaman, latihan mengingat, pengulangan berjeda, kombinasi strategi, rencana sesi 30 menit, dan evaluasi kemajuan. Di halaman pilihan tersedia kuis kecenderungan belajar (8 pertanyaan), kuis strategi belajar (5 pertanyaan dengan penjelasan), empat mini games di `games.html`, daftar todo belajar, dan sesi fokus 15, 30, atau 45 menit. Daftar belajar mendukung prioritas, tanggal target, langkah kecil, filter, urutkan, pencarian, grafik mingguan, ekspor/impor, serta urungkan hapus. Catatan sesi bisa ditambah, dicentang, diedit, dan dihapus. Roda mendukung hingga 100 pilihan, kontrol urut/acak, dialog pemenang dengan aksi putar lagi atau hapus pemenang, enam riwayat terakhir, dan suara klik opsional. Kartu kilat dan pasangan memiliki animasi flip. Kuis kecenderungan tetap berlanjut melalui `finish.html` dan `result.html`. Form email hanya contoh, divalidasi di browser, dan tidak dikirim. Jawaban serta nama kuis disimpan sementara di `sessionStorage`; tidak ada database atau backend. Mini games tidak menyimpan skor.

## Arah visual

Landing page mengikuti palet dan tipografi dari CSS yang disediakan: dasar kertas hangat, teks hijau gelap, hijau sebagai warna tindakan, dan jingga untuk penanda kecil. Ilustrasi buku dan catatan menandai kegiatan belajar; roda berwarna membedakan pilihan aktivitas. Simbol catatan, gelombang suara, dan panah masing-masing membantu mengenali pendekatan visual, auditori, dan praktik. Label bagian berhuruf kapital dipakai sebagai penanda topik. Panah pada tautan menunjukkan arah navigasi, sementara tombol permainan memakai label aksi langsung.

Dial tampilan: **ENERGY 2 / RHYTHM 2 / MOTION 2**. Energi tetap tenang dengan aksen permainan; komposisi berganti dari ilustrasi, daftar materi, tab tips, hingga panel permainan; hover, reveal, navigasi halaman, dan putaran roda memiliki gerak halus. Preferensi reduced motion mengurangi animasi putar ke satu perpindahan singkat.

## Rencana landing page dan alur pengunjung

- **Judul:** “Belajar lebih pas, mulai dari kenal caramu.”
- **Masalah:** saat cara belajar yang cocok belum jelas, sulit menentukan strategi apa yang bisa dicoba lebih dulu.
- **Manfaat:** melihat kecenderungan awal dan membawa satu tips praktis ke sesi belajar berikutnya.
- **Cara kerja:** jawab delapan pertanyaan, isi nama/email dummy, lalu baca hasil.
- **Tombol:** “Pilih aktivitas” membuka `pilih-kuis.html`; materi lengkap tersedia di `materi.html`.
- **Alur pengunjung:** buka beranda → baca ringkasan atau panduan lengkap → pilih kuis atau permainan → lanjutkan kuis refleksi ke formulir dan hasil.
- **Tampilan HP:** materi, kuis, dan aktivitas menumpuk menjadi satu kolom dengan isi yang tetap terbaca.

## Langkah dan prompt utama

1. Memecah alur menjadi landing, kuis, formulir, dan hasil dalam file HTML terpisah.
2. Memisahkan CSS, definisi pertanyaan/hasil, dan logika halaman ke folder yang berbeda.
3. Menghitung kecenderungan visual, auditori, atau kinestetik; jika seri, kategori seri yang paling akhir dipilih menjadi hasil.

**Prompt utama:** “Buat aplikasi BelajarPas statis dengan HTML, CSS, dan JavaScript tanpa framework/backend. Pisahkan beranda, kuis 8 pertanyaan, formulir nama/email setelah kuis, dan halaman hasil ke file HTML terpisah. Rapikan file ke folder assets, css, data, dan js. Alur kuis menghasilkan salah satu kecenderungan visual, auditori, atau kinestetik beserta tips. Gunakan data dummy, jangan kirim email atau menyimpan ke database. Buat landing page yang bisa di-scroll dan responsif di HP.”

**Tools:** HTML, CSS, JavaScript, Vercel untuk hosting statis. Font DM Sans dan Manrope dimuat dari Google Fonts, dengan fallback font sistem.
