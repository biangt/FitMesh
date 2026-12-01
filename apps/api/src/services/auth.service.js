// Capa "service": acá viven las REGLAS de negocio.
// No sabe nada de HTTP (req/res) ni de SQL: usa el model para los datos.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const usuarios = require('../models/usuarios.model');
const agrupaciones = require('../models/agrupaciones.model');
const { normalizarCodigo } = require('../utils/codigos');
const crypto = require('crypto');
const httpError = require('../utils/httpError');
const { errorDePassword } = require('../utils/password');
const reset = require('../models/reset.model');
const notificar = require('./notificaciones.service');

// El superadmin no se registra solo: se crea con el seed.
const ROLES_REGISTRABLES = ['entrenador', 'atleta'];

function registrar({ nombre, email, password, confirmarPassword, rol, codigoDueno }) {
  nombre = (nombre || '').trim();
  email = (email || '').trim().toLowerCase();

  if (!nombre || !email || !password || !rol) {
    throw httpError(400, 'Faltan datos: nombre, email, password y rol son obligatorios');
  }
  if (!email.includes('@')) {
    throw httpError(400, 'El email no es válido');
  }
  const errorPassword = errorDePassword(password);
  if (errorPassword) throw httpError(400, errorPassword);
  if (password !== confirmarPassword) throw httpError(400, 'Las contraseñas no coinciden');
  if (!ROLES_REGISTRABLES.includes(rol)) {
    throw httpError(400, 'El rol debe ser "entrenador" o "atleta"');
  }
  if (usuarios.buscarPorEmail(email)) {
    throw httpError(409, 'Ya existe un usuario con ese email');
  }

  // Nunca se guarda la contraseña: solo su "hash", que no se puede revertir.
  const passwordHash = bcrypt.hashSync(password, 10);

  // Profesor que llega con código de dueño: el superadmin creó su agrupación y le dio el código.
  // Tiene que coincidir el código Y el email con el que el superadmin dio de alta la agrupación.
  if (codigoDueno) {
    if (rol !== 'entrenador') {
      throw httpError(400, 'El código de dueño solo sirve para registrarse como profesor');
    }
    const agrupacion = agrupaciones.buscarPorCodigoDueno(normalizarCodigo(codigoDueno));
    // Mismo mensaje si el código no existe o el email no coincide: no damos pistas.
    if (!agrupacion || agrupacion.dueno_email !== email) {
      throw httpError(400, 'El código de dueño no es válido para este email');
    }
    const dueno = usuarios.crearComoDueno({ nombre, email, passwordHash, agrupacionId: agrupacion.id });
    if (!dueno) throw httpError(409, 'Ese código de dueño ya fue utilizado');
    notificar.cuentaCreada(dueno, { agrupacionNombre: agrupacion.nombre });
    return dueno;
  }

  // Registro común: el usuario se crea SIN agrupación. Pedir ingreso es un paso aparte.
  const nuevo = usuarios.crear({ nombre, email, passwordHash, rol });
  notificar.cuentaCreada(nuevo);
  return nuevo;
}

function login({ email, password }) {
  email = (email || '').trim().toLowerCase();
  const usuario = usuarios.buscarPorEmail(email);

  // Mismo mensaje si falla el email o la contraseña: no le damos pistas a un atacante.
  if (!usuario || !bcrypt.compareSync(password || '', usuario.password_hash)) {
    throw httpError(401, 'Email o contraseña incorrectos');
  }
  if (usuario.activo === 0) {
    throw httpError(403, 'Tu cuenta está desactivada');
  }

  const perfil = usuarios.buscarPorId(usuario.id);
  const membresia = perfil.membresia;
  const activa = membresia && membresia.estado === 'activa';

  // El token es como una "pulsera" de un recital: prueba quién sos sin volver a pedir la contraseña.
  // Solo lleva agrupación si la membresía ya fue aprobada.
  const token = jwt.sign(
    {
      id: usuario.id,
      rol: usuario.rol,
      agrupacionId: activa ? membresia.agrupacionId : null,
      esDueno: activa ? membresia.esDueno : false,
    },
    jwtSecret,
    { expiresIn: jwtExpiresIn }
  );

  // El front usa perfil.membresia para decidir a qué pantalla mandarte
  // (por ejemplo, "solicitud pendiente").
  return { token, usuario: perfil };
}

// --- Recuperar contraseña -------------------------------------------------------------------
const hashDeToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

// Siempre responde igual, exista o no el email: así nadie puede averiguar qué emails tienen cuenta.
function pedirRecuperacion({ email }) {
  email = (email || '').trim().toLowerCase();
  if (!email.includes('@')) throw httpError(400, 'Ingresá un email válido');
  const usuario = usuarios.buscarPorEmail(email);
  if (!usuario || usuario.activo === 0) return;
  if (reset.pidioHace(usuario.id, 60)) return; // un pedido por minuto como máximo
  const token = crypto.randomBytes(32).toString('hex');
  reset.crear(usuario.id, hashDeToken(token));
  notificar.recuperarContrasena(usuario, token);
}

function restablecer({ token, password, confirmarPassword }) {
  const errorPassword = errorDePassword(password);
  if (errorPassword) throw httpError(400, errorPassword);
  if (password !== confirmarPassword) throw httpError(400, 'Las contraseñas no coinciden');
  const pedido = token ? reset.buscarVigente(hashDeToken(token)) : null;
  if (!pedido) throw httpError(400, 'El link no es válido o ya venció. Pedí uno nuevo.');
  if (!reset.usar(pedido.id, pedido.usuario_id, bcrypt.hashSync(password, 10))) {
    throw httpError(400, 'El link no es válido o ya venció. Pedí uno nuevo.');
  }
  notificar.contrasenaCambiada(usuarios.buscarPorId(pedido.usuario_id));
}

module.exports = { registrar, login, pedirRecuperacion, restablecer };
