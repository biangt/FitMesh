/** @fileoverview Contexto de React que guarda la sesión y la comparte con toda la app. */

import { createContext, useContext, useState } from 'react';
import { api, guardarSesion, leerSesion } from '../services/api.js';
import { limpiarDatosOffline } from '../utils/pwa.js';

/** Contexto que guarda la sesión. */
const AuthContext = createContext(null);

/**
 * @param {object} props
 * @param {React.ReactNode} props.children
 * @returns {JSX.Element}
 */
export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(() => leerSesion());

  /**
   * Guarda la sesión en el navegador y en el estado.
   * @param {?{token: string, usuario: object}} nueva
   */
  function establecer(nueva) {
    guardarSesion(nueva);
    setSesion(nueva);
  }

  /**
   * @param {string} email
   * @param {string} password
   * @returns {Promise<object>} El usuario.
   */
  async function login(email, password) {
    const datos = await api('/auth/login', { method: 'POST', body: { email, password } });
    limpiarDatosOffline(); // lo guardado de la cuenta anterior no debe verse en esta
    establecer({ token: datos.token, usuario: datos.usuario });
    return datos.usuario;
  }

  /**
   * Crea la cuenta e inicia sesión.
   * @param {object} datos
   * @returns {Promise<object>}
   */
  async function registrar(datos) {
    await api('/auth/register', { method: 'POST', body: datos });
    return login(datos.email, datos.password);
  }

  /**
   * Vuelve a pedir "¿quién soy?" a la API: así el front se entera si te aprobaron o rechazaron
   * @returns {Promise<object>}
   */
  async function refrescar() {
    const { usuario: nuevo } = await api('/auth/me');
    establecer({ ...leerSesion(), usuario: nuevo });
    return nuevo;
  }

  /**
   * Reemplaza el usuario guardado sin tocar el token.
   * @param {object} nuevo
   */
  function actualizarUsuario(nuevo) {
    establecer({ ...leerSesion(), usuario: nuevo });
  }

  /** Cierra la sesión y borra los datos sin conexión. */
  function logout() {
    limpiarDatosOffline();
    establecer(null);
  }

  return (
    <AuthContext.Provider value={{ usuario: sesion?.usuario ?? null, login, registrar, refrescar, actualizarUsuario, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook para leer la sesión desde cualquier componente.
 * @returns {object}
 */
export function useAuth() {
  return useContext(AuthContext);
}

/**
 * A qué pantalla corresponde cada usuario
 * @param {?object} usuario
 * @returns {string} Ruta.
 */
export function destinoPara(usuario) {
  if (!usuario) return '/login';
  if (usuario.rol === 'superadmin') return '/superadmin';
  const estado = usuario.membresia?.estado;
  if (estado === 'activa' && usuario.membresia.agrupacionEstado === 'suspendida') return '/suspendida';
  if (estado === 'activa') return usuario.rol === 'entrenador' ? '/entrenador' : '/atleta';
  if (estado === 'pendiente') return '/solicitud-pendiente';
  return '/unirme';
}
