const HEARTBEAT_TIMEOUT_MS = 15000;

let latestHeartbeat = null;

exports.receiveHeartbeat = (req, res) => {
    const { wifiConnected, ip, rssi, uptime } = req.body;

    if (
        wifiConnected !== true ||
        typeof ip !== 'string' ||
        !Number.isFinite(rssi) ||
        !Number.isFinite(uptime)
    ) {
        return res.status(400).json({ error: 'Data heartbeat ESP32 tidak valid.' });
    }

    latestHeartbeat = {
        wifiConnected,
        ip,
        rssi,
        uptime,
        receivedAt: Date.now()
    };

    res.json({ success: true });
};

exports.getStatus = (req, res) => {
    const ageMs = latestHeartbeat ? Date.now() - latestHeartbeat.receivedAt : null;
    const online = ageMs !== null && ageMs <= HEARTBEAT_TIMEOUT_MS;

    res.json({
        online,
        wifiConnected: online && latestHeartbeat.wifiConnected,
        ip: online ? latestHeartbeat.ip : null,
        rssi: online ? latestHeartbeat.rssi : null,
        uptime: online ? latestHeartbeat.uptime : null,
        lastSeen: latestHeartbeat ? new Date(latestHeartbeat.receivedAt).toISOString() : null,
        ageSeconds: ageMs === null ? null : Math.floor(ageMs / 1000)
    });
};
