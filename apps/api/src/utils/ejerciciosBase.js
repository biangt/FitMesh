/** @fileoverview Biblioteca inicial de ejercicios de running. Cada agrupación recibe una copia que luego puede ampliar. */

/**
 * Cada fila es [categoria, nombre, descripcion].
 * @type {Array<[string, string, string]>}
 */
const BASE = [
  ['correr', 'Entrada en calor', 'Trote muy suave y movilidad para empezar.'],
  ['correr', 'Trote suave', 'Ritmo cómodo, se puede conversar.'],
  ['correr', 'Rodaje', 'Carrera continua a ritmo controlado.'],
  ['correr', 'Progresivo', 'Se empieza suave y se termina más rápido.'],
  ['correr', 'Tempo', 'Ritmo sostenido, exigente pero controlado.'],
  ['correr', 'Series', 'Repeticiones rápidas con pausa entre cada una.'],
  ['correr', 'Fartlek', 'Cambios de ritmo libres durante la carrera.'],
  ['correr', 'Cuestas', 'Repeticiones en subida.'],
  ['correr', 'Fondo largo', 'La carrera más larga de la semana, a ritmo suave.'],
  ['correr', 'Enfriamiento', 'Trote suave o caminata para terminar.'],
  ['correr', 'Caminata', 'Caminata a paso vivo.'],
  ['complementario', 'Técnica de carrera', 'Skipping, talones, saltos y otros ejercicios de técnica.'],
  ['complementario', 'Movilidad', 'Ejercicios de movilidad articular.'],
  ['complementario', 'Estiramientos', 'Elongación al final de la sesión.'],
  ['complementario', 'Core', 'Abdominales y zona media.'],
  ['complementario', 'Soga', 'Saltos de soga.'],
  ['fuerza', 'Fortalecimiento de glúteos', 'Puentes y ejercicios para glúteos.'],
  ['fuerza', 'Fortalecimiento de gemelos', 'Elevaciones de talón.'],
  ['fuerza', 'Planchas', 'Isométricos de core.'],
];

/** Categorías válidas de un ejercicio. */
const CATEGORIAS = ['correr', 'complementario', 'fuerza'];

module.exports = { BASE, CATEGORIAS };
