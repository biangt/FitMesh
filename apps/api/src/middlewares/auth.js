/** @fileoverview Middleware de autenticación con JWT. */

const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');

/**
 * Verifica el token JWT y deja el usuario en req.user ({ id, rol, agrupacionId })
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {void} Responde 401 si el token falta, es inválido o venció.
 */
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
