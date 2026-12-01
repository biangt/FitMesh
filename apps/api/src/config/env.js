require('dotenv').config();

module.exports = {
  port: process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-cambiar',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  dbPath: process.env.DB_PATH || './db/fitmesh.sqlite',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  // Mails: 'consola' (por defecto) no envía nada, solo registra; 'smtp' envía de verdad con nodemailer
  mailMode: process.env.MAIL_MODE || 'consola',
  mailFrom: process.env.MAIL_FROM || 'FitMesh <no-responder@fitmesh.test>',
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
};
