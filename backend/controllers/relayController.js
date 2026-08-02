const db = require('../config/database');

// Mengambil status semua relay
exports.getAllRelays = async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT relay_id, status FROM relays`);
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
