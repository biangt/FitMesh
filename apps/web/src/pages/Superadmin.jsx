/** @fileoverview Panel del superadmin: agrupaciones, planes y mails. */

import { useCallback, useEffect, useState } from 'react';
import AgrupacionCard from '../components/AgrupacionCard.jsx';
import Buscador, { SinResultados } from '../components/Buscador.jsx';
import Kpi from '../components/Kpi.jsx';
import NuevaAgrupacion from '../components/NuevaAgrupacion.jsx';
import RegistroMails from '../components/RegistroMails.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { filtrar } from '../utils/buscar.js';
import { usd } from '../utils/formato.js';

/** Colores de la franja de reparto. */
const COLORES = ['bg-violeta', 'bg-verde', 'bg-naranja', 'bg-durazno', 'bg-lavanda', 'bg-gris'];

/**
 * Panel del superadmin: todas las agrupaciones, con sus planes, cupos y estado.
 * @returns {JSX.Element}
 */
export default function Superadmin() {
  const { usuario, logout } = useAuth();
  const [lista, setLista] = useState(null);
  const [planes, setPlanes] = useState([]);
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [estado, setEstado] = useState('todas');
  const [vista, setVista] = useState('agrupaciones');

  /** Pide las agrupaciones y los planes. */
  const cargar = useCallback(async () => {
    setError('');
    try {
      setLista((await api('/agrupaciones')).agrupaciones);
      setPlanes((await api('/agrupaciones/planes')).planes);
    } catch (e) {
      setError(e.message);
    }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  // Tablero: solo cuentan las agrupaciones que no están suspendidas.
  const cobrables = (lista || []).filter((a) => a.estado !== 'suspendida');
  const totalPlanes = cobrables.reduce((n, a) => n + a.precioPlan, 0);
  const totalExtras = cobrables.reduce((n, a) => n + a.extrasMensual, 0);
  const total = totalPlanes + totalExtras;
  const alumnos = cobrables.reduce((n, a) => n + a.alumnosActivos, 0);
  const capacidad = cobrables.reduce((n, a) => n + a.limiteEfectivo, 0);
  const cuposExtra = cobrables.reduce((n, a) => n + a.cuposExtra, 0);
  const enGracia = cobrables.filter((a) => a.estado === 'en_gracia').length;
  const suspendidas = (lista || []).length - cobrables.length;
  // Buscador: nombre, localidad, dueño (nombre o email), códigos y plan; más un filtro por estado
  const visibles = filtrar(lista || [], q, (a) => [a.nombre, a.localidad, a.dueno, a.duenoEmail, a.codigoInvitacion, a.codigoDueno, a.plan.nombre])
    .filter((a) => estado === 'todas' || a.estado === estado);
  // De dónde sale el total: una franja por agrupación
  const reparto = [...cobrables].sort((x, y) => y.totalMensual - x.totalMensual);

  return (
    <div className="min-h-screen p-4 flex justify-center">
      <div className="w-full max-w-3xl space-y-4">
        <header className="flex items-center justify-between rounded-[22px] border border-tinta bg-violeta text-crema px-5 py-4">
          <div>
            <h1 className="text-lg font-bold">FitMesh · Superadmin</h1>
            <p className="text-xs text-lavanda">{usuario.nombre}</p>
          </div>
          <button onClick={logout} className="rounded-full border border-crema px-4 py-1.5 text-sm">Salir</button>
        </header>

        <nav className="flex gap-2" aria-label="Secciones">
          {[['agrupaciones', 'Agrupaciones'], ['mails', 'Mails']].map(([id, nombre]) => (
            <button key={id} onClick={() => setVista(id)} aria-current={vista === id ? 'page' : undefined}
              className={`rounded-full border border-tinta px-4 py-1.5 text-sm font-medium ${vista === id ? 'bg-violeta text-crema' : 'bg-white'}`}>{nombre}</button>
          ))}
        </nav>

        {vista === 'mails' && (
          <main className="rounded-[22px] border border-tinta bg-white p-5 text-left"><RegistroMails /></main>
        )}

        {vista === 'agrupaciones' && (
        <main className="rounded-[22px] border border-tinta bg-white p-5 space-y-4 text-left">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-violeta">Agrupaciones</h2>
            <button onClick={() => setCreando(!creando)} className="rounded-full bg-lavanda border border-tinta px-4 py-1.5 text-sm font-medium">
              {creando ? 'Cerrar' : '+ Nueva agrupación'}
            </button>
          </div>
          {lista && (
            <section className="space-y-3" aria-label="Resumen">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <Kpi titulo="Agrupaciones" valor={cobrables.length} sub={`de ${lista.length}${suspendidas ? ` · ${suspendidas} suspendida${suspendidas > 1 ? 's' : ''}` : ''}${enGracia ? ` · ${enGracia} en gracia` : ''}`} />
                <Kpi titulo="Alumnos" valor={`${alumnos} / ${capacidad}`} barra={capacidad ? alumnos / capacidad : 0} sub="cupos en uso" />
                <Kpi titulo="Planes" valor={usd(totalPlanes)} sub="por mes" />
                <Kpi titulo="Cupos extra" valor={usd(totalExtras)} sub={`${cuposExtra} cupos vigentes`} />
                <Kpi titulo="Total por mes" valor={usd(total)} sub="estimado" resaltar />
              </div>
              {total > 0 && (
                <div className="space-y-2">
                  <p className="text-xs text-gris">De dónde sale el total</p>
                  <div className="flex h-3 rounded-full overflow-hidden bg-lav-fondo">
                    {reparto.map((a, i) => (
                      <div key={a.id} className={COLORES[i % COLORES.length]} style={{ width: `${(a.totalMensual / total) * 100}%` }} title={`${a.nombre}: ${usd(a.totalMensual)}`} />
                    ))}
                  </div>
                  <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gris">
                    {reparto.map((a, i) => (
                      <li key={a.id} className="flex items-center gap-1.5">
                        <span className={`inline-block size-2.5 rounded-full ${COLORES[i % COLORES.length]}`} />
                        {a.nombre} <b className="text-tinta">{usd(a.totalMensual)}</b> ({Math.round((a.totalMensual / total) * 100)}%)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}
          {creando && <NuevaAgrupacion planes={planes} alCrear={cargar} />}
          {error && <p className="text-naranja text-sm">{error}</p>}
          {lista && lista.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <Buscador valor={q} alCambiar={setQ} placeholder="Buscar por nombre, localidad, dueño, email, código o plan" />
              <select value={estado} onChange={(e) => setEstado(e.target.value)} aria-label="Filtrar por estado"
                className="rounded-full border border-lavanda bg-lav-clara px-4 py-2.5 text-sm outline-none focus:border-violeta">
                <option value="todas">Todas</option><option value="activa">Activas</option><option value="en_gracia">En gracia</option><option value="suspendida">Suspendidas</option>
              </select>
            </div>
          )}
          {lista && lista.length > 0 && visibles.length === 0 && <SinResultados consulta={q || 'ese filtro'} />}
          {lista && lista.length === 0 && <p className="text-gris text-sm">Todavía no hay agrupaciones.</p>}
          {visibles.map((a) => <AgrupacionCard key={a.id} a={a} planes={planes} alCambiar={cargar} />)}
        </main>
        )}
      </div>
    </div>
  );
}
