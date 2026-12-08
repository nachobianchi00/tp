import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { cancelAccountDeletion, deleteClient, getClientDeletionImpact, getClientDetail } from '../../../../service/client.service';
import type { AdminClient } from '../../../../type/clientType';
import styles from './clientDetail.module.css';

function fecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR');
}

export default function AdminClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [client, setClient] = useState<AdminClient | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // La lista manda su búsqueda (?q=...) para que "Volver" la deje como estaba.
  const search = (location.state as { search?: string } | null)?.search;
  const volver = search ? `/admin/clientes?${search}` : '/admin/clientes';

  useEffect(() => {
    getClientDetail(Number(id)).then(setClient).catch(() => setNotFound(true));
  }, [id]);

  if (notFound) return <p>No encontramos ese cliente. <Link to={volver}>Volver a clientes</Link></p>;
  if (!client) return <p>Cargando…</p>;

  async function handleDelete() {
    if (!client) return;
    const nombre = `${client.nombre} ${client.apellido}`;
    setBusy(true);
    setMessage('');
    try {
      // Se pregunta al backend en este momento: es quien sabe qué pedidos hay y en qué estado.
      const impacto = await getClientDeletionImpact(client.id);

      if (!impacto.puedeBorrarse) {
        const ids = impacto.bloqueantes.map((n) => `#${n}`).join(', ');
        setMessage(
          impacto.bloqueantes.length === 1
            ? `No se puede eliminar a ${nombre}: tiene un pedido en curso (${ids}). Primero hay que entregarlo o cancelarlo.`
            : `No se puede eliminar a ${nombre}: tiene ${impacto.bloqueantes.length} pedidos en curso (${ids}). Primero hay que entregarlos o cancelarlos.`,
        );
        return;
      }

      const pregunta = impacto.pedidos === 0
        ? `¿Eliminar a ${nombre}? Esta acción no se puede deshacer.`
        : `Se va a eliminar a ${nombre} junto con ${impacto.pedidos === 1 ? 'su pedido' : `sus ${impacto.pedidos} pedidos`} ` +
          '(cancelados o entregados). Esta acción no se puede deshacer. ¿Confirmás?';
      if (!window.confirm(pregunta)) return;

      await deleteClient(client.id, impacto.pedidos > 0);
      navigate(volver, { replace: true, state: { notice: `Se eliminó a ${nombre}.` } });
    } catch (error) {
      console.error(error);
      setMessage('No se pudo eliminar al cliente. Intentá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  // El admin rechaza la solicitud (por ejemplo después de hablar con el cliente): la cuenta sigue como estaba
  async function handleReject() {
    if (!client) return;
    const nombre = `${client.nombre} ${client.apellido}`;
    if (!window.confirm(`¿Anular la solicitud de baja de ${nombre}? Su cuenta y sus pedidos se conservan.`)) return;
    setBusy(true);
    setMessage('');
    try {
      await cancelAccountDeletion(client.id);
      setClient(await getClientDetail(client.id));
    } catch (error) {
      console.error(error);
      setMessage('No se pudo anular la solicitud. Intentá de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  const pedidos = [...client.pedidos].sort((a, b) => b.id - a.id); // los más nuevos primero

  return (
    <div>
      <Link to={volver} className={styles.volver}>← Volver a clientes</Link>

      <header className={styles.encabezado}>
        <h1 className={styles.title}>{client.nombre} {client.apellido}</h1>
      </header>

      {client.bajaSolicitadaEn && (
        <p className={styles.solicitud} role="status">
          Este cliente pidió dar de baja su cuenta el {fecha(client.bajaSolicitadaEn)}.
          Al confirmarla se eliminan sus datos y sus pedidos. Antes de decidir podés comunicarte
          con él por correo ({client.mail}) o teléfono ({client.telefono}); si se arrepiente, podés anular la solicitud.
        </p>
      )}

      <section className={styles.card}>
        <h2 className={styles.subtitulo}>Datos</h2>
        <dl className={styles.datos}>
          <dt>DNI</dt><dd>{client.dni}</dd>
          <dt>Correo</dt><dd>{client.mail}</dd>
          <dt>Teléfono</dt><dd>{client.telefono}</dd>
          <dt>Dirección</dt><dd>{client.direccion}</dd>
        </dl>
      </section>

      <section className={styles.card}>
        <h2 className={styles.subtitulo}>Pedidos ({pedidos.length})</h2>
        {pedidos.length === 0 && <p className={styles.vacio}>Todavía no hizo pedidos.</p>}
        {pedidos.length > 0 && (
          <ul className={styles.pedidos}>
            {pedidos.map((p) => (
              <li key={p.id} className={styles.pedido}>
                <Link to={`/admin/pedidos/${p.id}`} className={styles.pedidoLink}>Pedido #{p.id}</Link>
                <span className={styles.fecha}>{fecha(p.fechaCreacion)}</span>
                <span className={styles.total}>${p.total}</span>
                <span className={`${styles.estado} ${styles[p.estado]}`}>{p.estado}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {message && <p className={styles.error} role="alert">{message}</p>}

      <div className={styles.acciones}>
        <button type="button" disabled={busy} className={`${styles.boton} ${styles.peligro}`} onClick={handleDelete}>
          {busy ? 'Procesando…' : client.bajaSolicitadaEn ? 'Confirmar baja y eliminar' : 'Eliminar cliente'}
        </button>
        {client.bajaSolicitadaEn && (
          <button type="button" disabled={busy} className={styles.boton} onClick={handleReject}>
            Anular solicitud
          </button>
        )}
      </div>
    </div>
  );
}
