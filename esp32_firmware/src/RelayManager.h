#ifndef RELAY_MANAGER_H
#define RELAY_MANAGER_H

#include <Arduino.h>
#include "config.h"

class RelayManager {
public:
    void begin() {
        pinMode(RELAY_1_PIN, OUTPUT);
        pinMode(RELAY_2_PIN, OUTPUT);
        pinMode(RELAY_3_PIN, OUTPUT);
        pinMode(RELAY_4_PIN, OUTPUT);

        // Pastikan semua relay mati pada awalnya (Ubah ke HIGH jika relay Anda Active-Low)
        turnOffAll();
    }

    void turnOffAll() {
        // Relay jenis Active-Low: HIGH = MATI, LOW = MENYALA
        digitalWrite(RELAY_1_PIN, HIGH);
        digitalWrite(RELAY_2_PIN, HIGH);
        digitalWrite(RELAY_3_PIN, HIGH);
        digitalWrite(RELAY_4_PIN, HIGH);
    }

    void updateRelay(int relayId, int status) {
        // Status 1 = ON (LOW), 0 = OFF (HIGH)
        int pinState = (status == 1) ? LOW : HIGH; 

        switch (relayId) {
            case 1: digitalWrite(RELAY_1_PIN, pinState); break;
            case 2: digitalWrite(RELAY_2_PIN, pinState); break;
            case 3: digitalWrite(RELAY_3_PIN, pinState); break;
            case 4: digitalWrite(RELAY_4_PIN, pinState); break;
            default: break;
        }
    }
};

#endif
