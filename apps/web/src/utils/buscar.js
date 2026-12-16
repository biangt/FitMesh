/**
 * @fileoverview Búsqueda en listas del lado del navegador (las listas son chicas).
 * No distingue mayúsculas ni tildes: "celiaco" encuentra "Celíaco". Con varias palabras, todas tienen que aparecer.
 */

/**
 * @param {*} texto
 * @returns {string} En minúsculas y sin tildes.
 */
export function normalizar(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * items: la lista; consulta: lo que escribió la persona; campos: función que devuelve los textos donde buscar.
 * @param {Array} items
 * @param {string} consulta
 * @param {function(object): Array<*>} campos
 * @returns {Array}
 */
export function filtrar(items, consulta, campos) {
  const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return items;
  return items.filter((item) => {
    const texto = normalizar(campos(item).filter(Boolean).join(' '));
    return palabras.every((p) => texto.includes(p));
  });
}
