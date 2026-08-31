#ifndef CONFIG_H
#define CONFIG_H

// ==========================================
// KREDENSIAL JARINGAN (WIFI)
// ==========================================
#define WIFI_SSID "Faiz"
#define WIFI_PASSWORD "12345678"

// ==========================================
// KONFIGURASI SERVER (BACKEND Node.js)
// ==========================================
// Ganti dengan IP Address Laptop/PC Anda (cek via command prompt: ipconfig)
#define SERVER_IP "192.168.100.25" 
//#define SERVER_IP "10.68.162.200"
#define SERVER_PORT 3005

// ==========================================
// KONFIGURASI PIN HARDWARE ESP32
// ==========================================
// Pin untuk 4 buah Relay (Active Low atau Active High tergantung jenis relay)
#define RELAY_1_PIN 14
#define RELAY_2_PIN 25
#define RELAY_3_PIN 26
#define RELAY_4_PIN 27

// Pin untuk komunikasi PZEM-004T (Sensor 1)
#define PZEM1_RX_PIN 16
#define PZEM1_TX_PIN 17

// Pin untuk komunikasi PZEM-004T (Sensor 2)
#define PZEM2_RX_PIN 32
#define PZEM2_TX_PIN 33

// Pin untuk komunikasi PZEM-004T (Sensor 3) - Untuk nanti
#define PZEM3_RX_PIN 18
#define PZEM3_TX_PIN 19

// ==========================================
// KONFIGURASI INTERVAL (Dalam Milidetik)
// ==========================================
#define SENSOR_POST_INTERVAL 5000 // Kirim data sensor setiap 5 detik
#define RELAY_SYNC_INTERVAL 2000  // Cek status relay dari server setiap 2 detik

#endif
