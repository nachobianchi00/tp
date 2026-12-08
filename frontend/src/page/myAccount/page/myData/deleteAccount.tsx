import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useAuth } from '../../../../context/authContext/useAuth';
import { HttpError } from '../../../../service/http';
import { cancelAccountDeletion, confirmPassword, requestAccountDeletion } from '../../../../service/client.service';
import type { AccountOutletContext } from '../../../../type/clientType';
import styles from '../../accountPanel.module.css';

export default function DeleteAccount() {
  const { client, reload } = useOutletContext<AccountOutletContext>();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSending(true);
    try {
      await confirmPassword(client.mail, password);
      const { eliminado } = await requestAccountDeletion(client.id);
      if (eliminado) {
        // Sin pedidos: el backend la borró en el momento. Se cierra la sesión de una cuenta que ya no existe.
        await logout();
        navigate('/', { replace: true });
        return;
      }
      await reload(); // trae la fecha de la solicitud
      navigate('/mi-cuenta/datos', {
        replace: true,
        state: { notice: 'Recibimos tu solicitud de eliminación de cuenta. La baja se realizará en las próximas 48 hs hábiles. Si te arrepentiste podés cancelar la solicitud apretando el botón "Eliminar cuenta" dentro de este panel.' },
      });
    } catch (cause) {
      console.error(cause);
      if (cause instanceof HttpError && cause.status === 401) setError('La contraseña es incorrecta.');
      else if (cause instanceof HttpError && cause.status === 409) setError('Tenés pedidos en curso (pendientes o confirmados). Podés pedir la baja cuando estén entregados o cancelados.');
      else setError('No se pudo enviar la solicitud. Intentá de nuevo.');
      setPassword('');
      setSending(false);
    }
  }

  async function handleCancelRequest() {
    setError('');
    setSending(true);
    try {
      await cancelAccountDeletion(client.id);
      await reload();
      navigate('/mi-cuenta/datos', { replace: true, state: { notice: 'Cancelaste la solicitud de eliminación de tu cuenta.' } });
    } catch (cause) {
      console.error(cause);
      setError('No se pudo cancelar la solicitud. Intentá de nuevo.');
      setSending(false);
    }
  }

  // Ya la pidió antes: no se vuelve a pedir, solo puede cancelarla
  if (client.bajaSolicitadaEn) {
    return (
      <>
        <h1 className={styles.titulo}>Eliminar cuenta</h1>
        <p className={styles.texto}>
          Ya solicitaste la eliminación de tu cuenta el {new Date(client.bajaSolicitadaEn).toLocaleDateString('es-AR')}.
          La baja se realizará dentro de las 48 hs hábiles desde la solicitud.
        </p>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.botones}>
          <Link to="/mi-cuenta/datos" className={`${styles.boton} ${styles.secundario}`}>Volver</Link>
          <button type="button" className={`${styles.boton} ${styles.peligro}`} disabled={sending} onClick={handleCancelRequest}>
            {sending ? 'Cancelando…' : 'Cancelar solicitud'}
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className={styles.titulo}>Eliminar cuenta</h1>
      <p className={styles.texto}>
        Vas a realizar una solicitud de eliminación de cuenta. Se darán de baja todos tus datos,
        tu historial de pedidos y el registro de uso que realizaste en la web.
        La baja se realiza dentro de las próximas 48 hs hábiles.
      </p>
      <p className={styles.texto}>Para confirmar, ingresá tu contraseña.</p>
      {error && <p className={styles.error} role="alert">{error}</p>}

      <form className={styles.form} onSubmit={handleSubmit}>
        <label htmlFor="delete-password">Contraseña</label>
        <input id="delete-password" type="password" autoComplete="current-password" required value={password}
          onChange={(e) => setPassword(e.target.value)} />

        <div className={styles.botones}>
          <Link to="/mi-cuenta/datos" className={`${styles.boton} ${styles.secundario}`}>Cancelar</Link>
          <button type="submit" className={`${styles.boton} ${styles.peligroLleno}`} disabled={sending}>
            {sending ? 'Enviando…' : 'Solicitar eliminación'}
          </button>
        </div>
      </form>
    </>
  );
}