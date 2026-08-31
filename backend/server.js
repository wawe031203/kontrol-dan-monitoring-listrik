require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const apiRoutes = require('./routes/api');
const db = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static frontend files (opsional, jika Anda ingin menyatukan frontend di folder backend/public)
// app.use(express.static(path.join(__dirname, 'public')));

// Gunakan routes API
app.use('/api', apiRoutes);

// Fallback untuk route yang tidak ditemukan
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

// Menjalankan server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`=========================================`);
    console.log(`🚀 PSTI Backend Server berjalan di port ${PORT}`);
    console.log(`=========================================`);
    
    // Mulai Pengecekan Jadwal Otomatis setiap 60 detik
    setInterval(async () => {
        try {
            const now = new Date();
            const currentTime = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
            
            const [schedules] = await db.query('SELECT * FROM schedules');
            for (let s of schedules) {
                // Potong detik jika formatnya HH:MM:SS
                const onTime = s.on_time ? s.on_time.substring(0, 5) : null;
                const offTime = s.off_time ? s.off_time.substring(0, 5) : null;
                
                if (onTime === currentTime) {
                    await db.query('UPDATE relays SET status = 1 WHERE relay_id = ?', [s.relay_id]);
                } else if (offTime === currentTime) {
                    await db.query('UPDATE relays SET status = 0 WHERE relay_id = ?', [s.relay_id]);
                }
            }
        } catch (err) {
            console.error("Error Checking Schedules:", err.message);
        }
    }, 60000);
});
