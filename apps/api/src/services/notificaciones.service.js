/**
 * @fileoverview Capa "service": TODOS los textos de mails en un solo lugar, una función por caso.
 * Reglas: nunca incluir datos de salud ni contraseñas. Cada función es segura: si algo falla, no rompe la acción principal.
 */

const env = require('../config/env');
const mails = require('../models/mails.model');
const { enviar } = require('./mail.service');

/** Botón común a la mayoría de los mails. */
const entrar = { texto: 'Entrar a FitMesh', url: `${env.appUrl}/login` };
/** Primera palabra del nombre. */
const primerNombre = (n) => String(n || '').trim().split(' ')[0] || '';
/** Saludo inicial del mail. */
const hola = (n) => (primerNombre(n) ? `Hola ${primerNombre(n)},` : 'Hola,');

/**
 * Ejecuta la notificación protegida: pase lo que pase, la acción principal sigue
 * @param {Function} fn
 * @returns {Function}
 */
function segura(fn) {
  return async (...args) => {
    try { await fn(...args); } catch (e) { console.error('[notificacion]', e.message); }
  };
}

/** Avisa a la persona dueña que hay una solicitud de ingreso. */
const nuevaSolicitud = segura(async (solicitante, agrupacionId) => {
  const d = await mails.dueno(agrupacionId);
  const a = await mails.agrupacion(agrupacionId);
  // El token no trae el nombre: lo buscamos en la base por el id
  const u = await mails.usuario(solicitante.id);
  if (!d || !a || !u) return;
  const rol = solicitante.rol === 'entrenador' ? 'profesor/a' : 'alumno/a';
  await enviar({
    para: d.email, tipo: 'solicitud_nueva', asunto: `Nueva solicitud para ${a.nombre}`,
    titulo: 'Tenés una solicitud para revisar',
    parrafos: [hola(d.nombre), `${u.nombre} (${rol}) pidió unirse a ${a.nombre}.`, 'Entrá a la sección Solicitudes para aprobarla o rechazarla.'],
    boton: entrar,
  });
});

/** Avisa si la solicitud fue aprobada o rechazada. */
const solicitudResuelta = segura(async (solicitudUsuarioId, agrupacionId, aprobada) => {
  const u = await mails.usuario(solicitudUsuarioId);
  const a = await mails.agrupacion(agrupacionId);
  if (!u || !a) return;
  await enviar(aprobada
    ? { para: u.email, tipo: 'solicitud_aprobada', asunto: `Ya sos parte de ${a.nombre}`, titulo: '¡Solicitud aprobada!',
        parrafos: [hola(u.nombre), `Tu ingreso a ${a.nombre} fue aprobado. Ya podés usar FitMesh.`], boton: entrar }
    : { para: u.email, tipo: 'solicitud_rechazada', asunto: `Tu solicitud a ${a.nombre}`, titulo: 'Tu solicitud no fue aprobada',
        parrafos: [hola(u.nombre), `La solicitud para unirte a ${a.nombre} no fue aprobada. Si creés que es un error, hablá con la persona responsable de la agrupación.`] });
});

/** Manda los códigos a la persona dueña de una agrupación nueva. */
const agrupacionCreada = segura(async (ag) => {
  await enviar({
    para: ag.duenoEmail, tipo: 'agrupacion_creada', asunto: `Tu agrupación ${ag.nombre} ya está en FitMesh`,
    titulo: 'Tu agrupación está lista',
    parrafos: [
      'Hola,',
      `Dimos de alta ${ag.nombre} en FitMesh. Para quedar como persona dueña, registrate con este mismo email y usá tu código de dueño: ${ag.codigoDueno}. Es de un solo uso.`,
      `Después, tus profesores y alumnos se suman con el código de invitación: ${ag.codigoInvitacion}.`,
    ],
    boton: { texto: 'Registrarme', url: `${env.appUrl}/registro` },
  });
});

