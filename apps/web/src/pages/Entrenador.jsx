import { useState } from 'react';
import Alumnos from '../components/Alumnos.jsx';
import Ejercicios from '../components/Ejercicios.jsx';
import Plantillas from '../components/Plantillas.jsx';
import Solicitudes from '../components/Solicitudes.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Entrenador() {
  const { usuario, logout } = useAuth();
  const esDueno = usuario.membresia?.esDueno;
  const [tab, setTab] = useState('mios');

  const pestanas = [
    ['mios', 'Mis alumnos'],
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

        <div className="flex gap-1 p-1 rounded-full bg-lav-suave">
          {pestanas.map(([clave, texto]) => (
            <button key={clave} onClick={() => setTab(clave)}
              className={`flex-1 rounded-full py-2 text-sm font-medium ${tab === clave ? 'bg-violeta text-crema' : 'text-gris'}`}>
              {texto}
            </button>
          ))}
        </div>

        <main className="rounded-[22px] border border-tinta bg-white p-6">
          {tab === 'solicitudes' ? <Solicitudes /> : tab === 'ejercicios' ? <Ejercicios /> : tab === 'plantillas' ? <Plantillas /> : <Alumnos vista={tab} />}
        </main>
      </div>
    </div>
  );
}
