const db = require('../config/database');

let lastSavedTimes = { 1: 0, 2: 0, 3: 0 };
let latestSensorData = { 1: null, 2: null, 3: null };

// Menyimpan data sensor dari ESP32 (POST)
exports.saveSensorData = async (req, res) => {
    let { sensors } = req.body;
    
    if (!sensors || !Array.isArray(sensors)) {
        return res.status(400).json({ error: "Format data tidak valid, butuh array 'sensors'." });
    }

    try {
        const connection = await db.getConnection();
        await connection.beginTransaction();

        for (let s of sensors) {
            // Update in-memory for realtime dashboard (tiap 5 detik)
            latestSensorData[s.id] = {
                sensor_id: s.id,
                voltage: s.v,
                current: s.i,
                power: s.p,
                energy: s.e,
                frequency: s.f || 50.0,
                pf: s.pf || 1.0,
                timestamp: new Date()
            };

            // Cek setting interval dari database
            const [settingRows] = await connection.query(
                `SELECT setting_key, setting_value FROM settings WHERE setting_key IN (?, ?)`, 
                [`recordInterval${s.id}`, `recordingEnabled${s.id}`]
            );
            
            let interval = 60; 
            let enabled = true;

            settingRows.forEach(row => {
                if(row.setting_key === `recordInterval${s.id}`) interval = parseInt(row.setting_value);
                if(row.setting_key === `recordingEnabled${s.id}`) enabled = (row.setting_value === '1' || row.setting_value === 'true');
            });

            if (!enabled) continue; // Skip jika dimatikan

            const now = Date.now();
            if (now - (lastSavedTimes[s.id] || 0) >= (interval * 1000)) {
                await connection.query(
                    `INSERT INTO sensors (sensor_id, voltage, current, power, energy, frequency, pf) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [s.id, s.v, s.i, s.p, s.e, s.f || 50.0, s.pf || 1.0]
                );
                lastSavedTimes[s.id] = now;
            }
        }

        await connection.commit();
        connection.release();
        res.json({ success: true, message: "Data sensor diterima." });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Mengambil histori data semua sensor (GET)
exports.getAllSensorsData = async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const { start_date, end_date } = req.query;
    try {
        let query = `SELECT * FROM sensors`;
        let params = [];

        if (start_date && end_date) {
            query += ` WHERE DATE(timestamp) >= ? AND DATE(timestamp) <= ?`;
            params.push(start_date, end_date);
        }
        
        query += ` ORDER BY timestamp DESC`;
        
        if (limit) {
            query += ` LIMIT ?`;
            params.push(limit);
        } else if (!start_date && !end_date) {
            query += ` LIMIT ?`;
            params.push(100);
        }

        const [rows] = await db.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Mengambil data terbaru untuk masing-masing sensor (untuk Dashboard realtime)
exports.getLatestSensorsData = async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s1.* 
            FROM sensors s1
            INNER JOIN (
                SELECT sensor_id, MAX(id) as max_id 
                FROM sensors 
                GROUP BY sensor_id
            ) s2 ON s1.id = s2.max_id
        `);
        
        const result = {};
        
        // Data dari database (sebagai fallback kalau memory kosong)
        rows.forEach(r => {
            result[`sensor${r.sensor_id}`] = r;
        });

        // Timpa dengan data live dari memori (update konstan dari ESP32)
        for (let i = 1; i <= 3; i++) {
            if (latestSensorData[i]) {
                result[`sensor${i}`] = latestSensorData[i];
            }
        }

        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Mengambil histori data untuk satu sensor tertentu (GET)
exports.getSensorData = async (req, res) => {
    const { id } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit) : null;
    const { start_date, end_date } = req.query;
    try {
        let query = `SELECT * FROM sensors WHERE sensor_id = ?`;
        let params = [id];

        if (start_date && end_date) {
            query += ` AND DATE(timestamp) >= ? AND DATE(timestamp) <= ?`;
            params.push(start_date, end_date);
        }
        
        query += ` ORDER BY timestamp DESC`;
        
        if (limit) {
            query += ` LIMIT ?`;
            params.push(limit);
        } else if (!start_date && !end_date) {
            query += ` LIMIT ?`;
            params.push(100);
        }

        const [rows] = await db.query(query, params);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Menghapus data histori satu sensor (DELETE)
exports.clearSensorData = async (req, res) => {
    const { id } = req.params;
    try {
        if (id === 'all') {
            await db.query(`DELETE FROM sensors`);
            res.json({ success: true, message: `Seluruh data sensor telah dikosongkan.` });
        } else {
            await db.query(`DELETE FROM sensors WHERE sensor_id = ?`, [id]);
            res.json({ success: true, message: `Data sensor ${id} telah dikosongkan.` });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
