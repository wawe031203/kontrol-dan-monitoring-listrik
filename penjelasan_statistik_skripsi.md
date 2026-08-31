# Penjelasan Alur Menu Statistik (Sequence Diagram Skripsi)

Dokumen ini berisi penjelasan terperinci mengenai alur kerja sistem di halaman Statistik yang digambarkan pada diagram UML alur Statistik. Narasi ini dirancang menggunakan bahasa akademis formal yang sesuai untuk bab perancangan atau bab pembahasan pada naskah skripsi Anda.

---

## Deskripsi Alur Kerja Menu Statistik

Halaman Statistik dirancang untuk memberikan informasi yang lebih mendalam mengenai tren pemakaian energi listrik dalam rentang waktu tertentu. Halaman ini memiliki tiga fitur utama: menampilkan grafik riwayat data sensor secara berkala, menampilkan data langsung (live) dari penyimpanan sementara, dan melakukan konfigurasi interval waktu penyimpanan data.

Berikut adalah penjelasan rinci untuk setiap alur fitur pada menu Statistik:

### 1. Fitur Grafik Riwayat Pemakaian (Historical Charts & Tables)
Fitur ini memproses data historis untuk memetakan konsumsi energi listrik dalam jangka panjang menggunakan visualisasi grafik dan tabel.
* **Proses Request**: Operator membuka menu Statistik, lalu sistem Frontend mengirimkan permintaan data historis sensor ke Server Pusat dengan menyertakan Kunci Akses (JWT).
* **Proses Query**: Server Pusat memproses Kunci Akses lalu mengeksekusi query database untuk mengambil rekaman data sensor pada tabel sensor.
* **Proses Response**: Database mengirimkan baris data historis (akumulasi data parameter listrik beserta stempel waktu/timestamp) ke Server Pusat.
* **Proses Render Layar**: Server Pusat meneruskan data ini dalam format JSON ke Frontend. Frontend kemudian memproses data tersebut untuk digambar menjadi grafik interaktif dan tabel riwayat pemakaian pada layar operator.

### 2. Fitur Melihat Data Langsung dari Penyimpanan Sementara (Live Data Monitoring)
Mekanisme ini digunakan untuk melihat aktivitas sensor kelistrikan terkini tanpa membebani kinerja database sistem.
* **Proses Request**: Frontend secara otomatis mengirimkan permintaan data sensor terbaru secara berkala ke Server Pusat.
* **Proses Pengambilan RAM**: Server Pusat memvalidasi permintaan dan langsung mengambil data sensor terbaru dari **Penyimpanan Sementara** (RAM/Cache memori server) tempat data ESP32 disimpan sesaat setelah dikirim.
* **Proses Tampilan Instan**: Server Pusat langsung mengembalikan data sensor tersebut ke Frontend, lalu Frontend memperbarui tampilan angka sensor di layar secara instan. Alur ini tidak menggunakan query database agar pemrosesan berjalan sangat cepat dan ringan.

### 3. Fitur Mengatur Interval Penyimpanan Data (Storage Interval Configuration)
Fitur ini memberikan kendali kepada operator untuk menentukan seberapa sering data sensor dari alat ESP32 harus disimpan ke dalam database.
* **Proses Input**: Operator memasukkan angka durasi interval baru (dalam satuan detik atau menit) pada kolom input pengaturan, lalu mengeklik tombol Simpan.
* **Proses Simpan Konfigurasi**: Frontend mengirimkan pengaturan interval penyimpanan baru ke Server Pusat. Server Pusat menjalankan perintah SQL UPDATE untuk mengubah parameter interval pada tabel settings di dalam Database Sistem.
* **Proses Feedback**: Database mengirimkan konfirmasi bahwa parameter berhasil diubah, kemudian Server Pusat mengirimkan pesan respon sukses ke Frontend. Frontend menampilkan notifikasi keberhasilan pembaruan interval penyimpanan di layar operator.
