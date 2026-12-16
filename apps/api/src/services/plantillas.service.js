/** @fileoverview Capa "service": reglas de las plantillas de plan (4 semanas, 1 a 7 días por semana). */

const httpError = require('../utils/httpError');
const plantillas = require('../models/plantillas.model');
const membresias = require('../models/membresias.model');

/** Unidades válidas para la medida de un ejercicio. */
const UNIDADES = ['min', 'km', 'm'];

/**
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @returns {Promise<object>} Membresía activa.
 * @throws {Error} 403
 */
async function contexto(usuarioId) {
  const m = await membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') throw httpError(403, 'Primero tenés que ser parte de una agrupación');
  return m;
}

/**
 * Todos los profesores de la agrupación ven las plantillas; editan solo quien la creó o el dueño
 * @param {object} plantilla
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {object} m - Membresía.
 * @returns {boolean}
 */
function puedeEditar(plantilla, usuarioId, m) {
  return plantilla.creado_por === usuarioId || m.esDueno;
}

/**
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @returns {Promise<object[]>}
 */
async function listar(usuarioId) {
  const m = await contexto(usuarioId);
  return (await plantillas.listar(m.agrupacionId)).map((p) => ({
    id: p.id, nombre: p.nombre, creador: p.creador, usos: p.usos, semanas: 4,
    puedeEditar: puedeEditar(p, usuarioId, m),
  }));
}

/**
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {string} nombre
 * @returns {Promise<number>}
 */
async function crear(usuarioId, nombre) {
  const m = await contexto(usuarioId);
  nombre = (nombre || '').trim();
  if (!nombre) throw httpError(400, 'La plantilla necesita un nombre');
  return await plantillas.crear({ agrupacionId: m.agrupacionId, creadoPor: usuarioId, nombre });
}

/**
 * Arma la estructura completa del plan (4 semanas → días → bloques). La usan plantillas y planes de alumno.
 * @param {object} plan
 * @returns {Promise<object>}
 */
async function armar(plan) {
  const { dias, bloques } = await plantillas.leerContenido(plan.id);
  const semanas = [1, 2, 3, 4].map((n) => ({
    semana: n,
    dias: dias
      .filter((d) => d.semana === n)
      .map((d) => ({
        dia: d.dia, titulo: d.titulo || '', esDescanso: d.es_descanso === 1,
        bloques: bloques.filter((b) => b.sesion_id === d.id).map((b) => ({
          ejercicioId: b.ejercicio_id, ejercicioNombre: b.ejercicio_nombre, series: b.series, cantidad: b.cantidad,
          unidad: b.unidad, descansoSeg: b.descanso_seg, intensidad: b.intensidad || '', indicaciones: b.indicaciones || '',
        })),
      })),
  }));
  return { id: plan.id, nombre: plan.nombre, indicaciones: plan.indicaciones || '', semanas };
}

/**
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} id
 * @returns {Promise<object>}
 */
async function obtener(usuarioId, id) {
  const m = await contexto(usuarioId);
  const plan = await plantillas.buscar(id, m.agrupacionId);
  if (!plan) throw httpError(404, 'Plantilla no encontrada');
  return { ...await armar(plan), puedeEditar: puedeEditar(plan, usuarioId, m) };
}

/** Convierte a número; un campo vacío queda en null. */
const numeroONull = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
/** Recorta espacios; un texto vacío queda en null. */
const textoONull = (v) => (String(v ?? '').trim() || null);

/**
 * Revisa y limpia lo que mandó el front. Devuelve la lista plana de días lista para guardar.
 * @param {object[]} semanas
 * @returns {object[]}
 * @throws {Error} 400
 */
