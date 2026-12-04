# MediaLab: Galeri Multimedia Sekolah

**Mata pelajaran:** PTGM (Pemrograman Teks, Grafis, dan Multimedia)  
**Kelas:** XII RPL | **TP:** 1.2 | **Alokasi:** 36 JP, 6 pertemuan × 6 JP  
**Tujuan pembelajaran:** Peserta didik mampu menerapkan objek multimedia dalam pemrograman aplikasi yang dapat menampilkan gambar, audio, dan video.

## Cara menjalankan

1. Ekstrak seluruh isi ZIP dalam satu folder.
2. Buka `index.html` di Google Chrome, Microsoft Edge, atau Firefox modern.
3. Untuk penggunaan melalui server, unggah seluruh folder ke hosting/aaPanel/GitHub Pages dan buka URL yang mengarah ke `index.html`.
4. Pastikan subfolder `assets/images`, `assets/audio`, dan `assets/video` tetap berada di lokasi relatif yang sama.

Aplikasi tidak memerlukan internet, database server, Node.js, atau paket eksternal. Semua contoh media sudah disertakan. Untuk uji yang paling konsisten, jalankan melalui server lokal, misalnya `python -m http.server 8000`, lalu buka `http://localhost:8000`.

## Fitur

- Galeri gambar, audio, dan video dengan lima berkas contoh bawaan yang dibuat khusus untuk aplikasi ini.
- Pencarian, filter jenis media dan favorit, serta pengurutan koleksi.
- Menambah media dari perangkat, mengedit metadata, menghapus unggahan, dan memutar/membuka media.
- Penyimpanan unggahan lokal melalui **IndexedDB**. Pengguna lain atau perangkat lain tidak melihat unggahan tersebut. Menghapus data browser dapat menghapus koleksi.
- Halaman **Anggota Kelompok** yang mencatat identitas kelompok, kelas, nama siswa, nomor absen opsional, dan peran tiap anggota. Data dapat ditambah, diubah, dihapus, dan diekspor dalam format `.txt`.
- Checklist 6 skenario pengujian yang tersimpan di browser serta ekspor hasil ke `.txt` dengan identitas dan nama anggota kelompok.
- Desain responsif untuk desktop dan ponsel.

## Mengisi daftar anggota kelompok

1. Klik menu **Anggota Kelompok**.
2. Masukkan **Nama kelompok** dan **Kelas**, lalu klik **Simpan identitas**.
3. Klik **Tambah Anggota**, lalu isi nama siswa, nomor absen (opsional), dan peran tugas.
4. Gunakan ikon pensil untuk mengedit, atau ikon tempat sampah untuk menghapus anggota.
5. Klik **Ekspor daftar .txt** untuk membuat arsip nama siswa. Identitas yang sama muncul saat mengekspor laporan Checklist Uji.

**Penting:** Data anggota dan identitas kelompok disimpan melalui `localStorage` pada browser yang digunakan, bukan dalam file HTML atau server. Jika ingin daftar siswa selalu tampil pada perangkat lain, datanya harus diisikan ulang di perangkat tersebut atau ditambahkan langsung ke sumber kode oleh pengelola aplikasi. Hindari menghapus data situs sebelum mengekspor daftar anggota.

## Penerapan pada TP 1.2

| Pertemuan | Kegiatan praktik | Produk |
|---|---|---|
| 1 | Analisis kebutuhan dan menampilkan 3 gambar | Galeri gambar dengan judul dan `alt` |
| 2 | Rasio, ukuran, format, caption, responsif | Tampilan galeri yang lebih konsisten |
| 3 | Integrasi dan pengujian audio | Pemutar audio dengan kontrol |
| 4 | Integrasi dan pengujian video | Pemutar video dengan poster dan kontrol |
| 5 | Integrasi, optimasi, 6 skenario pengujian | Log uji dan perbaikan |
| 6 | Presentasi, unjuk kerja individu, refleksi | Proyek final dan laporan pengujian |

**Contoh tugas siswa:** Isi daftar kelompok dan pembagian tugas; modifikasi CSS; tambahkan gambar kegiatan sekolah; ubah judul dan deskripsi; ganti audio atau video dengan dokumentasi buatan sendiri; catat ukuran dan sumber aset; ekspor laporan pengujian.

## Struktur berkas

```text
MediaLab_TP_1_2/
├── index.html
├── styles.css
├── app.js
├── assets/
│   ├── images/
│   │   ├── praktik-rpl.svg
│   │   ├── pameran-karya.svg
│   │   └── ekstrakurikuler.svg
│   ├── audio/
│   │   └── musik-pengiring.mp3
│   └── video/
│       ├── tur-kegiatan.mp4
│       └── video-cover.jpg
└── README.md
```

## Catatan penting

- Unggahan dari fitur **Tambah Media** hanya tersimpan pada browser/perangkat pengguna melalui IndexedDB, bukan pada server atau akun bersama. Gunakan file proyek asli untuk pengumpulan tugas ke guru.
- Batas unggahan per file **50 MB**. Kapasitas aktual bergantung pada kebijakan dan ruang penyimpanan browser.
- Penyimpanan lokal berpotensi tidak tersedia pada mode privat atau pengaturan browser tertentu. Dalam kondisi tersebut unggahan hanya ditahan selama sesi berjalan.
- Format pemutaran bergantung pada browser dan codec. Untuk kompatibilitas luas gunakan audio MP3 dan video MP4 (H.264/AAC).
- Media contoh berbentuk **ilustrasi dan rekaman sintetis orisinal**, bukan dokumentasi foto/video kejadian nyata di sekolah.
- Laporan pengujian `.txt` tidak berisi hasil uji otomatis. Siswa harus menjalankan dan mencatat pengujian secara nyata.
- Untuk penggunaan oleh banyak pengguna dan sinkronisasi antarguru/siswa, diperlukan backend/server tambahan.

© 2026/2027. Contoh proyek pembelajaran TP 1.2. Seluruh media demo dibuat untuk penggunaan pendidikan.
