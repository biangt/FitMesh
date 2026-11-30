import { useState } from 'react';
import Alumnos from '../components/Alumnos.jsx';
import Ejercicios from '../components/Ejercicios.jsx';
import Plantillas from '../components/Plantillas.jsx';
import Seguimiento from '../components/Seguimiento.jsx';
import Solicitudes from '../components/Solicitudes.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { fechaCorta } from '../utils/formato.js';

export default function Entrenador() {
  const { usuario, logout } = useAuth();
  const esDueno = usuario.membresia?.esDueno;
  const [tab, setTab] = useState('mios');
  const [reinicio, setReinicio] = useState(0); // tocar la pestaña activa vuelve a su pantalla principal
  const irA = (clave) => { setTab(clave); setReinicio((n) => n + 1); };

  const pestanas = [
    ['mios', 'Mis alumnos'],
    ['seguimiento', 'Seguimiento'],
    ['sin-asignar', 'Sin asignar'],
    ['plantillas', 'Plantillas'],
    ['ejercicios', 'Ejercicios'],
    ...(esDueno ? [['solicitudes', 'Solicitudes']] : []),
  ];

  return (
    <div className="min-h-screen p-4 flex justify-center">
      <div className="w-full max-w-2xl space-y-4">
        <header className="flex items-center justify-between rounded-[22px] border border-tinta bg-violeta text-crema px-6 py-4">
          <div>
            <h1 className="text-xl font-bold">{usuario.membresia?.agrupacionNombre}</h1>
            <p className="text-sm text-lavanda">{usuario.nombre} · profesor{esDueno ? ' (dueño)' : ''}</p>
          </div>
          <button onClick={logout} className="rounded-full border border-crema px-4 py-1.5 text-sm">Cerrar sesión</button>
        </header>

        {usuario.membresia?.agrupacionEstado === 'en_gracia' && (
          <p className="rounded-2xl border border-naranja bg-durazno px-4 py-2 text-sm">
            La suscripción de la agrupación venció. Pueden seguir usando FitMesh hasta el {fechaCorta(usuario.membresia.graciaHasta)}; después se suspende.
          </p>
        )}

        <div className="flex gap-1 p-1 rounded-full bg-lav-suave">
          {pestanas.map(([clave, texto]) => (
            <button key={clave} onClick={() => irA(clave)}
              className={`flex-1 rounded-full py-2 text-sm font-medium ${tab === clave ? 'bg-violeta text-crema' : 'text-gris'}`}>
              {texto}
            </button>
          ))}
        </div>

        <main key={`${tab}-${reinicio}`} className="rounded-[22px] border border-tinta bg-white p-6">
          {tab === 'solicitudes' ? <Solicitudes /> : tab === 'ejercicios' ? <Ejercicios /> : tab === 'plantillas' ? <Plantillas /> : tab === 'seguimiento' ? <Seguimiento /> : <Alumnos vista={tab} />}
        </main>
      </div>
    </div>
  );
}
