import PantallaBase from '../components/PantallaBase.jsx';
import Solicitudes from '../components/Solicitudes.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Entrenador() {
  const { usuario } = useAuth();
  return (
    <PantallaBase titulo="Panel del profesor">
      <p className="text-sm text-gris">{usuario.membresia?.agrupacionNombre}</p>
      {usuario.membresia?.esDueno && <Solicitudes />}
    </PantallaBase>
  );
}
