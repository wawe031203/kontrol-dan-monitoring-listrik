#ifndef APP_TASKS_H
#define APP_TASKS_H

#include <Arduino.h>
#include "config.h"
#include "RelayManager.h"
#include "SensorManager.h"
#include "NetworkManager.h"

extern RelayManager relayManager;
extern SensorManager sensorManager;
extern NetworkManager networkManager;

void taskWifiMonitor(void *parameter) {
    (void)parameter;

    for (;;) {
        if (!networkManager.isConnected()) {
            Serial.println("Koneksi WiFi terputus. Mencoba menghubungkan kembali...");
            networkManager.begin();
        }
        vTaskDelay(pdMS_TO_TICKS(5000));
    }
}

void taskSensorPost(void *parameter) {
    (void)parameter;

    for (;;) {
        Serial.println("\n[TUGAS] Membaca Sensor PZEM...");
        String jsonData = sensorManager.getJsonDataArray();

        Serial.println("Data JSON yang akan dikirim:");
        Serial.println(jsonData);

        networkManager.postSensorData(jsonData);
        vTaskDelay(pdMS_TO_TICKS(SENSOR_POST_INTERVAL));
    }
}

void taskDeviceHeartbeat(void *parameter) {
    (void)parameter;

    for (;;) {
        networkManager.postHeartbeat();
        vTaskDelay(pdMS_TO_TICKS(DEVICE_HEARTBEAT_INTERVAL));
    }
}

void taskRelaySync(void *parameter) {
    (void)parameter;

    for (;;) {
        int relayStatus[4] = {0, 0, 0, 0};

        if (networkManager.getRelayStatus(relayStatus)) {
            for (int i = 0; i < 4; i++) {
                relayManager.updateRelay(i + 1, relayStatus[i]);
            }
        }

        vTaskDelay(pdMS_TO_TICKS(RELAY_SYNC_INTERVAL));
    }
}

class AppTasks {
public:
    static void begin() {
        xTaskCreatePinnedToCore(taskWifiMonitor, "wifiMonitor", 4096, NULL, 2, NULL, 0);
        xTaskCreatePinnedToCore(taskSensorPost, "sensorPost", 4096, NULL, 3, NULL, 1);
        xTaskCreatePinnedToCore(taskDeviceHeartbeat, "deviceHeartbeat", 4096, NULL, 2, NULL, 1);
        xTaskCreatePinnedToCore(taskRelaySync, "relaySync", 4096, NULL, 2, NULL, 1);
    }
};

#endif
