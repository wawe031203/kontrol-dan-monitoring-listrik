const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({host:'127.0.0.1', user:'root', database:'monitoring_listrik'});
  
  console.log("=== Sensor Data Summary ===");
  const [summary] = await connection.query('SELECT sensor_id, AVG(power) as avg_power, MIN(power) as min_power, MAX(power) as max_power, COUNT(*) as count FROM sensor_data GROUP BY sensor_id');
  console.log(summary);
  
  console.log("\n=== Latest 5 Readings per Sensor ===");
  for (let i = 1; i <= 3; i++) {
    const [latest] = await connection.query('SELECT sensor_id, timestamp, power FROM sensor_data WHERE sensor_id = ? ORDER BY timestamp DESC LIMIT 5', [i]);
    console.log(latest);
  }
  
  connection.end();
}

run().catch(console.error);