/** Avisa al alumno que tiene un plan nuevo. */
const planAsignado = segura(async (alumnoId, nombrePlan, fechaInicio, programado) => {
  const u = await mails.usuario(alumnoId);
  if (!u) return;
  await enviar({
    para: u.email, tipo: 'plan_activado', asunto: 'Tenés un nuevo plan de entrenamiento', titulo: 'Nuevo plan asignado',
    parrafos: [hola(u.nombre), `Tu profesor te asignó el plan "${nombrePlan}".`,
      programado ? `Empieza el ${fechaInicio}.` : 'Ya podés empezar: abrilo desde tu panel.'],
    boton: entrar,
  });
});

/** Avisa al alumno que su plan fue finalizado o cancelado. */
const planTerminado = segura(async (alumnoId, nombrePlan, motivo) => {
  const u = await mails.usuario(alumnoId);
  if (!u) return;
  const cancelado = motivo === 'cancelado';
  await enviar({
    para: u.email, tipo: cancelado ? 'plan_cancelado' : 'plan_finalizado',
    asunto: cancelado ? 'Tu plan fue cancelado' : 'Tu plan fue finalizado',
    titulo: cancelado ? 'Plan cancelado' : 'Plan finalizado',
    parrafos: [hola(u.nombre), `Tu plan "${nombrePlan}" fue ${cancelado ? 'cancelado' : 'finalizado'} por tu profesor. Si tenés dudas, hablá con él.`],
  });
});

/** Avisa al alumno quién es su profe. */
const alumnoAsignado = segura(async (alumnoId, entrenadorId) => {
  const u = await mails.usuario(alumnoId);
  const e = await mails.usuario(entrenadorId);
  if (!u || !e) return;
  await enviar({
    para: u.email, tipo: 'alumno_asignado', asunto: 'Ya tenés profesor/a asignado/a', titulo: 'Tu profe ya está asignado',
    parrafos: [hola(u.nombre), `${e.nombre} es ahora tu profesor/a en FitMesh y te va a preparar tus planes.`], boton: entrar,
  });
});

/** Avisa al alumno que quedó sin profe. */
const alumnoDesvinculado = segura(async (alumnoId, entrenadorId) => {
  const u = await mails.usuario(alumnoId);
  const e = await mails.usuario(entrenadorId);
  if (!u) return;
  await enviar({
    para: u.email, tipo: 'alumno_desvinculado', asunto: 'Cambio en tu asignación de profesor', titulo: 'Quedaste sin profesor asignado',
    parrafos: [hola(u.nombre), `${e ? e.nombre : 'Tu profesor/a'} ya no es tu profesor/a asignado/a. Pronto se te asignará otro/a.`],
  });
});

/** Aviso a la persona dueña: alguien dejó la agrupación por su cuenta */
const miembroSeFue = segura(async (persona, agrupacionId) => {
  const d = await mails.dueno(agrupacionId);
  const a = await mails.agrupacion(agrupacionId);
  if (!d || !a) return;
  const esProfe = persona.rol === 'entrenador';
  await enviar({
    para: d.email, tipo: 'miembro_baja', asunto: `${persona.nombre} dejó ${a.nombre}`, titulo: 'Alguien dejó la agrupación',
    parrafos: [
      hola(d.nombre),
      `${persona.nombre} (${esProfe ? 'profesor/a' : 'alumno/a'}) dejó ${a.nombre} por su cuenta.`,
      esProfe ? 'Sus alumnos quedaron sin asignar: podés repartirlos desde la pestaña "Sin asignar".' : 'Su lugar quedó libre para otra persona.',
    ],
    boton: entrar,
  });
});

/** Avisa al alumno que su cuota figura como vencida. */
const cuotaVencida = segura(async (alumnoId) => {
  const u = await mails.usuario(alumnoId);
  if (!u) return;
  await enviar({
    para: u.email, tipo: 'cuota_vencida', asunto: 'Tu cuota figura como vencida', titulo: 'Cuota vencida',
    parrafos: [hola(u.nombre), 'Tu profesor marcó tu cuota como vencida. Coordiná el pago con él o con tu agrupación (FitMesh no gestiona pagos).'],
  });
});

