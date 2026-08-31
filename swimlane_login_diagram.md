# Diagram Swimlane Proses Login

Berikut adalah diagram swimlane (Activity Diagram dengan Swimlane) untuk alur otentikasi/login pada sistem Web Monitoring, yang membagi alur kerja antara **User**, **Frontend**, serta **Backend & Database**.

```mermaid
graph TD
    %% Subgraph Swimlane User
    subgraph User ["👤 USER (Pengguna)"]
        Start([Mulai]) --> OpenPage[1. Buka Halaman Login]
        OpenPage --> InputCreds[2. Input Username & Password]
        InputCreds --> ClickLogin[3. Klik Tombol Login]
        ShowError[Tampil Pesan Error / Kredensial Salah] --> InputCreds
        NavDashboard[Navigasi ke Dashboard Utama] --> End([Selesai])
    end

    %% Subgraph Swimlane Frontend
    subgraph Frontend ["💻 FRONTEND (Web Client)"]
        ClickLogin --> SendReq[4. Kirim Request HTTP POST /api/auth/login]
        RecvErrResponse[6a. Tangkap Status Error 401/400] --> ShowError
        RecvSuccessResponse[6b. Simpan Auth Token / JWT ke Storage] --> NavDashboard
    end

    %% Subgraph Swimlane Backend & DB
    subgraph BackendDB ["⚙️ BACKEND & DATABASE (Server & MySQL)"]
        SendReq --> CheckInput{5a. Validasi Form Input?}
        CheckInput -- Tidak Lengkap --> RespInvalid[Kirim Respon 400 Bad Request]
        CheckInput -- Valid --> QueryDB[5b. Query User & Verifikasi Password Hash]
        QueryDB --> AuthCheck{5c. Kredensial Cocok?}
        AuthCheck -- Tidak Cocok --> RespAuthFail[Kirim Respon 401 Unauthorized]
        AuthCheck -- Cocok --> GenToken[5d. Generate Auth Token / JWT Session]
        GenToken --> RespSuccess[Kirim Respon 200 OK + Token Data]
    end

    %% Hubungkan Respon Server ke Frontend
    RespInvalid --> RecvErrResponse
    RespAuthFail --> RecvErrResponse
    RespSuccess --> RecvSuccessResponse

    %% Styling Warna Node
    style Start fill:#2e7d32,stroke:#fff,stroke-width:2px,color:#fff
    style End fill:#c62828,stroke:#fff,stroke-width:2px,color:#fff
    style CheckInput fill:#f57c00,stroke:#fff,stroke-width:2px,color:#fff
    style AuthCheck fill:#f57c00,stroke:#fff,stroke-width:2px,color:#fff
```

---

### 📌 Ringkasan Alur Kerja Swimlane:

| Role / Actor | Aksi & Tanggung Jawab |
| :--- | :--- |
| **User (Pengguna)** | Melakukan navigasi ke halaman login, memasukkan kredensial (username & password), dan menekan tombol login. |
| **Frontend (Client)** | Mengirimkan data login melalui REST API (`POST /api/auth/login`), menangani token otentikasi jika sukses, atau menampilkan instruksi error jika gagal. |
| **Backend & Database** | Melakukan sanitasi/validasi data input, melakukan kueri pencarian user dan verifikasi password (bcrypt/hash) pada MySQL Database, memproduksi **JWT Token**, serta mengembalikan status response HTTP. |
