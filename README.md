# Dashboard Pengangguran Jawa Timur

![Dashboard Pengangguran Jawa Timur](docs/gambar/sampul.jpg)

Dashboard interaktif tentang pengangguran di Jawa Timur, 2020–2026, memakai data BPS.

**[Buka dashboardnya](https://dashboard-pengangguran-jatim.vercel.app)**

| | |
| --- | --- |
| **Peran** | Analisis data dan visualisasi |
| **Teknologi** | JavaScript, D3.js, Python |
| **Data** | BPS Jawa Timur, 2020–2026 |

## Pertanyaan yang dijawab

Pengangguran di Jawa Timur turun. Apakah kondisi kerjanya ikut membaik?

## Temuan utama

- Pengangguran turun ke 3,60% per Agustus 2026, dari 3,88% setahun sebelumnya.
- Setengah menganggur naik dari 6,56% ke 8,03%. Banyak yang punya kerja, tapi jamnya kurang.
- Pengangguran lulusan universitas naik dari 3,98% ke 4,98%.
- Dari 2024 ke 2025, 36 dari 38 daerah turun. Kota Mojokerto dan Kota Probolinggo naik.

## Isi dashboard

- **Dashboard**: angka utama, tren, jam kerja, kelompok, dan sebaran daerah
- **Per daerah**: peringkat dan riwayat 38 kabupaten/kota
- **Temuan**: kesimpulan dan saran
- **Tentang data**: batas data yang perlu diketahui

## Cara menjalankan

Buka `index.html` di browser. Tidak perlu instal apa pun.

Kalau mengubah file CSV di folder `data`, jalankan ini supaya dashboard ikut berubah:

```bash
python scripts/build_data.py
```

## Alat yang dipakai

- HTML, CSS, dan JavaScript
- [D3.js](https://d3js.org) untuk grafik
- Python untuk mengecek dan menyiapkan data

## Susunan folder

```
index.html              halaman utama
css/style.css           tampilan dan warna
js/dash.js              pembantu data dan gambar ulang
js/app.js               grafik, filter, dan menu
data/*.csv              data yang bisa dibuka di Excel
data/data.js            data untuk dashboard (dibuat otomatis)
scripts/build_data.py   pengecekan data
lib/d3.min.js           pustaka grafik
```

## Sumber data

- [Tingkat pengangguran per kabupaten/kota, BPS Jawa Timur](https://jatim.bps.go.id/id/statistics-table/2/NTQjMg==/tingkat-pengangguran-terbuka-tpt-provinsi-jawa-timur.html)
- [Rilis ketenagakerjaan Agustus 2026, BPS Jawa Timur](https://jatim.bps.go.id/id/pressrelease/2026/11/05/169976/jumlah-angkatan-kerja-di-provinsi-jawa-timur-pada-agustus-2026-mencapai-25-27-juta-orang.html)
- Rincian jam kerja dan kelompok: angka BPS yang dikutip Harian Bhirawa, JatimTIMES, dan Barometer Jatim. Kolom `sumber` dan `catatan` di CSV menjelaskan asal angkanya.

## Batas data

- Angka berasal dari survei, jadi bisa meleset, terutama di tingkat daerah.
- Data per daerah baru tersedia sampai Agustus 2025.
- Sebagian angka 2025 dihitung mundur dari perubahan yang dirilis BPS.
- Dashboard ini menunjukkan apa yang terjadi, bukan membuktikan penyebabnya.

## Proyek terkait

Proyek pasangannya: [Prediksi Pengangguran Jawa Timur 2026](https://github.com/ringgabudiutama/prediksi-pengangguran-jatim), yang menebak angka berikutnya.

## Pembuat

Ringga Budi Utama, mahasiswa D-IV Teknik Informatika Politeknik Negeri Malang.
[Portofolio](https://ringgabudiutama.vercel.app) | [LinkedIn](https://www.linkedin.com/in/ringgabudiutama) | [Email](mailto:ringgabudiutama819@gmail.com)
