const { GoogleGenerativeAI } = require("@google/generative-ai");
const db = require('../config/database');

exports.handleChat = async (req, res) => {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === "paste_kunci_anda_disini") {
            return res.status(500).json({ reply: "API Key Gemini belum diatur di file .env backend." });
        }

        const { message } = req.body;
        if (!message) return res.status(400).json({ reply: "Pesan tidak boleh kosong." });

        const genAI = new GoogleGenerativeAI(apiKey);
        
        // Konfigurasi Model dengan Tool queryDatabase untuk akses histori
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.5-flash",
            tools: [
                {
                    functionDeclarations: [
                        {
                            name: "queryDatabase",
                            description: "Mencari dan membaca data historis kelistrikan dari tabel 'sensors' (sensor_id, voltage, current, power, energy, timestamp). Hanya query SELECT yang diperbolehkan. Batasi baris hasil (LIMIT) maksimal 100 baris agar tidak membebani konteks.",
                            parameters: {
                                type: "OBJECT",
                                properties: {
                                    sqlQuery: {
                                        type: "STRING",
                                        description: "Query SQL lengkap (SELECT...). Contoh: 'SELECT * FROM sensors WHERE sensor_id = 1 ORDER BY timestamp DESC LIMIT 5'"
                                    }
                                },
                                required: ["sqlQuery"]
                            }
                        }
                    ]
                }
            ]
        });

        // Ambil data sensor terkini
        const [sensorRows] = await db.query(`
            SELECT s1.* 
            FROM sensors s1
            INNER JOIN (SELECT sensor_id, MAX(id) as max_id FROM sensors GROUP BY sensor_id) s2 
            ON s1.id = s2.max_id
        `);
        
        // Ambil status relay terkini
        const [relayRows] = await db.query(`SELECT relay_id, status FROM relays`);

        // Ambil daftar jadwal terkini
        const [scheduleRows] = await db.query(`SELECT id, relay_id, on_time, off_time FROM schedules`);

        // Ambil Tarif Listrik
        const [tariffRows] = await db.query(`SELECT setting_value FROM settings WHERE setting_key = 'electricity_tariff'`);
        const tariff = tariffRows.length > 0 ? parseFloat(tariffRows[0].setting_value) : 1444.70;

        const currentDateStr = new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Jakarta' });
        const currentTimeStr = new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta' });

        let systemContext = `Kamu adalah AI Asisten Pintar untuk sistem pemantauan listrik bernama PSTI Monitoring.
Gunakan bahasa Indonesia yang ramah, profesional, dan ringkas. Jangan membuat teks terlalu panjang.

INFORMASI WAKTU SEKARANG:
- Hari/Tanggal sekarang: ${currentDateStr}
- Jam sekarang: ${currentTimeStr}
- PENTING: Data histori pengukuran listrik di database tersimpan pada rentang tanggal 10 Juni 2026 sampai 10 Juli 2026. Jika pengguna bertanya tentang 'kemarin', 'hari ini', atau waktu relatif terhadap hari ini, ingatlah tanggal hari ini adalah ${currentDateStr}, namun data riwayat berada di rentang 10 Juni 2026 - 10 Juli 2026. Sesuaikan query SQL Anda dengan tanggal yang ada di database (Jangan mencari data di luar rentang tanggal tersebut kecuali pengguna memintanya secara spesifik).

INFORMASI STRUKTUR DATABASE HISTORI SENSOR:
- Nama tabel histori: 'sensors'
- Kolom:
  * 'sensor_id' (INT): ID Sensor (1 = Kulkas, 2 = Kipas Angin, 3 = Rice Cooker)
  * 'voltage' (FLOAT): Tegangan dalam Volt
  * 'current' (FLOAT): Arus dalam Ampere
  * 'power' (FLOAT): Daya aktif dalam Watt
  * 'energy' (FLOAT): Total akumulasi energi dalam kWh (nilai bertambah terus secara kumulatif)
  * 'timestamp' (TIMESTAMP): Waktu perekaman (Format: YYYY-MM-DD HH:MM:SS)

TIPS SQL UNTUK KOTAK HISTORI:
- Untuk mencari pemakaian energi harian, hitung selisih: MAX(energy) - MIN(energy).
- Gunakan filter 'DATE(timestamp)' untuk memfilter berdasarkan hari tertentu.
- Ingat untuk selalu menyertakan LIMIT maksimal 100 pada setiap query.

Berikut adalah data sistem listrik saat ini:
`;
        sensorRows.forEach(r => {
            systemContext += `- Sensor ${r.sensor_id}: Tegangan ${r.voltage}V, Arus ${r.current}A, Daya Aktif ${r.power}W, Total Listrik ${r.energy}kWh.\n`;
        });
        
        systemContext += `\nStatus saklar (relay) saat ini:\n`;
        relayRows.forEach(r => {
            systemContext += `- Relay ${r.relay_id}: ${r.status === 1 ? 'MENYALA (ON)' : 'MATI (OFF)'}\n`;
        });

        systemContext += `\nDaftar jadwal saklar otomatis saat ini:\n`;
        scheduleRows.forEach(s => {
            systemContext += `- Jadwal ID ${s.id}: Relay ${s.relay_id} (Nyala: ${s.on_time || '-'}, Mati: ${s.off_time || '-'})\n`;
        });

        systemContext += `\nINFORMASI BIAYA LISTRIK:
Tarif dasar listrik yang digunakan sistem saat ini adalah Rp ${tariff} per kWh.
Jika pengguna menanyakan 'total harga', 'akumulasi harga', 'biaya listrik', atau semacamnya, kamu BISA dan HARUS menghitungnya.
Cara hitung: Kalikan angka "Total Listrik (kWh)" dari sensor yang diminta dengan tarif Rp ${tariff}.
Contoh jika Total Listrik 0.30 kWh: 0.30 x ${tariff} = Rp ${0.30 * tariff}. Berikan estimasi harga dalam format Rupiah.

\nINSTRUKSI PENTING KONTROL RELAY & PENJADWALAN:
Jika pengguna menyuruh mematikan atau menyalakan relay/saklar secara langsung (misal "matikan relay 2" atau "nyalakan saklar lampu"), kamu HARUS menjawab dengan format JSON persis seperti di bawah ini, TANPA TEKS LAIN SAMA SEKALI:
{"action": "turn_on", "relay_id": 1}
atau
{"action": "turn_off", "relay_id": 2}

Jika pengguna meminta membuat jadwal otomatis baru (misal "jadwalkan relay 1 nyala jam 08:00 dan mati jam 17:00"), kamu HARUS menjawab dengan format JSON ini, TANPA TEKS LAIN SAMA SEKALI:
{"action": "add_schedule", "relay_id": 1, "on_time": "08:00", "off_time": "17:00"}
(Catatan: Jika hanya minta nyala saja, berikan "off_time": null. Jika hanya minta mati saja, berikan "on_time": null. Format waktu harus HH:MM atau HH:MM:SS).

Jika pengguna meminta menghapus/membatalkan jadwal tertentu (misal "hapus jadwal nomor 3" atau "batalkan jadwal relay 1 yang jam 08:00"), kamu HARUS menjawab dengan format JSON ini, TANPA TEKS LAIN SAMA SEKALI:
{"action": "delete_schedule", "schedule_id": 3}

Jika pengguna meminta menghapus atau mereset data histori sensor (misal "hapus data sensor 2" atau "reset semua data sensor"), kamu HARUS menjawab dengan format JSON ini, TANPA TEKS LAIN SAMA SEKALI:
{"action": "clear_sensor_data", "sensor_id": 2}
(Catatan: Gunakan angka sensor_id. Jika pengguna meminta untuk "semua" sensor, gunakan "sensor_id": "all").

Jika pengguna BUKAN meminta mematikan/menyalakan relay atau mengatur jadwal, jawablah dengan teks biasa layaknya asisten. Gunakan alat 'queryDatabase' jika membutuhkan data histori masa lalu.`;

        // Memulai sesi Chat agar bisa berinteraksi bolak-balik dengan fungsi Tool Call
        const chat = model.startChat({
            history: [
                {
                    role: "user",
                    parts: [{ text: systemContext }]
                }
            ]
        });

        // Kirim pesan pengguna ke model
        let response = await chat.sendMessage(message);
        let responseText = "";

        // Dapatkan panggilan fungsi jika ada
        const functionCalls = response.response.functionCalls ? response.response.functionCalls() : null;
        
        if (functionCalls && functionCalls.length > 0) {
            const call = functionCalls[0];
            
            if (call.name === "queryDatabase") {
                const sqlQuery = call.args.sqlQuery;
                
                // --- Validasi Keamanan SQL (Hanya Read-only SELECT) ---
                const cleanQuery = sqlQuery.trim().replace(/\s+/g, ' ');
                const upperQuery = cleanQuery.toUpperCase();
                
                const isSafe = upperQuery.startsWith("SELECT") && 
                              !upperQuery.includes("DELETE") && 
                              !upperQuery.includes("DROP") && 
                              !upperQuery.includes("UPDATE") && 
                              !upperQuery.includes("INSERT") && 
                              !upperQuery.includes("ALTER") && 
                              !upperQuery.includes("TRUNCATE") && 
                              !upperQuery.includes("CREATE TABLE") && 
                              !upperQuery.includes("REPLACE INTO");

                if (!isSafe) {
                    // Berikan respon error jika query dinilai membahayakan database
                    const errResponse = await chat.sendMessage([
                        {
                            functionResponse: {
                                name: "queryDatabase",
                                response: { content: { error: "Keamanan: Hanya query SELECT pembacaan saja yang diperbolehkan." } }
                            }
                        }
                    ]);
                    responseText = errResponse.response.text();
                } else {
                    try {
                        // Eksekusi query ke database MySQL
                        console.log(`[AI SQL EXECUTE] ${cleanQuery}`);
                        const [rows] = await db.query(cleanQuery);
                        
                        // Kirimkan hasil query kembali ke model agar diformat menjadi jawaban manusia
                        const dbResponse = await chat.sendMessage([
                            {
                                functionResponse: {
                                    name: "queryDatabase",
                                    response: { content: { result: rows } }
                                }
                            }
                        ]);
                        responseText = dbResponse.response.text();
                    } catch (dbErr) {
                        console.error(`[AI SQL ERROR] ${dbErr.message}`);
                        const errResponse = await chat.sendMessage([
                            {
                                functionResponse: {
                                    name: "queryDatabase",
                                    response: { content: { error: dbErr.message } }
                                }
                            }
                        ]);
                        responseText = errResponse.response.text();
                    }
                }
            }
        } else {
            responseText = response.response.text();
        }

        let responseTextTrimmed = responseText.trim();

        // Cari semua pola {...} di dalam teks hasil akhir (untuk menangkap markdown dan multi-action)
        const jsonMatches = responseTextTrimmed.match(/\{[^{}]+\}/g);
        let actionsExecuted = [];

        if (jsonMatches) {
            for (let match of jsonMatches) {
                try {
                    const actionData = JSON.parse(match);
                    if (actionData.action === "turn_on" || actionData.action === "turn_off") {
                        const status = actionData.action === "turn_on" ? 1 : 0;
                        const r_id = parseInt(actionData.relay_id);
                        
                        if (!isNaN(r_id)) {
                            await db.query(`UPDATE relays SET status = ? WHERE relay_id = ?`, [status, r_id]);
                            actionsExecuted.push(`Relay ${r_id} menjadi ${status === 1 ? 'NYALA' : 'MATI'}`);
                        }
                    } else if (actionData.action === "add_schedule") {
                        const r_id = parseInt(actionData.relay_id);
                        const on_time = actionData.on_time || null;
                        const off_time = actionData.off_time || null;
                        
                        if (!isNaN(r_id)) {
                            await db.query(`INSERT INTO schedules (relay_id, on_time, off_time) VALUES (?, ?, ?)`, [r_id, on_time, off_time]);
                            actionsExecuted.push(`Jadwal Relay ${r_id} dibuat (Nyala: ${on_time || '-'}, Mati: ${off_time || '-'})`);
                        }
                    } else if (actionData.action === "delete_schedule") {
                        const s_id = parseInt(actionData.schedule_id);
                        if (!isNaN(s_id)) {
                            await db.query(`DELETE FROM schedules WHERE id = ?`, [s_id]);
                            actionsExecuted.push(`Jadwal ID ${s_id} dihapus`);
                        }
                    } else if (actionData.action === "clear_sensor_data") {
                        if (actionData.sensor_id === "all") {
                            await db.query(`DELETE FROM sensors`);
                            actionsExecuted.push(`Seluruh data histori semua sensor dihapus`);
                        } else {
                            const s_id = parseInt(actionData.sensor_id);
                            if (!isNaN(s_id)) {
                                await db.query(`DELETE FROM sensors WHERE sensor_id = ?`, [s_id]);
                                actionsExecuted.push(`Data histori Sensor ${s_id} dihapus bersih`);
                            }
                        }
                    }
                } catch (e) {
                    // Abaikan jika bukan JSON relay
                }
            }
        }

        if (actionsExecuted.length > 0) {
            return res.json({ 
                reply: `Siap! Saya telah mengeksekusi perintah: ${actionsExecuted.join(', ')}. 🚀`,
                actionExecuted: true
            });
        }

        res.json({ reply: responseTextTrimmed });
    } catch (err) {
        console.error("AI Error:", err.message);
        
        if (err.message.includes("429") || err.message.includes("Quota exceeded")) {
            return res.status(500).json({ 
                reply: "Maaf, limit harian penggunaan AI gratis sudah habis. Silakan coba lagi besok atau gunakan API Key yang baru." 
            });
        }
        
        res.status(500).json({ reply: `Maaf, terjadi masalah teknis pada AI: ${err.message}` });
    }
};
