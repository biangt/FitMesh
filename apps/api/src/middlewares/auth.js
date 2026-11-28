const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

// Verifica el token JWT y deja el usuario en req.user ({ id, rol, agrupacionId })
function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token requerido' });

  try {
    req.user = jwt.verify(token, jwtSecret);
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido o vencido' });
  }
}

module.exports = { requireAuth };
