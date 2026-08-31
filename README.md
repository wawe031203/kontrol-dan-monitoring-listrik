# ⚡ PSTI Industrial Energy & Relay Monitoring System (Web Monitoring)

An integrated **IoT Edge & Web Monitoring System (Industry 4.0)** designed for real-time electrical energy consumption monitoring, automated relay load scheduling, and cost estimation. The system seamlessly connects **ESP32 Telemetry Nodes**, a **Node.js/Express Backend**, a **MySQL Database**, and a modern **React (Vite) Glassmorphism Dashboard** featuring an **AI Chat Assistant**.

---

## 🚀 Key Features

- **⚡ Real-Time Energy Monitoring**: Live telemetry visualization of electrical parameters (Voltage, Current, Active Power, Cumulative Energy in kWh, and Billing/Cost estimation).
- **🎛️ Relay Load Control & Automation**: Remote manual control and automated time-based scheduling for relays and industrial equipment loads.
- **🤖 Built-in AI Energy Assistant**: Interactive AI assistant offering energy usage analysis, troubleshooting, and optimization recommendations.
- **📊 Analytics & Exportable Reports**: Historical data analysis, statistics trends, and flexible report generation with CSV/JSON export formats.
- **📡 Resilient Edge Firmware**: ESP32 C++ firmware built with PlatformIO, engineered with network auto-reconnection and local buffering to prevent data loss.

---

## 🛠️ Tech Stack

### **Frontend**
- **Framework**: React 18, Vite
- **Styling**: Vanilla CSS (Modern Dark Glassmorphism aesthetic, responsive layout)
- **Visuals**: Dynamic charts, SVG icons, & Mermaid system architecture diagrams

### **Backend**
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MySQL (`monitoring_listrik`)
- **Controllers**: Sensor Controller, Relay Controller, Schedule Controller, AI Chat Controller

### **Hardware / Firmware**
- **Microcontroller**: ESP32
- **Development Environment**: PlatformIO / C++
- **Firmware Modules**: `NetworkManager`, `SensorManager`, `RelayManager`

---

## 📁 Repository Structure

```text
WEBMONITORING/
├── backend/                  # Node.js Express API & Controllers
│   ├── config/               # Database connection configuration (MySQL)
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
├── swimlane_dashboard.mermaid# System Flowcharts & Swimlanes
└── README.md                 # Project Documentation
```

---

## ⚙️ Getting Started

### Prerequisites
- **Node.js**: v18.x or higher
- **MySQL Server**: Active MySQL server (via Laragon, XAMPP, or standalone) on `localhost:3306`
- **PlatformIO**: (Optional, for compiling/flashing ESP32 firmware)

---

### 1. Database Setup

1. Start your MySQL database service.
2. Create the project database `monitoring_listrik`:
   ```sql
   CREATE DATABASE monitoring_listrik;
   ```

---

### 2. Backend Setup & Execution

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install Node dependencies:
   ```bash
   npm install
   ```
3. Configure environment settings in `.env` if custom credentials are required:
   ```env
   PORT=3005
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=monitoring_listrik
   ```
4. Launch the server:
   ```bash
   npm start
   ```
   *The server will run on `http://localhost:3005` and automatically verify database tables.*

---

### 3. Frontend Setup & Execution

1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install frontend dependencies:
   ```bash
   npm install
   ```
3. Start the Vite local development server:
   ```bash
   npm run dev
   ```
4. Access the web dashboard at `http://localhost:5173`.

---

### 4. ESP32 Edge Device Setup

1. Open the `esp32_firmware` directory in **VS Code** with the **PlatformIO** extension.
2. Configure Wi-Fi credentials and server endpoints in `esp32_firmware/src/config.h`.
3. Connect the ESP32 via USB and select **Upload** in PlatformIO.

---

## 📊 Documentation & Diagrams

Detailed system architecture and interaction flowcharts are included in the repository root:
- `diagram_sistem.mermaid` / `diagram_sistem.svg` - Full Architecture Blueprint
- `swimlane_dashboard.mermaid` & `swimlane_login.mermaid` - Operation Flow Diagrams
- `penjelasan_dashboard_skripsi.md` - Technical Explanations

---

## 📝 License

This project is released for academic, research, and industrial monitoring development purposes.
