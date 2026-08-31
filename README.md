# 🌿 Smart Hydroponics & Industrial Monitoring System (PSTI Web Monitoring)

An integrated **IoT Edge & Web Monitoring System** designed for automated hydroponic management and energy/relay control. The system links **ESP32 Microcontrollers**, a **Node.js/Express Backend**, a **MySQL Database**, and a modern **React (Vite) Glassmorphism Dashboard** complete with an **AI Chat Assistant**.

---

## 🚀 Key Features

- **⚡ Real-Time Telemetry & Sensor Monitoring**: Live visualization of hydroponic parameters and sensor data (pH, EC, Water Level, Temperature, Energy/Power consumption).
- **🎛️ Automated & Manual Relay Control**: Remote control of dosing pumps, water pumps, lights, and fans, with support for automated scheduling.
- **🤖 Built-in AI Chat Assistant**: AI-powered advice and diagnostic assistant integrated directly into the dashboard interface.
- **📊 Analytics & Exportable Reports**: Comprehensive data visualization, statistical trends, and export capabilities (CSV / JSON reports).
- **📡 Resilient Edge Firmware**: ESP32 C++ firmware built with PlatformIO featuring network reconnection logic and local buffering to prevent data loss.

---

## 🛠️ Tech Stack

### **Frontend**
- **Framework**: React 18, Vite
- **Styling**: Vanilla CSS (Modern Dark Glassmorphism aesthetic, responsive layout)
- **Icons & Visuals**: SVG icons, custom charts & mermaid diagrams

### **Backend**
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL
- **ORM / Querying**: MySQL2 / Custom Controller Layer

### **Firmware (Hardware)**
- **Microcontroller**: ESP32
- **Environment**: PlatformIO / C++
- **Modules**: `NetworkManager`, `SensorManager`, `RelayManager`

---

## 📁 Repository Structure

```text
WEBMONITORING/
├── backend/                  # Node.js Express API & Database Controllers
│   ├── config/               # Database connection configuration
│   ├── controllers/          # Business logic (Sensor, Relay, Schedule, AI Chat)
│   ├── routes/               # API endpoints (/api/...)
│   └── server.js             # Main server entry point (Port 3005)
├── frontend/                 # React + Vite Web Application
│   ├── src/
│   │   ├── components/       # UI Components (AIChat, etc.)
│   │   ├── pages/            # Dashboard, Monitoring, Statistics, Laporan, Login
│   │   └── hooks/            # Custom hooks (Theme management, etc.)
│   └── vite.config.js
├── esp32_firmware/           # ESP32 C++ Firmware (PlatformIO Project)
│   ├── src/                  # main.cpp, SensorManager, RelayManager, NetworkManager
│   └── platformio.ini        # PlatformIO configuration file
├── diagram_sistem.mermaid    # System Architecture Diagrams
├── swimlane_dashboard.mermaid# Swimlane diagrams for system workflows
└── README.md                 # Project Documentation
```

---

## ⚙️ Getting Started

### Prerequisites
- **Node.js**: v18.x or higher
- **MySQL / Laragon / XAMPP**: Active MySQL database server running on `localhost:3306`
- **PlatformIO**: (Optional, for building/flashing ESP32 firmware)

---

### 1. Database Setup

1. Start your local MySQL server (e.g., via Laragon or XAMPP).
2. Create a database named `monitoring_listrik` (or customize in `backend/config/database.js`):
   ```sql
   CREATE DATABASE monitoring_listrik;
   ```

---

### 2. Backend Setup & Run

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Configure environment variables by creating a `.env` file inside `backend/` if needed:
   ```env
   PORT=3005
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=monitoring_listrik
   ```
4. Start the backend server:
   ```bash
   npm start
   ```
   *The server will run at `http://localhost:3005` and initialize tables automatically.*

---

### 3. Frontend Setup & Run

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Open your browser at `http://localhost:5173` to access the dashboard.

---

### 4. ESP32 Firmware Setup

1. Open the `esp32_firmware` folder in **VS Code** with the **PlatformIO** extension installed.
2. Update Wi-Fi SSID and Backend API URL in `esp32_firmware/src/config.h`.
3. Connect your ESP32 board via USB.
4. Click **Build & Upload** in PlatformIO.

---

## 📊 System Diagrams & Documentation

Detailed technical documentation and architectural diagrams can be found in the repository root:
- `diagram_sistem.mermaid` / `diagram_sistem.svg` - Architecture & Data Flow
- `swimlane_dashboard.mermaid` - Dashboard Interaction Flowchart
- `penjelasan_dashboard_skripsi.md` - System Module Documentation

---

## 📝 License

This project is open-source and available for educational and development purposes.
