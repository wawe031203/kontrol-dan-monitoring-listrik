#include <Arduino.h>
#include <PZEM004Tv30.h>
#include <ArduinoJson.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <WiFi.h>
#include <SoftwareSerial.h>
#include "config.h"

// ── PZEM Multi Sensor ──────────────────────────────────────
// Sensor 1: Hardware Serial 2 (GPIO 32, 33)
PZEM004Tv30 pzem1(Serial2, PZEM1_RX_PIN, PZEM1_TX_PIN);

// Sensor 2: Hardware Serial 1 (GPIO 19, 18)
PZEM004Tv30 pzem2(Serial1, PZEM2_RX_PIN, PZEM2_TX_PIN);

WebServer server(80);

// ── Relay State ────────────────────────────────────────────
const uint8_t RELAY_PINS[RELAY_COUNT] = {
    RELAY1_PIN, RELAY2_PIN, RELAY3_PIN, RELAY4_PIN
};
bool relayState[RELAY_COUNT] = {false, false, false, false};

// Function Prototypes
bool connectWiFi();
bool loginToServer();
String buildAuthHeader();
bool sendSensorData(int sid, float v, float i, float p, float e, float f, float pf);
void pollRelayStatus();
void handleRelayControl();
String serverGet(const String& endpoint);

// Token JWT untuk Auth ke Server
String authToken = "";

#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"

void setup() {
    WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0); 
    Serial.begin(115200);
    delay(1000);
    Serial.println(F("\n\n========================================"));
    Serial.println(F("  PSTI SYSTEM READY - MULTI SENSOR"));
    Serial.println(F("========================================"));
 
    Serial.println(F("[BOOT] Initializing Relays..."));
    for (int i = 0; i < RELAY_COUNT; i++) {
        pinMode(RELAY_PINS[i], OUTPUT);
        digitalWrite(RELAY_PINS[i], HIGH); 
        delay(200);
    }

    // Connect WiFi
    if (!connectWiFi()) {
        Serial.println(F("[WIFI] Critical Error. Restarting..."));
        delay(5000);
        ESP.restart();
    }

    // Auth
    if (!loginToServer()) {
        Serial.println(F("[AUTH] Login failed. Will retry later..."));
    }

    // Init Hardware Serials
    Serial2.begin(9600, SERIAL_8N1, PZEM1_RX_PIN, PZEM1_TX_PIN);
    Serial.printf("[BOOT] PZEM 1 Serial (H2) RX:%d, TX:%d\n", PZEM1_RX_PIN, PZEM1_TX_PIN);

    Serial1.begin(9600, SERIAL_8N1, PZEM2_RX_PIN, PZEM2_TX_PIN);
    Serial.printf("[BOOT] PZEM 2 Serial (H1) RX:%d, TX:%d\n", PZEM2_RX_PIN, PZEM2_TX_PIN);

    // Setup Web Server Routes for Instant Push
    server.on("/relay/1", HTTP_POST, handleRelayControl);
    server.on("/relay/2", HTTP_POST, handleRelayControl);
    server.on("/relay/3", HTTP_POST, handleRelayControl);
    server.on("/relay/4", HTTP_POST, handleRelayControl);
    server.begin();
    Serial.println(F("[HTTP] Instant Control Server Started on Port 80"));
}

unsigned long lastSensorMillis = 0;
unsigned long lastRelayMillis = 0;

void loop() {
    server.handleClient();

    // Loop Kirim Data Sensor
    if (millis() - lastSensorMillis > SENSOR_INTERVAL_MS) {
        lastSensorMillis = millis();
        
        // Sensor 1
        float v1 = pzem1.voltage();
        float i1 = pzem1.current();
        float p1 = pzem1.power();
        float e1 = pzem1.energy();
        float f1 = pzem1.frequency();
        float pf1 = pzem1.pf();
        Serial.printf("[PZEM 1] V:%.1fV, I:%.2fA, P:%.1fW\n", v1, i1, p1);
        sendSensorData(1, v1, i1, p1, e1, f1, pf1);

        // Sensor 2
        float v2 = pzem2.voltage();
        float i2 = pzem2.current();
        float p2 = pzem2.power();
        float e2 = pzem2.energy();
        float f2 = pzem2.frequency();
        float pf2 = pzem2.pf();
        Serial.printf("[PZEM 2] V:%.1fV, I:%.2fA, P:%.1fW\n", v2, i2, p2);
        sendSensorData(2, v2, i2, p2, e2, f2, pf2);
    }

    // Loop Polling Status Relay
    if (millis() - lastRelayMillis > RELAY_POLL_MS) {
        lastRelayMillis = millis();
        pollRelayStatus();
    }
}

