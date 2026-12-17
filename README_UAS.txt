WEBGIS UAS – ANALISIS AKSESIBILITAS PERPUSTAKAAN TERHADAP JARINGAN TRANSJAKARTA DAN KERAWANAN BANJIR DI DKI JAKARTA
Kartografi Interaktif dan Visualisasi Digital (KIVD B)

1. Ekstrak paket ZIP ke folder baru. Buka index.html dengan klik dua kali.
2. Panel Analisis: pilih perpustakaan atau klik marker. Geser radius buffer (100–2.000 m).
   Lihat kelas banjir, estimasi jarak lurus ke segmen TransJakarta, koridor, buffer,
   dan garis penghubung. Filter menurut kelas banjir dan jarak; unduh tabel CSV.
3. Fitur lama tetap tersedia: pencarian, home/reset map, pengukuran, layer dan
   legenda, skala, koordinat, popup, geolokasi, fullscreen, minimap.
4. Judul, abstrak, metode, dan daftar file sumber tersedia di "Tentang peta".
   Data banjir bukan kondisi real-time. Jarak ke jalur bukan ke halte atau jarak tempuh.
   Sumber data: Jakarta Satu – Pemerintah Provinsi DKI Jakarta (sesuai PPT proyek).
   Tahun setiap dataset tidak tercantum dalam dokumentasi proyek.
   Legenda tertutup saat masuk; klik tombol Legenda untuk membuka atau menutupnya.
5. Publikasi: buat repo PUBLIC baru bernama webgis-uas-jakarta tanpa README awal.
   Buka Git Bash di folder hasil ekstrak. Jalankan:
   git init
   git branch -M main
   git add .
   git commit -m "WebGIS UAS - analisis spasial interaktif"
   git remote add origin https://github.com/USERNAME/webgis-uas-jakarta.git
   git push -u origin main
   Ganti USERNAME dengan nama akun sendiri. Settings > Pages > Deploy from a branch
   > main > /(root) > Save. Uji situs setelah deployment berhasil.
6. Pengumpulan: judul, sumber data asli (instansi/portal), link GitHub Pages.
   Sertakan link repository bila diminta.

File utama: index.html
Kode tambahan: css/uas.css, js/uas-analysis.js
Data spasial: tidak diubah dari W12. Basemap menggunakan layanan tile Google Road
seperti proyek sebelumnya; koneksi internet diperlukan untuk basemap.
Locate Me membutuhkan izin lokasi browser dan konteks aman (GitHub Pages HTTPS).

Uji numerik: 6 perpustakaan, masing-masing tepat satu poligon banjir yang cocok;
4 sangat rendah, 2 sedang; 2 lokasi berjarak <=500 m ke jalur. Nilai jarak
dihitung dengan pendekatan metrik lokal, dibulatkan ke meter.
