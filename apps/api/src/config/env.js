require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-cambiar',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  dbPath: process.env.DB_PATH || './db/fitmesh.sqlite',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
};
