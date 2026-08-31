#ifndef NETWORK_MANAGER_H
#define NETWORK_MANAGER_H

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include "config.h"

class NetworkManager {
public:
    void begin() {
        WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
        Serial.print("Menghubungkan ke WiFi");
        while (WiFi.status() != WL_CONNECTED) {
            delay(500);
            Serial.print(".");
        }
        Serial.println("\nWiFi Terhubung!");
        Serial.print("IP Address: ");
        Serial.println(WiFi.localIP());
    }

    bool isConnected() {
        return WiFi.status() == WL_CONNECTED;
    }

    void postSensorData(String jsonData) {
        if (!isConnected()) return;

        HTTPClient http;
        String url = String("http://") + SERVER_IP + ":" + String(SERVER_PORT) + "/api/sensors";
        
        http.begin(url);
        http.addHeader("Content-Type", "application/json");
        
        int httpResponseCode = http.POST(jsonData);
        
        if (httpResponseCode > 0) {
            Serial.print("Data Terkirim, Kode HTTP: ");
            Serial.println(httpResponseCode);
        } else {
            Serial.print("Error Mengirim Data: ");
            Serial.println(http.errorToString(httpResponseCode).c_str());
        }
        http.end();
    }

    // Mengambil status relay dan menyimpannya ke dalam array yang dikembalikan sebagai parameter
    bool getRelayStatus(int relayStatusArray[4]) {
        if (!isConnected()) return false;

        HTTPClient http;
        String url = String("http://") + SERVER_IP + ":" + String(SERVER_PORT) + "/api/relays";
        
        http.begin(url);
        int httpResponseCode = http.GET();
        
        bool success = false;
        if (httpResponseCode == 200) {
            String payload = http.getString();
            
            // Parsing JSON
            JsonDocument doc;
            DeserializationError error = deserializeJson(doc, payload);
            
            if (!error) {
                // Iterasi JSON array dari backend
                for (JsonObject r : doc.as<JsonArray>()) {
                    int id = r["relay_id"]; // 1, 2, 3, atau 4
                    int st = r["status"];   // 0 atau 1
                    
                    if (id >= 1 && id <= 4) {
                        relayStatusArray[id - 1] = st;
                    }
                }
                success = true;
            } else {
                Serial.println("Gagal parsing JSON Relay");
            }
        }
        http.end();
        return success;
    }
};

#endif
