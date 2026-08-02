const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');

// Controllers
const relayController = require('../controllers/relayController');
const sensorController = require('../controllers/sensorController');

// Middleware Auth
const authenticate = require('../middlewares/auth');

// --- ENDPOINT AUTHENTICATION ---
router.post('/auth/login', (req, res) => {
    const { username, password } = req.body;
    
    if (username === 'admin' && password === 'admin') {
        const token = jwt.sign({ username: 'admin', level: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' });
        res.json({ success: true, token, user: { username: 'admin', level: 'admin' } });
    } else {
        res.status(401).json({ error: 'Username atau password salah.' });
    }
});

// --- ENDPOINT RELAY ---
router.get('/relays', relayController.getAllRelays);
router.put('/relays/:id', authenticate, relayController.updateRelay);

// --- ENDPOINT SENSORS ---
router.post('/sensors', sensorController.saveSensorData);
router.get('/sensors/latest', authenticate, sensorController.getLatestSensorsData);
router.get('/sensors', authenticate, sensorController.getAllSensorsData);
router.get('/sensors/:id', authenticate, sensorController.getSensorData);
router.delete('/sensors/:id', authenticate, sensorController.clearSensorData);

// --- ENDPOINT SETTINGS (Tariff, dll) ---
const db = require('../config/database');
const scheduleController = require('../controllers/scheduleController');

// --- ENDPOINT SCHEDULES ---
router.get('/schedules', authenticate, scheduleController.getSchedules);
router.post('/schedules', authenticate, scheduleController.addSchedule);
router.delete('/schedules/:id', authenticate, scheduleController.deleteSchedule);

// --- ENDPOINT DEVICE CONFIG ---
router.get('/device/config', authenticate, async (req, res) => {
    try {
        const [rows] = await db.query(`SELECT setting_value FROM settings WHERE setting_key = 'pushIntervalMs'`);
        res.json({ pushIntervalMs: rows.length > 0 ? rows[0].setting_value : 5000 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.put('/device/config', authenticate, async (req, res) => {
    const { pushIntervalMs } = req.body;
    try {
        await db.query(`INSERT INTO settings (setting_key, setting_value) VALUES ('pushIntervalMs', ?) ON DUPLICATE KEY UPDATE setting_value = ?`, 
            [pushIntervalMs, pushIntervalMs]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/settings/:key', authenticate, async (req, res) => {
    const { key } = req.params;
    try {
        const [rows] = await db.query(`SELECT setting_value FROM settings WHERE setting_key = ?`, [key]);
        if (rows.length > 0) {
            res.json({ value: rows[0].setting_value });
        } else {
            res.json({ value: null });
        }
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.put('/settings/:key', authenticate, async (req, res) => {
    const { key } = req.params;
    const { value } = req.body;
    try {
        // Syntax ON DUPLICATE KEY UPDATE untuk MySQL (menggantikan ON CONFLICT SQLite)
        await db.query(
            `INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?`, 
            [key, value, value]
        );
        res.json({ success: true, message: "Setting diperbarui" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
