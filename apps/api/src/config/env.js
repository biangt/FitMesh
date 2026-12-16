/** @fileoverview Lee las variables de entorno (.env), valida las obligatorias en producción y exporta la configuración. */

require('dotenv').config();

/** @type {boolean} */
const enProduccion = process.env.NODE_ENV === 'production';

// En producción NO se arranca con un secreto de ejemplo: cualquiera podría falsificar sesiones.
if (enProduccion) {
  if (!process.env.DATABASE_URL) {
    console.error('ERROR: en producción falta DATABASE_URL (la dirección de la base PostgreSQL).');
    process.exit(1);
  }
  const secreto = process.env.JWT_SECRET || '';
  if (secreto.length < 32 || /cambiar|dev-secret/i.test(secreto)) {
    console.error('ERROR: en producción JWT_SECRET debe tener al menos 32 caracteres y no ser el de ejemplo.');
    console.error('Generá uno con: node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"');
    process.exit(1);
  }
  if (!process.env.APP_URL || /localhost/.test(process.env.APP_URL)) {
    console.warn('AVISO: APP_URL apunta a localhost; los links de los mails no van a funcionar.');
  }
}

if (process.env.MAIL_MODE === 'brevo' && !process.env.BREVO_API_KEY) {
  console.warn('AVISO: MAIL_MODE=brevo pero falta BREVO_API_KEY; los mails van a fallar.');
}

/** Configuración de toda la API, con valores por defecto para desarrollo. */
module.exports = {
  enProduccion,
  // Carpeta con la web compilada (apps/web/dist). Si existe, la API la sirve (modo "todo junto")
  webDist: process.env.WEB_DIST || '../web/dist',
  // Detrás de un proxy (Render, nginx...) poner TRUST_PROXY=1 para ver la IP real del visitante
  trustProxy: process.env.TRUST_PROXY || false,
  port: process.env.PORT || 3000,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-cambiar',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  // Base de datos PostgreSQL (Neon en producción). Ej: postgres://usuario:clave@host/base?sslmode=require
  databaseUrl: process.env.DATABASE_URL || 'postgres://postgres@localhost:5432/fitmesh',
  // Neon y la mayoría de las bases en la nube exigen conexión cifrada; poné DATABASE_SSL=false para una base local
  databaseSsl: process.env.DATABASE_SSL ? process.env.DATABASE_SSL === 'true' : /sslmode=require/.test(process.env.DATABASE_URL || ''),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  // Mails: 'consola' (por defecto) no envía nada, solo registra; 'smtp' envía con nodemailer (no funciona en Render gratis);
  // 'brevo' envía por HTTPS con la API de Brevo (funciona en cualquier hosting)
  mailMode: process.env.MAIL_MODE || 'consola',
  brevoApiKey: process.env.BREVO_API_KEY,
  brevoApiUrl: process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email',
  mailFrom: process.env.MAIL_FROM || 'FitMesh <no-responder@fitmesh.test>',
  appUrl: process.env.APP_URL || 'http://localhost:5173',
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
};
