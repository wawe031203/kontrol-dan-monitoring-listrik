const mysql = require('mysql2/promise');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

// Create connection pool
const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'psti_monitoring',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

async function initDatabase() {
    try {
        // Tabel Sensor
        await pool.query(`CREATE TABLE IF NOT EXISTS sensors (
            id INT AUTO_INCREMENT PRIMARY KEY,
            sensor_id INT NOT NULL,
            voltage FLOAT NOT NULL,
            current FLOAT NOT NULL,
            power FLOAT NOT NULL,
            energy FLOAT NOT NULL,
            frequency FLOAT DEFAULT 50.0,
            pf FLOAT DEFAULT 1.0,
            timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);

        // Tabel Relay
        await pool.query(`CREATE TABLE IF NOT EXISTS relays (
            id INT AUTO_INCREMENT PRIMARY KEY,
            relay_id INT UNIQUE NOT NULL,
            status INT DEFAULT 0,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )`);

        // Inisialisasi 4 Relay default
        await pool.query(`INSERT IGNORE INTO relays (relay_id, status) VALUES (1,0), (2,0), (3,0), (4,0)`);

        // Tabel Settings
        await pool.query(`CREATE TABLE IF NOT EXISTS settings (
            setting_key VARCHAR(255) PRIMARY KEY,
            setting_value VARCHAR(255) NOT NULL
        )`);
        
        // Tabel Schedules
        await pool.query(`CREATE TABLE IF NOT EXISTS schedules (
            id INT AUTO_INCREMENT PRIMARY KEY,
            relay_id INT NOT NULL,
            on_time VARCHAR(10) NOT NULL,
            off_time VARCHAR(10) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);
        
        // Inisialisasi Setting Tarif Listrik
        await pool.query(`INSERT IGNORE INTO settings (setting_key, setting_value) VALUES ('electricity_tariff', '1444.7')`);
        
        console.log('✅ Terhubung ke database MySQL dan tabel berhasil diinisialisasi.');
    } catch (err) {
        console.error('❌ Gagal terhubung/inisialisasi database MySQL:', err.message);
        console.error('⚠️ Pastikan MySQL/Laragon menyala dan database "monitoring_listrik" sudah dibuat!');
    }
}

initDatabase();

module.exports = pool;