bool connectWiFi() {
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    Serial.printf("[WIFI] Connecting to %s...\n", WIFI_SSID);
    
    int t = 0;
    while (WiFi.status() != WL_CONNECTED && t++ < 40) {
        delay(500);
        Serial.print(".");
    }
    
    if (WiFi.status() == WL_CONNECTED) {
        Serial.println(F("\n[WIFI] Connected!"));
        Serial.print(F("[WIFI] IP Address: "));
        Serial.println(WiFi.localIP());
        return true;
    }
    return false;
}

bool loginToServer() {
    HTTPClient http;
    http.begin(String(SERVER_URL) + "/api/auth/login");
    http.addHeader("Content-Type", "application/json");

    JsonDocument doc;
    doc["username"] = ESP_USERNAME;
    doc["password"] = ESP_PASSWORD;
    String payload;
    serializeJson(doc, payload);

    int httpResponseCode = http.POST(payload);
    if (httpResponseCode == 200) {
        String response = http.getString();
        JsonDocument resDoc;
        deserializeJson(resDoc, response);
        authToken = resDoc["token"].as<String>();
        Serial.println(F("[AUTH] Login Success! Token Received."));
        http.end();
        return true;
    }
    Serial.printf("[AUTH] Login Failed, Error: %d\n", httpResponseCode);
    http.end();
    return false;
}

String buildAuthHeader() {
    return "Bearer " + authToken;
}

bool sendSensorData(int sid, float v, float i, float p, float e, float f, float pf) {
    HTTPClient http;
    http.begin(String(SERVER_URL) + "/api/sensors/" + String(sid));
    http.addHeader("Content-Type", "application/json");
    http.addHeader("Authorization", buildAuthHeader());

    JsonDocument doc;
    doc["voltage"] = isnan(v) ? 0 : v;
    doc["current"] = isnan(i) ? 0 : i;
    doc["power"] = isnan(p) ? 0 : p;
    doc["energy"] = isnan(e) ? 0 : e;
    doc["frequency"] = isnan(f) ? 0 : f;
    doc["pf"] = isnan(pf) ? 0 : pf;

    String payload;
    serializeJson(doc, payload);
    int httpResponseCode = http.POST(payload);
    http.end();
    return httpResponseCode == 200;
}

void pollRelayStatus() {
    HTTPClient http;
    http.begin(String(SERVER_URL) + "/api/relays/status");
    http.addHeader("Authorization", buildAuthHeader());
    
    int code = http.GET();
    if (code != 200) {
        if (code > 0) Serial.printf("[POLL] Failed, HTTP Code: %d\n", code);
        http.end();
        return;
    }

    String response = http.getString();
    http.end();
    
    if (response == "") return;

    JsonDocument doc;
    deserializeJson(doc, response);
    JsonArray arr = doc.as<JsonArray>();

    for (JsonVariant v : arr) {
        int id = v["id"].as<int>();
        bool status = v["status"].as<bool>();
        if (id >= 1 && id <= RELAY_COUNT) {
            if (relayState[id-1] != status) {
                relayState[id-1] = status;
                digitalWrite(RELAY_PINS[id-1], status ? LOW : HIGH);
                Serial.printf("[POLL] Relay %d updated to %s\n", id, status ? "ON" : "OFF");
            }
        }
    }
}

void handleRelayControl() {
    String uri = server.uri();
    int relayId = uri.substring(uri.lastIndexOf('/') + 1).toInt();
    if (relayId < 1 || relayId > RELAY_COUNT) {
        server.send(400, "text/plain", "Invalid Relay ID");
        return;
    }

    if (server.hasArg("plain")) {
        JsonDocument doc;
        deserializeJson(doc, server.arg("plain"));
        bool status = doc["status"].as<bool>();
        relayState[relayId-1] = status;
        digitalWrite(RELAY_PINS[relayId-1], status ? LOW : HIGH);
        server.send(200, "application/json", "{\"success\":true}");
        Serial.printf("[HTTP] Relay %d set to %s\n", relayId, status ? "ON" : "OFF");
    }
}

String serverGet(const String& endpoint) {
    HTTPClient http;
    http.begin(String(SERVER_URL) + endpoint);
    http.addHeader("Authorization", buildAuthHeader());
    int code = http.GET();
    String body = "";
    if (code == 200) body = http.getString();
    http.end();
    return body;
}
