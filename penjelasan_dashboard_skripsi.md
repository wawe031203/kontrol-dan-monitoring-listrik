# Penjelasan Alur Menu Dashboard (Sequence Diagram Skripsi)

Dokumen ini berisi penjelasan terperinci mengenai alur kerja sistem di halaman utama (Dashboard) yang digambarkan pada diagram UML alur Dashboard. Narasi ini dirancang menggunakan bahasa akademis formal yang sesuai untuk bab perancangan atau bab pembahasan pada naskah skripsi Anda.

---

## Deskripsi Alur Kerja Menu Dashboard

Halaman Dashboard merupakan antarmuka utama yang digunakan oleh operator untuk memantau keadaan sensor listrik secara realtime dan mengoperasikan fitur-fitur kontrol. Halaman ini memiliki empat fitur interaktif utama yang masing-masing memiliki alur komunikasi data tersendiri antara Frontend (Tampilan), Backend (Server Pusat), Database (Sistem Penyimpanan), dan API eksternal (Layanan AI Gemini).

Berikut adalah penjelasan rinci untuk setiap alur fitur pada menu Dashboard:

### 1. Fitur Pemantauan Data Listrik Realtime (Realtime Monitoring)
Mekanisme ini berjalan secara otomatis untuk menyajikan data kondisi kelistrikan terkini kepada operator.
* **Proses Request**: Aplikasi Frontend secara berkala (setiap 3 detik) mengirimkan permintaan data terbaru ke Server Pusat dengan menyertakan Kunci Akses (JWT token) sebagai verifikasi identitas.
* **Proses Query**: Server Pusat memvalidasi Kunci Akses, kemudian melakukan query data sensor terbaru dari tabel sensor di dalam Database Sistem.
* **Proses Response**: Database mengirimkan baris data parameter kelistrikan (tegangan/volt, arus/ampere, daya/watt, dan nilai akumulasi energi/kWh) ke Server Pusat.
* **Proses Update Tampilan**: Server Pusat mengirimkan data tersebut dalam format JSON ke Frontend, lalu Frontend memproses data tersebut untuk memperbarui angka-angka visual sensor listrik pada layar operator secara realtime.

### 2. Fitur Kontrol Saklar Manual (Manual Switch Relay Control)
Mekanisme ini digunakan oleh operator untuk memutus atau mengalirkan arus listrik pada saklar fisik secara langsung dari website.
* **Proses Perintah**: Operator mengeklik tombol saklar (ON/OFF) pada layar Frontend.
* **Proses Pengiriman**: Frontend mengirimkan perintah perubahan saklar beserta Kunci Akses menuju Server Pusat.
* **Proses Simpan Status**: Server Pusat memproses permintaan dan mengeksekusi perintah SQL UPDATE untuk memperbarui status saklar (aktif/mati) pada tabel saklar di dalam Database Sistem.
* **Proses Feedback**: Database mengirimkan konfirmasi keberhasilan penyimpanan status, lalu Server Pusat mengembalikan respon sukses ke Frontend. Frontend kemudian secara instan mengubah warna dan indikator tombol saklar pada layar operator.

### 3. Fitur Penjadwalan Otomatis Saklar (Automated Timer Scheduling)
Fitur ini memungkinkan operator untuk menetapkan waktu otomatis kapan saklar harus menyala atau mati secara terjadwal.
* **Proses Input**: Operator menentukan jam kerja saklar (ON/OFF) lalu mengeklik tombol Simpan pada form penjadwalan.
* **Proses Simpan Jadwal**: Frontend mengirimkan data jadwal baru ke Server Pusat. Server Pusat menjalankan perintah SQL INSERT untuk menambahkan baris jadwal baru ke dalam tabel schedules di Database Sistem.
* **Proses Pembaruan Daftar**: Setelah database mengonfirmasi data tersimpan, Server Pusat mengirimkan daftar seluruh jadwal aktif terbaru ke Frontend. Frontend langsung memperbarui dan menampilkan daftar jadwal tersebut di layar operator.

### 4. Fitur Tanya Jawab dengan Asisten AI Gemini (Gemini AI Integration)
Fitur asisten pintar yang membantu operator melakukan analisis pemakaian listrik melalui obrolan teks.
* **Proses Kirim Pesan**: Operator menulis pertanyaan tentang pemakaian listrik di kolom chat lalu mengeklik tombol Kirim.
* **Proses Pengumpulan Konteks**: Frontend mengirimkan pesan obrolan ke Server Pusat. Server Pusat mendeteksi kebutuhan data kelistrikan, lalu melakukan query penarikan data riwayat sensor dari Database Sistem.
* **Proses Pemanggilan API**: Database mengirimkan data riwayat pemakaian, lalu Server Pusat menyusun prompt yang menggabungkan pertanyaan operator dengan riwayat data listrik tersebut. Server Pusat mengirimkan prompt tersebut ke API Layanan AI Gemini.
* **Proses Balasan Chat**: Layanan AI Gemini memproses analisis data dan mengirimkan jawaban teks kembali ke Server Pusat. Server Pusat meneruskan jawaban tersebut ke Frontend, dan Frontend menampilkannya di dalam bubble chat obrolan di layar operator.
