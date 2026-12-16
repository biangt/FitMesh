/** @fileoverview Componente raíz: define las rutas de la aplicación y quién puede entrar a cada una. */

import { Navigate, Route, Routes } from 'react-router-dom';
import RutaProtegida from './components/RutaProtegida.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import Atleta from './pages/Atleta.jsx';
import Entrenador from './pages/Entrenador.jsx';
import Olvide from './pages/Olvide.jsx';
import Restablecer from './pages/Restablecer.jsx';
import Login from './pages/Login.jsx';
import Registro from './pages/Registro.jsx';
import SolicitudPendiente from './pages/SolicitudPendiente.jsx';
import Superadmin from './pages/Superadmin.jsx';
import Suspendida from './pages/Suspendida.jsx';
import Unirme from './pages/Unirme.jsx';
import { iniciarPWA } from './utils/pwa.js';

iniciarPWA(); // service worker + aviso de "instalable" (una sola vez al abrir la app)

/** @returns {JSX.Element} */
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/olvide" element={<Olvide />} />
        <Route path="/restablecer" element={<Restablecer />} />
        <Route path="/unirme" element={<RutaProtegida><Unirme /></RutaProtegida>} />
        <Route path="/solicitud-pendiente" element={<RutaProtegida><SolicitudPendiente /></RutaProtegida>} />
        <Route path="/suspendida" element={<RutaProtegida permiteSuspendida><Suspendida /></RutaProtegida>} />
        <Route path="/entrenador/*" element={<RutaProtegida rol="entrenador"><Entrenador /></RutaProtegida>} />
        <Route path="/atleta/*" element={<RutaProtegida rol="atleta"><Atleta /></RutaProtegida>} />
        <Route path="/superadmin/*" element={<RutaProtegida rol="superadmin"><Superadmin /></RutaProtegida>} />
      </Routes>
    </AuthProvider>
  );
}
