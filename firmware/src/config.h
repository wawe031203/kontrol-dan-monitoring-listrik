#ifndef CONFIG_H
#define CONFIG_H

#include <Arduino.h>

// WiFi Configuration
#define WIFI_SSID       "Faiz"
#define WIFI_PASSWORD   "12345678"

// Server Configuration
#define SERVER_URL      "http://192.168.100.25:3000"
#define API_KEY         "psti-monitoring-key-2024"

// Device ID (Unique for each ESP32)
#define DEVICE_ID       "ESP32_UNIT_001"

// Helper for String conversion
#define STRINGIFY(x) #x
#define TOSTRING(x) STRINGIFY(x)

// Kredensial login ESP32 ke server
#define ESP_USERNAME  "admin"
#define ESP_PASSWORD  "admin123"

// --- PZEM 1 ---
#define PZEM1_RX_PIN   33
#define PZEM1_TX_PIN   32

// --- PZEM 2 ---
#define PZEM2_RX_PIN   19
#define PZEM2_TX_PIN   18

// --- Multi Sensor Config ---
#define NUM_SENSORS  2
#define SENSOR1_RX   PZEM1_RX_PIN
#define SENSOR1_TX   PZEM1_TX_PIN
#define SENSOR2_RX   PZEM2_RX_PIN
#define SENSOR2_TX   PZEM2_TX_PIN

// --- Pin Relay (Active LOW) ---
#define RELAY1_PIN    14
#define RELAY2_PIN    25
#define RELAY3_PIN    26
#define RELAY4_PIN    27
#define RELAY_COUNT   4

// --- Timing ---
#define SENSOR_INTERVAL_MS   5000   // Kirim data sensor tiap 5 detik
#define RELAY_POLL_MS        1000   // Dipercepat ke 1 detik untuk VPS
#define WIFI_RECONNECT_MS   10000   // Cek WiFi tiap 10 detik

#endif
