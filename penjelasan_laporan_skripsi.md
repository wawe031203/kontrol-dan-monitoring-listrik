# Penjelasan Alur Menu Laporan (Sequence Diagram Skripsi)

Dokumen ini berisi penjelasan terperinci mengenai alur kerja sistem di halaman Laporan yang digambarkan pada diagram UML alur Laporan. Narasi ini dirancang menggunakan bahasa akademis formal yang sesuai untuk bab perancangan atau bab pembahasan pada naskah skripsi Anda.

---

## Deskripsi Alur Kerja Menu Laporan

Halaman Laporan berfungsi untuk menyajikan rekapitulasi data pemakaian daya listrik serta melakukan perhitungan taksiran biaya pengeluaran berdasarkan tarif PLN yang aktif. Halaman ini juga dilengkapi dengan fungsi ekspor data historis ke dalam berkas berformat CSV. 

Berikut adalah penjelasan rinci untuk setiap alur fitur pada menu Laporan:

### 1. Fitur Memuat Laporan dan Estimasi Biaya Listrik (Report & Cost Estimation)
Fitur ini memproses data konsumsi energi kumulatif (kWh) dan mengalikan nilainya dengan tarif per kWh untuk menampilkan tagihan biaya listrik kepada operator.
* **Proses Minta Tarif**: Saat halaman Laporan dimuat, Frontend mengirimkan permintaan data tarif PLN aktif ke Server Pusat dengan menyertakan Kunci Akses (JWT).
* **Proses Query Tarif**: Server Pusat melakukan query data tarif listrik pada tabel settings di dalam Database Sistem, lalu database mengirimkan nilai tarif tersebut ke server.
* **Proses Minta kWh**: Di saat yang bersamaan, Frontend mengirimkan permintaan data akumulasi pemakaian energi listrik (kWh) ke Server Pusat. Server Pusat menjalankan query database pada tabel sensor.
* **Proses Hitung Estimasi**: Setelah Server Pusat menerima data tarif dan baris data pemakaian kWh dari database, data tersebut dikirimkan ke Frontend. Frontend kemudian memproses perhitungan matematika sederhana secara internal dengan mengalikan total pemakaian energi (`kWh`) dengan `Tarif PLN` untuk memperoleh estimasi biaya rupiah.
* **Proses Tampil Grafik & Tabel**: Frontend merender hasil perhitungan dan data sensor ke dalam bentuk tabel laporan bulanan/harian serta grafik tren biaya kelistrikan di layar operator.

### 2. Fitur Mengekspor Laporan ke File CSV (CSV Report Export)
Mekanisme ini digunakan operator untuk mengunduh salinan data kelistrikan ke dalam format file spreadsheet agar dapat dibuka di program seperti Microsoft Excel.
* **Proses Perintah Ekspor**: Operator memilih rentang tanggal laporan yang diinginkan lalu mengeklik tombol Ekspor CSV pada layar.
* **Proses Ekspor Data**: Frontend mengirimkan permintaan ekspor file laporan ke Server Pusat dengan menyertakan parameter rentang tanggal dan Kunci Akses.
* **Proses Query Rentang Tanggal**: Server Pusat melakukan query data sensor di Database Sistem khusus pada rentang tanggal yang dipilih oleh operator.
* **Proses Konversi File**: Database mengirimkan baris data pemakaian lengkap ke Server Pusat. Server Pusat memformat data mentah tersebut menjadi baris teks terpisah koma (format file CSV).
* **Proses Unduh Otomatis**: Server Pusat mengirimkan file CSV tersebut kembali ke Frontend sebagai respon unduhan (*download response*). Frontend mendeteksi respon tersebut dan memicu peramban (browser) untuk mengunduh dokumen secara otomatis dengan nama `Laporan_Listrik.csv` ke dalam komputer operator.
