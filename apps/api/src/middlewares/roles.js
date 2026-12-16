/**
 * @fileoverview Middleware de autorización por rol.
 * Uso: router.get('/x', requireAuth, requireRole('entrenador', 'superadmin'), handler)
 */

/**
 * Crea un middleware que solo deja pasar a los roles indicados (403 si no).
 * @param {...('superadmin'|'entrenador'|'atleta')} roles - Roles permitidos.
 * @returns {import('express').RequestHandler}
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.rol)) {
      return res.status(403).json({ error: 'No tenés permisos para esta acción' });
    }
    next();
  };
}

module.exports = { requireRole };
