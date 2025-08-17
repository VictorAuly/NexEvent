const jwt = require('jsonwebtoken');
const { auth } = require('./AuthMiddleware');
const JWTSecret = process.env.JWT_SECRET || 'secret123';

function setUser(req, res, next) {
    const token = req.cookies.token;
    if (token) {
        try {
            const decoded = jwt.verify(token, JWTSecret);
            res.locals.user = decoded; // agora disponível no EJS
        } catch (err) {
            res.locals.user = null;
        }
    } else {
        res.locals.user = null;
    }
    next();
}

module.exports = { auth, setUser };
