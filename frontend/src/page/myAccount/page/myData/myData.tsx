import { useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { cancelAccountDeletion } from '../../../../service/client.service';
import type { AccountOutletContext } from '../../../../type/clientType';
import styles from '../../accountPanel.module.css';

export default function MyData() {
  const { client, reload } = useOutletContext<AccountOutletContext>();
  const location = useLocation();
  const navigate = useNavigate();
  const notice = (location.state as { notice?: string } | null)?.notice;
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState('');

  // El cliente se arrepiente: se anula la solicitud y la cuenta sigue como estaba
  async function handleCancelRequest() {
    setError('');
    setCancelling(true);
    try {
      await cancelAccountDeletion(client.id);
      await reload();
      navigate('/mi-cuenta/datos', { replace: true, state: { notice: 'Cancelaste la solicitud de eliminación de tu cuenta.' } });
    } catch (cause) {
      console.error(cause);
      setError('No se pudo cancelar la solicitud. Intentá de nuevo.');
    } finally {
      setCancelling(false);
    }
  }

  const datos: [string, string | number][] = [
    ['Nombre', client.nombre],
    ['Apellido', client.apellido],
    ['DNI', client.dni],
    ['Dirección', client.direccion],
    ['Teléfono', client.telefono],
    ['Correo electrónico', client.mail],
  ];

  return (
    <>
      <h1 className={styles.titulo}>Mis datos</h1>
      {notice && <p className={styles.aviso} role="status">{notice}</p>}
      {client.bajaSolicitadaEn && (
        <div className={styles.aviso} role="status">
          <p>
            Tenés una solicitud de eliminación de cuenta pendiente (desde el {new Date(client.bajaSolicitadaEn).toLocaleDateString('es-AR')}).
            La baja se realiza dentro de las 48 hs hábiles. Si te arrepentiste, podés cancelarla.
          </p>
          <button type="button" className={`${styles.boton} ${styles.secundario}`} disabled={cancelling} onClick={handleCancelRequest}>
            {cancelling ? 'Cancelando…' : 'Cancelar solicitud'}
          </button>
        </div>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}

      <dl className={styles.datos}>
        {datos.map(([label, value]) => (
          <div key={label} className={styles.dato}>
            <dt className={styles.datoLabel}>{label}</dt>
            <dd className={styles.datoValor}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.botones}>
        <Link to="/mi-cuenta/datos/editar" className={styles.boton}>Modificar datos</Link>
        <Link to="/mi-cuenta/datos/contrasena" className={`${styles.boton} ${styles.secundario}`}>Cambiar contraseña</Link>
        <Link to="/mi-cuenta/datos/eliminar" className={`${styles.boton} ${styles.peligro}`}>Eliminar cuenta</Link>
      </div>
    </>
  );
}