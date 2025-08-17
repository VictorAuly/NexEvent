const jwt = require('jsonwebtoken');
const JWTSecret = process.env.JWT_SECRET || 'secret123';

function auth(req, res, next) {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({ message: "Token não fornecido" });
    }

    try {
        const decoded = jwt.verify(token, JWTSecret);
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ message: "Token inválido ou expirado" });
    }
}

module.exports = auth;

