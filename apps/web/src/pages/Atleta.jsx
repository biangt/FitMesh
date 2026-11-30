import { useState } from 'react';
import AvisoSinConexion from '../components/AvisoSinConexion.jsx';
import Historial from '../components/Historial.jsx';
import InstalarApp from '../components/InstalarApp.jsx';
import MiPlan from '../components/MiPlan.jsx';
import MisDatos from '../components/MisDatos.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const PESTANAS = [['plan', 'Mi plan'], ['historial', 'Historial'], ['datos', 'Mis datos']];

export default function Atleta() {
  const { usuario, logout } = useAuth();
  const [tab, setTab] = useState('plan');

  return (
    <div className="min-h-screen p-4 flex justify-center">
      <div className="w-full max-w-md space-y-4">
        <header className="flex items-center justify-between rounded-[22px] border border-tinta bg-violeta text-crema px-5 py-4">
          <div>
            <h1 className="text-lg font-bold">FitMesh</h1>
            <p className="text-xs text-lavanda">{usuario.nombre} · {usuario.membresia?.agrupacionNombre}</p>
          </div>
          <button onClick={logout} className="rounded-full border border-crema px-4 py-1.5 text-sm">Salir</button>
        </header>

        <AvisoSinConexion />
        <InstalarApp />

        <div className="flex gap-1 p-1 rounded-full bg-lav-suave">
          {PESTANAS.map(([clave, texto]) => (
            <button key={clave} onClick={() => setTab(clave)}
              className={`flex-1 rounded-full py-2 text-sm font-medium ${tab === clave ? 'bg-violeta text-crema' : 'text-gris'}`}>
              {texto}
            </button>
          ))}
        </div>

        <main className="rounded-[22px] border border-tinta bg-white p-5">
          {tab === 'plan' && <MiPlan />}
          {tab === 'historial' && <Historial />}
          {tab === 'datos' && <MisDatos />}
        </main>
      </div>
    </div>
  );
}