function validarSemanas(semanas) {
  if (!Array.isArray(semanas) || semanas.length > 4) throw httpError(400, 'El plan tiene como máximo 4 semanas');
  const dias = [];
  const vistas = new Set();
  for (const s of semanas) {
    if (!Number.isInteger(s.semana) || s.semana < 1 || s.semana > 4 || vistas.has(s.semana)) {
      throw httpError(400, 'Semana inválida');
    }
    vistas.add(s.semana);
    if (!Array.isArray(s.dias) || s.dias.length > 7) throw httpError(400, `La semana ${s.semana} puede tener hasta 7 días`);
    s.dias.forEach((d, i) => {
      const esDescanso = !!d.esDescanso;
      const bloques = esDescanso ? [] : (Array.isArray(d.bloques) ? d.bloques : []).map((b) => {
        const bloque = {
          ejercicioId: Number(b.ejercicioId), series: numeroONull(b.series), cantidad: numeroONull(b.cantidad),
          unidad: b.unidad || null, descansoSeg: numeroONull(b.descansoSeg),
          intensidad: textoONull(b.intensidad), indicaciones: textoONull(b.indicaciones),
        };
        if (!Number.isInteger(bloque.ejercicioId)) throw httpError(400, 'Falta elegir el ejercicio en un bloque');
        if (bloque.series !== null && (!Number.isInteger(bloque.series) || bloque.series < 1)) throw httpError(400, 'Las series deben ser un número entero mayor a 0');
        if (bloque.cantidad !== null && !(bloque.cantidad > 0)) throw httpError(400, 'La cantidad debe ser mayor a 0');
        if (bloque.unidad !== null && !UNIDADES.includes(bloque.unidad)) throw httpError(400, 'Unidad inválida (min, km o m)');
        if (bloque.cantidad !== null && bloque.unidad === null) throw httpError(400, 'Si ponés una cantidad, elegí la unidad');
        if (bloque.descansoSeg !== null && !(bloque.descansoSeg >= 0)) throw httpError(400, 'La pausa no puede ser negativa');
        return bloque;
      });
      // El número de día sale de la posición: Día 1, Día 2... sin saltos
      dias.push({ semana: s.semana, dia: i + 1, titulo: textoONull(d.titulo), esDescanso, bloques });
    });
  }
  return dias;
}

/**
 * Valida y guarda el contenido de cualquier plan (plantilla o copia de alumno)
 * @param {object} plan
 * @param {number} agrupacionId
 * @param {{nombre: string, indicaciones: string, semanas: object[]}} datos
 */
async function guardarContenido(plan, agrupacionId, { nombre, indicaciones, semanas }) {
  nombre = (nombre || '').trim();
  if (!nombre) throw httpError(400, 'La plantilla necesita un nombre');

  const dias = validarSemanas(semanas);
  const ids = [...new Set(dias.flatMap((d) => d.bloques.map((b) => b.ejercicioId)))];
  if ((await plantillas.contarEjerciciosDe(agrupacionId, ids)) !== ids.length) {
    throw httpError(400, 'Hay un ejercicio que no pertenece a tu agrupación');
  }
  await plantillas.reemplazarContenido(plan.id, { nombre, indicaciones: textoONull(indicaciones), dias });
}

/**
 * Guarda una plantilla (solo su creador o el dueño).
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} id
 * @param {object} datos
 */
async function guardar(usuarioId, id, datos) {
  const m = await contexto(usuarioId);
  const plan = await plantillas.buscar(id, m.agrupacionId);
  if (!plan) throw httpError(404, 'Plantilla no encontrada');
  if (!puedeEditar(plan, usuarioId, m)) throw httpError(403, 'Solo quien creó la plantilla (o el dueño) puede editarla');
  await guardarContenido(plan, m.agrupacionId, datos);
}

/**
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} id
 */
async function eliminar(usuarioId, id) {
  const m = await contexto(usuarioId);
  const plan = await plantillas.buscar(id, m.agrupacionId);
  if (!plan) throw httpError(404, 'Plantilla no encontrada');
  if (!puedeEditar(plan, usuarioId, m)) throw httpError(403, 'Solo quien creó la plantilla (o el dueño) puede eliminarla');
  await plantillas.eliminar(plan.id); // los planes ya asignados quedan, solo pierden el vínculo con la plantilla
}

module.exports = { listar, crear, obtener, guardar, eliminar, armar, guardarContenido, contexto };