/** Avisa suspensión, reactivación, renovación o suspensión por vencimiento. */
const estadoAgrupacion = segura(async (agrupacionId, tipo) => {
  const d = await mails.dueno(agrupacionId);
  const a = await mails.agrupacion(agrupacionId);
  if (!d || !a) return;
  const textos = {
    suspendida: ['Agrupación suspendida', `${a.nombre} fue suspendida. Mientras tanto nadie puede usar FitMesh en tu agrupación. Escribinos para resolverlo.`],
    reactivada: ['Agrupación reactivada', `${a.nombre} volvió a estar activa. Ya pueden usar FitMesh con normalidad.`],
    renovada: ['Agrupación renovada', `Renovamos ${a.nombre}. Nuevo vencimiento: ${a.vence_el}.`],
    suspendida_vencimiento: ['Agrupación suspendida por vencimiento', `${a.nombre} terminó su período de gracia y quedó suspendida. Para volver a usarla hay que renovar la suscripción.`],
  };
  const [titulo, texto] = textos[tipo];
  await enviar({ para: d.email, tipo: tipo === 'suspendida_vencimiento' ? 'agrupacion_suspendida_vencimiento' : `agrupacion_${tipo}`, asunto: `${titulo}: ${a.nombre}`, titulo, parrafos: [hola(d.nombre), texto], boton: entrar });
});

/** Mail de bienvenida, con el siguiente paso según el rol. */
const cuentaCreada = segura(async (usuario, { agrupacionNombre } = {}) => {
  const esProfe = usuario.rol === 'entrenador';
  const siguiente = agrupacionNombre
    ? `Quedaste como persona dueña de ${agrupacionNombre}. Desde la sección Solicitudes vas a aprobar a los profesores y alumnos que se sumen con el código de invitación.`
    : esProfe
      ? 'El siguiente paso es pedir ingreso a tu agrupación con su código de invitación. La persona dueña va a aprobar tu solicitud.'
      : 'El siguiente paso es pedir ingreso a tu agrupación con el código que te dio tu profesor. Cuando te aprueben, vas a ver tus planes.';
  await enviar({
    para: usuario.email, tipo: 'cuenta_creada', asunto: '¡Tu cuenta de FitMesh está lista!', titulo: 'Tu cuenta fue creada',
    parrafos: [hola(usuario.nombre), 'Tu cuenta de FitMesh se creó correctamente.', siguiente, 'Si no fuiste vos quien se registró, ignorá este mensaje o avisá a tu agrupación.'],
    boton: entrar,
  });
});

/** Avisa que la suscripción está por vencer. */
const vencimientoProximo = segura(async (agrupacionId, faltan) => {
  const d = await mails.dueno(agrupacionId);
  const a = await mails.agrupacion(agrupacionId);
  if (!d || !a) return;
  const cuando = faltan <= 0 ? 'vence hoy' : faltan === 1 ? 'vence mañana' : `vence en ${faltan} días`;
  await enviar({
    para: d.email, tipo: 'vencimiento_proximo', asunto: `${a.nombre} ${cuando}`, titulo: 'Tu suscripción está por vencer',
    parrafos: [hola(d.nombre), `La suscripción de ${a.nombre} ${cuando} (${a.vence_el}). Para seguir usando FitMesh sin cortes, coordiná la renovación con el equipo de FitMesh.`],
  });
});

/** Avisa que la suscripción venció y corre el período de gracia. */
const enGracia = segura(async (agrupacionId, hasta) => {
  const d = await mails.dueno(agrupacionId);
  const a = await mails.agrupacion(agrupacionId);
  if (!d || !a) return;
  await enviar({
    para: d.email, tipo: 'agrupacion_en_gracia', asunto: `${a.nombre}: suscripción vencida`, titulo: 'Tu suscripción venció',
    parrafos: [hola(d.nombre), `La suscripción de ${a.nombre} venció, pero todavía podés usar FitMesh hasta el ${hasta}. Después de esa fecha el acceso se suspende hasta que se renueve.`],
    boton: entrar,
  });
});

