const db = require('../config/database');

exports.getSchedules = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT * FROM schedules ORDER BY created_at ASC`);
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.addSchedule = async (req, res) => {
    const { relay_id, on_time, off_time } = req.body;
    try {
        const [result] = await db.query(`INSERT INTO schedules (relay_id, on_time, off_time) VALUES (?, ?, ?)`, [relay_id, on_time, off_time]);
        res.json({ success: true, id: result.insertId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteSchedule = async (req, res) => {
    const { id } = req.params;
    try {
        await db.query(`DELETE FROM schedules WHERE id = ?`, [id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
