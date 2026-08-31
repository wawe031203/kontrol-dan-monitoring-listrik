const db = require('./config/database');

async function check() {
    try {
        const [countRows] = await db.query('SELECT COUNT(*) as total FROM sensors');
        const [minMaxRows] = await db.query('SELECT MIN(timestamp) as min_ts, MAX(timestamp) as max_ts FROM sensors');
        const [sensorCounts] = await db.query('SELECT sensor_id, COUNT(*) as count FROM sensors GROUP BY sensor_id');

        console.log('\n================ DATABASE DIAGNOSTIC ================');
        console.log(`Total data di tabel 'sensors': ${countRows[0].total} baris`);
        console.log(`Tanggal Paling Lama (MIN): ${minMaxRows[0].min_ts}`);
        console.log(`Tanggal Terbaru (MAX)   : ${minMaxRows[0].max_ts}`);
        console.log('\nJumlah data per Sensor:');
        sensorCounts.forEach(s => {
            console.log(` - Sensor 0${s.sensor_id}: ${s.count} baris`);
        });
        console.log('=====================================================\n');
    } catch (err) {
        console.error('Error running check:', err.message);
    } finally {
        process.exit();
    }
}

check();
