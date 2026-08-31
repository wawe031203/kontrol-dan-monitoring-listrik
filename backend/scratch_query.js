const db = require('./config/database');

async function run() {
    try {
        const start_date = '2026-07-01';
        const end_date = '2026-07-24';

        // Query 1: Count of records for all sensors between these dates
        const [rows] = await db.query(
            "SELECT COUNT(*) as total FROM sensors WHERE DATE(timestamp) BETWEEN ? AND ?",
            [start_date, end_date]
        );
        console.log(`\n================ QUERY ANALYSIS ================`);
        console.log(`Mencari data dari tanggal: ${start_date} s.d. ${end_date}`);
        console.log(`Total data terfilter di MySQL: ${rows[0].total} baris`);

        // Query 2: Min and Max timestamps in this filtered range
        const [minMax] = await db.query(
            "SELECT MIN(timestamp) as min_ts, MAX(timestamp) as max_ts FROM sensors WHERE DATE(timestamp) BETWEEN ? AND ?",
            [start_date, end_date]
        );
        console.log(`Tanggal Paling Lama di Hasil Filter: ${minMax[0].min_ts}`);
        console.log(`Tanggal Terbaru di Hasil Filter   : ${minMax[0].max_ts}`);

        // Query 3: Count per sensor in this filtered range
        const [sensorCounts] = await db.query(
            "SELECT sensor_id, COUNT(*) as count FROM sensors WHERE DATE(timestamp) BETWEEN ? AND ? GROUP BY sensor_id",
            [start_date, end_date]
        );
        console.log('\nJumlah data per Sensor pada filter ini:');
        sensorCounts.forEach(s => {
            console.log(` - Sensor 0${s.sensor_id}: ${s.count} baris`);
        });
        console.log('================================================\n');

    } catch (err) {
        console.error('Error running query check:', err.message);
    } finally {
        process.exit();
    }
}

run();
