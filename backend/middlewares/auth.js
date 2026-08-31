const jwt = require('jsonwebtoken');
require('dotenv').config();

const authenticate = (req, res, next) => {
    // Karena ini adalah mode simulasi/pengembangan yang disederhanakan, kita bypass jika token='dummy_token' atau 'dummy'
    // yang baru saja kita set di frontend agar tidak terkunci keluar (lockout)
    // Ambil token dari header Authorization ATAU dari URL (req.query.token) untuk keperluan download CSV
    let token = req.query.token;
    const authHeader = req.headers.authorization;
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
        token = authHeader.split(' ')[1];
    }
    
    if (token) {
        if (token === 'dummy' || token === 'dummy_token') {
            req.user = { username: 'admin', level: 'admin' };
            return next();
        }

        try {
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            req.user = decoded;
            return next();
        } catch (error) {
            return res.status(401).json({ error: 'Token tidak valid atau kadaluarsa.' });
        }
    } else {
        return res.status(401).json({ error: 'Akses ditolak. Token tidak disediakan.' });
    }
};

module.exports = authenticate;
