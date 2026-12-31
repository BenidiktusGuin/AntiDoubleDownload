# Anti Double Download

Ekstensi browser ringan (Chromium / Manifest V3) yang otomatis mendeteksi dan membatalkan unduhan duplikat dalam rentang waktu tertentu (*cooldown*).

## Cara Kerja
1. Mendengarkan event `chrome.downloads.onCreated` setiap kali ada unduhan baru masuk.
2. Menyimpan URL unduhan beserta *timestamp*-nya ke dalam `Map` di memori.
3. Membersihkan entri lama yang sudah melewati batas waktu *cooldown* (default: 15 detik).
4. Jika URL yang sama terdeteksi lagi dalam rentang *cooldown*, ekstensi otomatis memanggil `cancel()` dan `erase()` pada unduhan terbaru agar tidak menumpuk.

## Struktur Proyek
- `manifest.json` — Konfigurasi ekstensi (Manifest V3) dan izin akses `downloads`.
- `background.js` — Service worker berisi logika deteksi dan pembatalan duplikat.

## Cara Pasang (Mode Developer)
1. Clone atau download repository ini.
2. Buka browser berbasis Chromium (Chrome, Brave, Edge) dan masuk ke halaman ekstensi (`chrome://extensions`).
3. Aktifkan **Developer mode** di pojok kanan atas.
4. Klik **Load unpacked** lalu pilih folder proyek ini.
5. Untuk melihat log aktivitas pembatalan, klik tautan **service worker** pada kartu ekstensi.

## Rencana Pengembangan (Next Steps)
- [ ] Deteksi duplikat untuk file berukuran besar yang masih berstatus `in_progress` melewati batas *cooldown*.
- [ ] Penyimpanan state menggunakan `chrome.storage.session` agar data tidak hilang saat *service worker* masuk mode *idle*.
- [ ] Opsi notifikasi ringan saat unduhan duplikat berhasil dibatalkan.
