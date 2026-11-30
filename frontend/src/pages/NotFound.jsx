import { Link } from 'react-router-dom';
import { Logo, botonPrimario } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <Logo className="text-2xl" />
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-stone-600">La página que buscas no existe.</p>
      <Link to="/" className={botonPrimario}>
        Volver al panel
      </Link>
    </div>
  );
}
