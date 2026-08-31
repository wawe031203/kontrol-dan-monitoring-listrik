# Penjelasan Alur Sistem dan Perangkat Keras (Flowchart Skripsi)

Dokumen ini berisi penjelasan terperinci mengenai alur kerja sistem kontrol dan monitoring listrik yang digambarkan pada flowchart skripsi. Narasi ini dirancang menggunakan bahasa akademis formal yang sesuai untuk bab perancangan atau bab pembahasan pada naskah skripsi.

---

## Deskripsi Alur Kerja Sistem Kontrol dan Monitoring

Secara garis besar, flowchart tersebut menggambarkan siklus kerja tertutup (*closed-loop system*) yang dimulai dari inisialisasi perangkat keras mikrokontroler ESP32, sinkronisasi saklar (relay), pembacaan sensor listrik, pengiriman data melalui protokol HTTP, hingga pemrosesan di sisi server (*backend*) dan visualisasi pada halaman antarmuka website (*frontend*).

Berikut adalah penjelasan rinci dari setiap tahapan alur sistem:

### 1. Inisialisasi dan Koneksi Jaringan Perangkat (Booting & WiFi Connection)
Proses dimulai ketika perangkat mendapatkan catu daya listrik (*Power ON*). 
* Perangkat ESP32 akan melakukan inisialisasi pin-pin I/O dan perangkat lunak di dalamnya.
* Perangkat kemudian masuk ke dalam fase pencarian dan penyambungan koneksi internet melalui jaringan Wi-Fi (*ESP Mencari IP Address*).
* Sistem melakukan pengecekan kondisi apakah alamat IP Wi-Fi berhasil didapatkan (*IP Address WiFi ditemukan?*). 
  * Jika **Tidak**, perangkat akan kembali melakukan perulangan (*looping*) untuk mencoba menghubungkan kembali ke jaringan Wi-Fi.
  * Jika **Ya**, sistem jaringan internal pada ESP32 dinyatakan aktif (*Sistem ESP aktif*).

### 2. Sinkronisasi Awal Status Saklar (Relay Synchronization)
Setelah jaringan aktif, sebelum membaca sensor, ESP32 menyelaraskan kondisi saklar fisik dengan kondisi terakhir yang tersimpan di server.
* Perangkat ESP32 mengirimkan permintaan data ke server untuk memeriksa status saklar (*ESP Meminta Status Relay*).
* Permintaan tersebut diarahkan ke server untuk memeriksa database (*Cek Database Relay*).
* Sistem mengevaluasi status saklar apakah dalam kondisi aktif (*Relay Aktif?*).
  * Jika **Ya**, perangkat keras akan mengaktifkan relay fisik (*Aktif*), lalu melanjutkan ke tahap pembacaan sensor.
  * Jika **Tidak (Mati)**, perangkat keras akan mematikan relay fisik (*Mati*), lalu melanjutkan ke tahap pembacaan sensor.

### 3. Akuisisi Data Sensor (Sensor Data Acquisition)
* Mikrokontroler ESP32 melakukan pembacaan parameter kelistrikan melalui sensor PZEM-004T (*ESP Membaca Sensor 1, 2, 3*). Parameter yang dibaca meliputi nilai tegangan (*voltage*), arus (*current*), dan daya listrik (*power*).

### 4. Transmisi Data ke Server Melalui Nginx (Data Transmission & Routing)
* Setelah data terkumpul, ESP32 mengirimkan data tersebut ke server pusat (*ESP Mengirimkan Data ke Server*).
* Pengiriman data dilakukan menggunakan protokol komunikasi HTTP dengan metode kirim data (*HTTP POST*) ke titik akhir (*endpoint*) `/api/sensors`.
* Di sisi server, paket data yang masuk pertama kali diterima dan disaring oleh **Nginx** yang bertindak sebagai *Reverse Proxy* untuk mengatur lalu lintas data dan keamanan sebelum diteruskan ke aplikasi utama.
* Nginx meneruskan paket data ke aplikasi server berbasis Express.js (*Express Backend*).

### 5. Validasi Data dan Penyimpanan ke Database (Data Validation & Database Insert)
* Express Backend melakukan pemeriksaan integritas dan kecocokan format data yang dikirim oleh ESP32 (*Data Valid?*).
  * Jika data **Tidak Valid** (misalnya data kosong, rusak, atau salah format), server akan menolak data tersebut dan mengirimkan kembali kode status kesalahan (*HTTP 400 Bad Request*).
  * Jika data **Valid**, server akan menjalankan perintah query SQL insert (*SQL Query Insert*) untuk menulis dan menyimpan data sensor tersebut secara permanen ke dalam tabel database (*Database Sensor*).

### 6. Visualisasi Informasi pada Antarmuka Web (Web Rendering & Display)
* Di sisi pengguna, aplikasi halaman web (Frontend) melakukan permintaan pengambilan data secara berkala (*Express Get / API Web*) dari database server.
* Server mengembalikan data kelistrikan yang tersimpan di database, lalu antarmuka web memproses dan menampilkannya dalam bentuk tabel informasi dan grafik pemantauan yang mudah dibaca oleh operator (*Tampil Website*).
