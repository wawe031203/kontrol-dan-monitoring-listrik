const db = require('../config/database');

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
            await connection.query(
                `INSERT INTO sensors (sensor_id, voltage, current, power, energy, frequency, pf) VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [s.id, s.v, s.i, s.p, s.e, s.f || 50.0, s.pf || 1.0]
            );
        }

        await connection.commit();
        connection.release();
        res.json({ success: true, message: "Data sensor berhasil disimpan." });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Mengambil histori data semua sensor (GET)
exports.getAllSensorsData = async (req, res) => {
    const limit = req.query.limit ? parseInt(req.query.limit) : 100;
    try {
        const [rows] = await db.query(`SELECT * FROM sensors ORDER BY timestamp DESC LIMIT ?`, [limit]);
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
        rows.forEach(r => {
            result[`sensor${r.sensor_id}`] = r;
        });
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Mengambil histori data untuk satu sensor tertentu (GET)
exports.getSensorData = async (req, res) => {
    const { id } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit) : 100;
    try {
        const [rows] = await db.query(`SELECT * FROM sensors WHERE sensor_id = ? ORDER BY timestamp DESC LIMIT ?`, [id, limit]);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Menghapus data histori satu sensor (DELETE)
exports.clearSensorData = async (req, res) => {
    const { id } = req.params;
    try {
        await db.query(`DELETE FROM sensors WHERE sensor_id = ?`, [id]);
        res.json({ success: true, message: `Data sensor ${id} telah dikosongkan.` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
