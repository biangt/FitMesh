import { createContext, useContext, useState } from 'react';
import { api, guardarSesion, leerSesion } from '../services/api.js';
import { limpiarDatosOffline } from '../utils/pwa.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(() => leerSesion());

  function establecer(nueva) {
    guardarSesion(nueva);
    setSesion(nueva);
  }

  async function login(email, password) {
    const datos = await api('/auth/login', { method: 'POST', body: { email, password } });
    limpiarDatosOffline(); // lo guardado de la cuenta anterior no debe verse en esta
    establecer({ token: datos.token, usuario: datos.usuario });
    return datos.usuario;
  }

  async function registrar(datos) {
    await api('/auth/register', { method: 'POST', body: datos });
    return login(datos.email, datos.password);
  }

  // Vuelve a pedir "¿quién soy?" a la API: así el front se entera si te aprobaron o rechazaron
  async function refrescar() {
    const { usuario: nuevo } = await api('/auth/me');
    establecer({ ...leerSesion(), usuario: nuevo });
    return nuevo;
  }

  function actualizarUsuario(nuevo) {
    establecer({ ...leerSesion(), usuario: nuevo });
  }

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

export function useAuth() {
  return useContext(AuthContext);
}

// A qué pantalla corresponde cada usuario
export function destinoPara(usuario) {
  if (!usuario) return '/login';
  if (usuario.rol === 'superadmin') return '/superadmin';
  const estado = usuario.membresia?.estado;
  if (estado === 'activa' && usuario.membresia.agrupacionEstado === 'suspendida') return '/suspendida';
  if (estado === 'activa') return usuario.rol === 'entrenador' ? '/entrenador' : '/atleta';
  if (estado === 'pendiente') return '/solicitud-pendiente';
  return '/unirme';
}
