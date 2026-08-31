#ifndef SENSOR_MANAGER_H
#define SENSOR_MANAGER_H

#include <PZEM004Tv30.h>
#include "config.h"

// Kita tidak lagi memparalel sensor karena tanpa dioda tambahan, pin TX antar sensor akan saling tabrakan.
// Solusinya: Kita pisahkan pin RX/TX untuk masing-masing sensor.

#include <SoftwareSerial.h>

// Kita menggunakan trik Dynamic Routing pada Serial2 untuk semua sensor!
// Saat sensor mau dibaca, ESP32 akan memindahkan pin RX/TX Serial2 ke pin sensor tersebut.
// Ini menghilangkan kebutuhan akan SoftwareSerial sama sekali!

class SensorManager {
public:
    void begin() {
        Serial.println("PZEM Sensors Initialized (Dynamic Routing on Serial2)");
        
        // Sangat Penting: Atur semua pin TX sebagai OUTPUT dan berikan arus HIGH.
        // Saat ESP32 memindahkan UART ke pin lain, pin yang ditinggalkan bisa menjadi 'mengambang' (floating),
        // yang membuat lampu PZEM redup dan rawan error (korslet sinyal data). 
        // Dengan ini, saat tidak dibaca, jalur akan dipaksa HIGH (idle/aman) dan lampunya sama terang.
        pinMode(PZEM1_TX_PIN, OUTPUT); digitalWrite(PZEM1_TX_PIN, HIGH);
        pinMode(PZEM2_TX_PIN, OUTPUT); digitalWrite(PZEM2_TX_PIN, HIGH);
        pinMode(PZEM3_TX_PIN, OUTPUT); digitalWrite(PZEM3_TX_PIN, HIGH);
    }

    String getJsonDataArray() {
        // Membaca data dari ketiga sensor dan merangkainya menjadi string JSON array
        String json = "{\"sensors\":[";
        
        // KARENA JALUR KABELNYA SEKARANG SUDAH DIPISAH, KITA TIDAK PERLU PUSING SOAL ALAMAT/ID!
        // Semua sensor akan merespon ke alamat universal "PZEM_DEFAULT_ADDR" (0xF8).
        // Ini menjamin Sensor yang belum diubah alamatnya pun akan tetap terbaca normal.
        json += readSensorAsJson(PZEM1_RX_PIN, PZEM1_TX_PIN, PZEM_DEFAULT_ADDR, 1) + ",";
        json += readSensorAsJson(PZEM2_RX_PIN, PZEM2_TX_PIN, PZEM_DEFAULT_ADDR, 2) + ",";
        json += readSensorAsJson(PZEM3_RX_PIN, PZEM3_TX_PIN, PZEM_DEFAULT_ADDR, 3);
        
        json += "]}";
        return json;
    }

private:
    String readSensorAsJson(int rx, int tx, int addr, int id) {
        // Deklarasi dinamis: ini secara otomatis memanggil Serial2.begin() 
        // dan memindahkan jalur fisik RX/TX ESP32 ke pin yang diminta.
        PZEM004Tv30 pzem(Serial2, rx, tx, addr);
        
        // JEDA SANGAT PENTING: Beri waktu HardwareSerial untuk stabil di pin yang baru.
        // Jika tidak ada jeda, bacaan pertama (Tegangan/Arus) akan selalu gagal (0).
        delay(200);

        float v = pzem.voltage();
        if (isnan(v)) {
            delay(100);
            v = pzem.voltage(); // Coba sekali lagi jika masih gagal
        }

        float i = pzem.current();
        float p = pzem.power();
        float e = pzem.energy();
        float f = pzem.frequency();
        float pf = pzem.pf();

        // Jika bacaan gagal, gunakan angka 0 agar format JSON tidak rusak (NaN)
        if (isnan(v)) v = 0.0;
        if (isnan(i)) i = 0.0;
        if (isnan(p)) p = 0.0;
        if (isnan(e)) e = 0.0;
        if (isnan(f)) f = 0.0;
        if (isnan(pf)) pf = 0.0;

        // Kembalikan pin TX ini ke mode idle (OUTPUT HIGH) sebelum berpindah ke sensor lain
        // agar sensor ini tidak merasa kebingungan (mendapat sinyal palsu)
        pinMode(tx, OUTPUT);
        digitalWrite(tx, HIGH);

        return String("{\"id\":") + id + 
               ",\"v\":" + String(v, 2) + 
               ",\"i\":" + String(i, 3) + 
               ",\"p\":" + String(p, 2) + 
               ",\"e\":" + String(e, 3) + 
               ",\"f\":" + String(f, 1) + 
               ",\"pf\":" + String(pf, 2) + "}";
    }
};

#endif
