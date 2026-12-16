/** @fileoverview Pantalla principal del profesor. */

import { useState } from 'react';
import Alumnos from '../components/Alumnos.jsx';
import DatosAgrupacion from '../components/DatosAgrupacion.jsx';
import Ejercicios from '../components/Ejercicios.jsx';
import Plantillas from '../components/Plantillas.jsx';
import Profesores from '../components/Profesores.jsx';
import SalirDeAgrupacion from '../components/SalirDeAgrupacion.jsx';
import Seguimiento from '../components/Seguimiento.jsx';
import Solicitudes from '../components/Solicitudes.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fechaCorta } from '../utils/formato.js';

/**
 * Panel del profe: cabecera, pestañas y la sección elegida.
 * @returns {JSX.Element}
 */
export default function Entrenador() {
  const { usuario, logout } = useAuth();
  const esDueno = usuario.membresia?.esDueno;
  const [tab, setTab] = useState('mios');
  const [reinicio, setReinicio] = useState(0); // tocar la pestaña activa vuelve a su pantalla principal
  /**
   * Cambia de pestaña y reinicia su contenido.
   * @param {string} clave
   */
  const irA = (clave) => { setTab(clave); setReinicio((n) => n + 1); };

  const pestanas = [
    ['mios', 'Mis alumnos'],
    ['seguimiento', 'Seguimiento'],
    ['sin-asignar', 'Sin asignar'],
    ['archivados', 'Archivados'],
    ['plantillas', 'Plantillas'],
    ['ejercicios', 'Ejercicios'],
    ['profesores', 'Profesores'],
    ...(esDueno ? [['solicitudes', 'Solicitudes']] : []),
  ];

  return (
    <div className="min-h-screen p-4 flex justify-center">
      <div className="w-full max-w-2xl space-y-4">
        <header className="flex items-center justify-between gap-3 rounded-[22px] border border-tinta bg-violeta text-crema px-6 py-4">
          <div>
            <h1 className="text-xl font-bold">{usuario.membresia?.agrupacionNombre}</h1>
            <p className="text-sm text-lavanda">{usuario.nombre} · profesor{esDueno ? ' (dueño)' : ''}</p>
          </div>
          <button onClick={logout} className="shrink-0 whitespace-nowrap rounded-full border border-crema px-4 py-1.5 text-sm">Cerrar sesión</button>
        </header>

        {usuario.membresia?.agrupacionEstado === 'en_gracia' && (
          <p className="rounded-2xl border border-naranja bg-durazno px-4 py-2 text-sm">
            La suscripción de la agrupación venció. Pueden seguir usando FitMesh hasta el {fechaCorta(usuario.membresia.graciaHasta)}; después se suspende.
          </p>
        )}

        <DatosAgrupacion />

        {/* En el celu las 6 pestañas no entran: la barra se desliza de costado y cada pestaña mantiene su texto en una sola línea */}
        <div className="flex gap-1 p-1 rounded-full bg-lav-suave overflow-x-auto sin-barra">
          {pestanas.map(([clave, texto]) => (
            <button key={clave}
              onClick={(e) => { irA(clave); e.currentTarget.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); }}
              className={`flex-1 shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium ${tab === clave ? 'bg-violeta text-crema' : 'text-gris'}`}>
              {texto}
            </button>
          ))}
        </div>

        <main key={`${tab}-${reinicio}`} className="rounded-[22px] border border-tinta bg-white p-6">
          {tab === 'solicitudes' ? <Solicitudes /> : tab === 'profesores' ? <Profesores /> : tab === 'ejercicios' ? <Ejercicios /> : tab === 'plantillas' ? <Plantillas /> : tab === 'seguimiento' ? <Seguimiento /> : <Alumnos vista={tab} />}
        </main>

        <SalirDeAgrupacion />
      </div>
    </div>
  );
}
