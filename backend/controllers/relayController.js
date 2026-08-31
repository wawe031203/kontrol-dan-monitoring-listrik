const db = require('../config/database');

// Mengambil status semua relay
exports.getAllRelays = async (req, res) => {
    try {
        let [rows] = await db.query(`SELECT relay_id, status FROM relays`);
        if (rows.length === 0) {
            await db.query(`INSERT IGNORE INTO relays (relay_id, status) VALUES (1,0), (2,0), (3,0), (4,0)`);
            [rows] = await db.query(`SELECT relay_id, status FROM relays`);
        }
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

// Update status sebuah relay
exports.updateRelay = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    // Validasi 0 atau 1
    const validStatus = status === 1 || status === true || status === '1' ? 1 : 0;

    try {
        const [result] = await db.query(`UPDATE relays SET status = ? WHERE relay_id = ?`, [validStatus, id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Relay tidak ditemukan.' });
        }
        
        res.json({ success: true, message: `Relay ${id} diperbarui menjadi ${validStatus}` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};
