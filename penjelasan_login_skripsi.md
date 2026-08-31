# Penjelasan Alur Login Sistem (Flowchart/Sequence Diagram Skripsi)

Dokumen ini berisi penjelasan terperinci mengenai alur kerja autentikasi (login) operator yang digambarkan pada diagram UML alur login. Narasi ini dirancang menggunakan bahasa akademis formal yang sesuai untuk bab perancangan atau bab pembahasan pada naskah skripsi Anda.

---

## Deskripsi Alur Kerja Proses Autentikasi (Login)

Proses login merupakan mekanisme keamanan pertama yang dilalui oleh pengguna (operator) untuk memastikan bahwa akses ke halaman dashboard kontrol daya hanya diberikan kepada pihak yang memiliki wewenang. Proses ini melibatkan interaksi antara operator, antarmuka halaman login (Frontend), server pengolah data (Backend), dan sistem verifikasi keamanan kunci digital (JWT).

Berikut adalah tahapan proses autentikasi secara rinci:

### 1. Pengisian Kredensial Pengguna (Operator Input)
Proses dimulai ketika pengguna (operator) membuka halaman autentikasi sistem.
* Operator memasukkan pengenal akses berupa ID Operator dan Kode Akses (sandi) pada kolom masukan yang disediakan di halaman layar.
* Operator mengeklik tombol Autentikasi dan Masuk untuk memulai proses verifikasi.

### 2. Validasi Kolom Masukan (Frontend Form Validation)
Sebelum data dikirimkan ke server pusat, sistem pada tampilan layar (Frontend) melakukan pengecekan awal secara mandiri.
* Sistem memeriksa apakah seluruh kolom pengisian (ID Operator dan Kode Akses) sudah terisi penuh.
* **Kondisi Pengisian Kosong**: Jika terdapat kolom yang kosong, sistem Frontend secara langsung menolak pengiriman data ke server dan memunculkan pesan kesalahan di layar berupa pemberitahuan bahwa ID Operator dan Kode Akses wajib diisi. Operator dikembalikan ke tahap pengisian data.
* **Kondisi Pengisian Lengkap**: Jika seluruh kolom terisi, Frontend mengaktifkan animasi loading (sedang memproses) untuk menandakan proses kirim data sedang berjalan, lalu melanjutkan alur ke pengiriman data ke server.

### 3. Transmisi Data dan Verifikasi Server (Backend Request)
* Frontend mengirimkan paket data ID dan Kode Akses yang telah diinputkan menuju Server Pusat melalui jalur komunikasi HTTP POST menuju endpoint `/api/auth/login`.
* Server Pusat menerima paket data tersebut dan membandingkannya dengan data resmi yang tersimpan di dalam memori atau database sistem (pada sistem ini menggunakan kredensial default admin/admin).

### 4. Keputusan Autentikasi dan Pembuatan Kunci Akses (Authentication & Token Generation)
Sistem mengevaluasi kecocokan data masukan dari operator:

* **Skenario A: Data Kredensial Benar (Login Sukses)**
  * Jika ID Operator dan Kode Akses cocok dengan data server, Server Pusat meneruskan permintaan ke sistem keamanan internal untuk membuat kunci akses digital (JWT Token).
  * Sistem Kunci Akses (JWT) membuat tanda pengenal digital terenkripsi yang memiliki batas waktu aktif selama 12 jam.
  * Server Pusat mengembalikan respon sukses beserta token kunci akses tersebut ke Frontend.
  * Frontend menerima respon sukses tersebut, menghentikan animasi pemrosesan, menyimpan token kunci akses secara aman di dalam penyimpanan lokal browser (sessionStorage), dan secara otomatis mengalihkan layar operator menuju Halaman Utama (Dashboard) dengan delay selama 1000 milidetik.

* **Skenario B: Data Kredensial Salah (Login Gagal)**
  * Jika ID Operator atau Kode Akses tidak cocok, Server Pusat menghentikan proses verifikasi dan mengirimkan status penolakan login ke Frontend.
  * Frontend menerima sinyal kegagalan dari server, menonaktifkan animasi loading, serta memunculkan pesan peringatan di layar bahwa Username atau password salah. Operator diarahkan kembali untuk mengoreksi masukan mereka pada kolom login.
