/**
 * @fileoverview Corta con 403 si la agrupación del usuario está suspendida (a mano o por vencimiento + gracia).
 * Lee la membresía de la base en cada pedido (no del token), así una suspensión rige al instante.
 * Va después de requireAuth/requireRole en los routers de profes y alumnos.
 */

const membresias = require('../models/membresias.model');

/**
 * Middleware que deja pasar solo si la agrupación no está suspendida.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next - Pasa el error al errorHandler.
 */
async function requireAgrupacionActiva(req, res, next) {
  try {
    const m = await membresias.buscarVigentePorUsuario(req.user.id);
    if (m && m.estado === 'activa' && m.agrupacionEstado === 'suspendida') {
      return res.status(403).json({
        error: 'Tu agrupación está suspendida. Contactá a quien la administra o a FitMesh.',
        codigo: 'AGRUPACION_SUSPENDIDA',
      });
    }
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { requireAgrupacionActiva };
