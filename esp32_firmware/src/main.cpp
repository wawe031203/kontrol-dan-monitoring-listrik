#include <Arduino.h>
#include "config.h"
#include "RelayManager.h"
#include "SensorManager.h"
#include "NetworkManager.h"

// Instansiasi dari masing-masing komponen
RelayManager relayManager;
SensorManager sensorManager;
NetworkManager networkManager;

// Variabel untuk melacak waktu (Non-blocking delay menggunakan millis)
unsigned long lastSensorPostTime = 0;
unsigned long lastRelaySyncTime = 0;

void setup() {
    Serial.begin(115200);
    delay(1000);
    Serial.println("\n--- Sistem Monitoring Daya ESP32 Memulai ---");

    // Inisialisasi Komponen
    relayManager.begin();
    sensorManager.begin();
    networkManager.begin();
}

void loop() {
    unsigned long currentMillis = millis();

    // Pastikan WiFi tetap terhubung
    if (!networkManager.isConnected()) {
        Serial.println("Koneksi WiFi terputus. Mencoba menghubungkan kembali...");
        networkManager.begin();
    }

    // 1. TUGAS: Membaca Sensor & Mengirim Data (POST)
    if (currentMillis - lastSensorPostTime >= SENSOR_POST_INTERVAL) {
        lastSensorPostTime = currentMillis;
        
        Serial.println("\n[TUGAS] Membaca Sensor PZEM...");
        String jsonData = sensorManager.getJsonDataArray();
        
        Serial.println("Data JSON yang akan dikirim:");
        Serial.println(jsonData);
        
        networkManager.postSensorData(jsonData);
    }

    // 2. TUGAS: Mengambil Status Relay dari Database (GET)
    if (currentMillis - lastRelaySyncTime >= RELAY_SYNC_INTERVAL) {
        lastRelaySyncTime = currentMillis;
        
        // Array untuk menampung status 4 relay (index 0=Relay1, dst.)
        int relayStatus[4] = {0, 0, 0, 0}; 
        
        if (networkManager.getRelayStatus(relayStatus)) {
            // Jika berhasil mengambil data dari server, perbarui saklar fisik
            for (int i = 0; i < 4; i++) {
                relayManager.updateRelay(i + 1, relayStatus[i]);
            }
        }
    }
}
