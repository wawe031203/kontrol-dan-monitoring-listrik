require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const apiRoutes = require('./routes/api');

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
});