/** Avisa al alumno y a su profe que el plan termina pronto. */
const planPorTerminar = segura(async (plan, faltan) => {
  const alumno = await mails.usuario(plan.alumno_id);
  const cuando = faltan <= 0 ? 'hoy' : faltan === 1 ? 'mañana' : `en ${faltan} días`;
  if (alumno) {
    await enviar({
      para: alumno.email, tipo: 'plan_por_terminar', asunto: `Tu plan termina ${cuando}`, titulo: 'Tu plan está por terminar',
      parrafos: [hola(alumno.nombre), `Tu plan "${plan.nombre}" termina ${cuando}. Tu profesor te va a asignar el siguiente.`], boton: entrar,
    });
  }
  const profe = plan.entrenador_id && await mails.usuario(plan.entrenador_id);
  if (profe && alumno) {
    await enviar({
      para: profe.email, tipo: 'plan_por_terminar_profe', asunto: `El plan de ${alumno.nombre} termina ${cuando}`, titulo: 'Un plan está por terminar',
      parrafos: [hola(profe.nombre), `El plan "${plan.nombre}" de ${alumno.nombre} termina ${cuando}. Conviene dejarle armado el próximo.`], boton: entrar,
    });
  }
});

/** Avisa que no quedan cupos de alumnos. */
const cupoAlcanzado = segura(async (agrupacionId, alumnos, limite) => {
  const d = await mails.dueno(agrupacionId);
  const a = await mails.agrupacion(agrupacionId);
  if (!d || !a) return;
  await enviar({
    para: d.email, tipo: 'cupo_alcanzado', asunto: `${a.nombre} llegó al límite de alumnos`, titulo: 'Cupo de alumnos completo',
    parrafos: [hola(d.nombre), `${a.nombre} tiene ${alumnos} de ${limite} alumnos. No se van a poder aprobar más hasta ampliar el cupo o cambiar de plan.`],
  });
});

/** Manda el link para elegir una contraseña nueva (no se guarda su contenido). */
const recuperarContrasena = segura(async (usuario, token) => {
  await enviar({
    para: usuario.email, tipo: 'recuperar_contrasena', asunto: 'Recuperá tu contraseña de FitMesh', titulo: 'Elegí una contraseña nueva',
    parrafos: [hola(usuario.nombre), 'Recibimos un pedido para cambiar tu contraseña. El link sirve durante 1 hora y una sola vez.', 'Si no fuiste vos, ignorá este mensaje: tu contraseña actual sigue igual.'],
    boton: { texto: 'Cambiar mi contraseña', url: `${env.appUrl}/restablecer?token=${token}` },
    privado: true,
  });
});

/** Confirma que la contraseña cambió. */
const contrasenaCambiada = segura(async (usuario) => {
  if (!usuario) return;
  await enviar({
    para: usuario.email, tipo: 'contrasena_cambiada', asunto: 'Tu contraseña de FitMesh cambió', titulo: 'Contraseña actualizada',
    parrafos: [hola(usuario.nombre), 'Tu contraseña se cambió correctamente.', 'Si no fuiste vos, pedí otro cambio de contraseña desde "¿Olvidaste tu contraseña?" y avisá a tu agrupación.'],
    boton: entrar,
  });
});

module.exports = {
  recuperarContrasena, contrasenaCambiada,
  cuentaCreada, vencimientoProximo, enGracia, planPorTerminar, cupoAlcanzado, nuevaSolicitud, solicitudResuelta, agrupacionCreada, planAsignado, planTerminado, alumnoAsignado, alumnoDesvinculado, miembroSeFue, cuotaVencida, estadoAgrupacion };
