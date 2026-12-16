/**
 * @fileoverview Capa "service": arma y envía los mails con la identidad visual de FitMesh.
 * Modo 'consola' (por defecto): no envía nada, solo guarda el mail en el registro. Modo 'smtp': envía con nodemailer.
 * Modo 'brevo': envía por HTTPS (puerto 443) con la API de Brevo; sirve en Render gratis, que bloquea el SMTP.
 * Un mail que falla NUNCA debe romper la acción principal (aprobar una solicitud, activar un plan...).
 */

const env = require('../config/env');
const mails = require('../models/mails.model');

/** Escapa caracteres de HTML para que un texto no pueda inyectar etiquetas. */
const esc = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * Arma el cuerpo HTML del mail.
 * @param {{titulo: string, parrafos?: string[], boton?: {texto: string, url: string}}} contenido
 * @returns {string}
 */
function armarHtml({ titulo, parrafos = [], boton }) {
  const cuerpo = parrafos.map((p) => `<p style="margin:0 0 14px;line-height:1.5">${esc(p)}</p>`).join('');
  const btn = boton
    ? `<p style="margin:22px 0 0"><a href="${esc(boton.url)}" style="background:#F1642E;color:#fff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:bold;display:inline-block">${esc(boton.texto)}</a></p>`
    : '';
  return `<!doctype html><html><body style="margin:0;background:#FDF8E2;font-family:Arial,Helvetica,sans-serif;color:#2b2a3a">
<div style="max-width:520px;margin:0 auto;padding:24px 16px">
<div style="background:#504E76;color:#fff;padding:16px 22px;border-radius:14px 14px 0 0;font-size:20px;font-weight:bold">FitMesh</div>
<div style="background:#fff;padding:24px 22px;border-radius:0 0 14px 14px">
<h1 style="font-size:20px;margin:0 0 16px;color:#504E76">${esc(titulo)}</h1>${cuerpo}${btn}</div>
<p style="font-size:12px;color:#777;text-align:center;margin-top:14px">Mail automático de FitMesh. Por favor no respondas a este mensaje.</p>
</div></body></html>`;
}

/**
 * Versión en texto plano del mismo mail.
 * @param {{titulo: string, parrafos?: string[], boton?: {texto: string, url: string}}} contenido
 * @returns {string}
 */
function armarTexto({ titulo, parrafos = [], boton }) {
  return [titulo, '', ...parrafos, ...(boton ? ['', `${boton.texto}: ${boton.url}`] : [])].join('\n');
}

/** Transporte SMTP ya creado (se reutiliza). */
let transporte;
/**
 * Crea una sola vez el transporte SMTP.
 * @returns {object} Transporte de nodemailer.
 */
function obtenerTransporte() {
  if (!transporte) {
    // nodemailer solo se carga si se usa el modo smtp (así el resto funciona sin instalarlo)
    const nodemailer = require('nodemailer');
    transporte = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
    });
  }
  return transporte;
}

/**
 * "FitMesh <correo@dominio.com>" → { name, email }
 * @param {string} texto
 * @returns {{name?: string, email: string}}
 */
function separarRemitente(texto) {
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(texto || '');
  return m ? { name: m[1] || undefined, email: m[2] } : { email: String(texto || '').trim() };
}

/**
 * Envío por la API de Brevo. Devuelve una promesa que falla con un mensaje claro (sin mostrar la clave).
 * @param {{para: string, asunto: string, texto: string, html: string}} mail
 * @returns {Promise<void>}
 */
async function enviarPorBrevo({ para, asunto, texto, html }) {
  const res = await fetch(env.brevoApiUrl, {
    method: 'POST',
    headers: { 'api-key': env.brevoApiKey || '', 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender: separarRemitente(env.mailFrom), to: [{ email: para }], subject: asunto, htmlContent: html, textContent: texto }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const cuerpo = await res.json().catch(() => ({}));
    throw new Error(`Brevo respondió ${res.status}: ${cuerpo.message || 'sin detalle'}`);
  }
}

/**
 * Registra el mail y lo envía sin esperar. No lanza errores hacia afuera.
 * @param {object} mail - para, asunto, tipo, titulo, parrafos, boton y privado.
 * @returns {Promise<void>}
 */
async function enviar({ para, asunto, tipo, titulo, parrafos, boton, privado = false }) {
  try {
    if (!para || !String(para).includes('@')) return;
    const contenido = { titulo: titulo || asunto, parrafos, boton };
    const texto = armarTexto(contenido);
    const modoSmtp = env.mailMode === 'smtp';
    const modoBrevo = env.mailMode === 'brevo';
    const envioReal = modoSmtp || modoBrevo;
    // Si el mail lleva un link secreto, el registro del superadmin no guarda el contenido
    const id = await mails.registrar({ para, asunto, tipo, texto: privado ? '(Contenido oculto por seguridad: lleva un link personal)' : texto, estado: envioReal ? 'enviado' : 'simulado' });
    if (!envioReal) {
      console.log(`[mail simulado] ${tipo} → ${para}: ${asunto}`);
      return;
    }
    const html = armarHtml(contenido);
    const envio = modoBrevo
      ? enviarPorBrevo({ para, asunto, texto, html })
      : obtenerTransporte().sendMail({ from: env.mailFrom, to: para, subject: asunto, text: texto, html });
    envio.catch(async (e) => {
        console.error('[mail error]', e.message);
        try { await mails.marcar(id, 'error', String(e.message).slice(0, 300)); } catch (_) { /* nada más que hacer */ }
      });
  } catch (e) {
    console.error('[mail error]', e.message);
    try { await mails.registrar({ para: para || '?', asunto: asunto || '?', tipo: tipo || '?', texto: '', estado: 'error', error: String(e.message).slice(0, 300) }); } catch (_) { /* nada más que hacer */ }
  }
}

module.exports = { enviar, armarHtml, separarRemitente };
