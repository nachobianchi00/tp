import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { getAllClients } from '../../../../service/client.service';
import type { AdminClient } from '../../../../type/clientType';
import { normalize } from '../../../../util/normalize';
import styles from './clients.module.css';

const EN_CURSO = ['pendiente', 'confirmado'];

function enCurso(client: AdminClient) {
  return client.pedidos.filter((p) => EN_CURSO.includes(p.estado)).length;
}

function fecha(iso: string) {
  return new Date(iso).toLocaleDateString('es-AR');
}

function textoPedidos(cantidad: number) {
  return cantidad === 1 ? '1 pedido' : `${cantidad} pedidos`;
}

interface FilaProps {
  client: AdminClient;
  search: string; // filtros actuales: el detalle los usa para volver a la misma lista
}

// Una tarjeta de cliente; la usan las dos listas de la pantalla
function Fila({ client, search }: FilaProps) {
  const pendientes = enCurso(client);
  return (
    <li className={styles.fila}>
      <div className={styles.nombre}>
        <strong>{client.nombre} {client.apellido}</strong>
        <span className={styles.dato}>{client.mail}</span>
      </div>
      <div className={styles.info}>
        <span className={styles.dato}>DNI {client.dni}</span>
        <span className={styles.dato}>
          {textoPedidos(client.pedidos.length)}
          {pendientes > 0 && ` · ${pendientes} en curso`}
        </span>
        {client.bajaSolicitadaEn && (
          <span className={styles.chip}>Baja solicitada el {fecha(client.bajaSolicitadaEn)}</span>
        )}
      </div>
      <Link to={`/admin/clientes/${client.id}`} state={{ search }} className={styles.gestionar}>
        Gestionar
      </Link>
    </li>
  );
}

export default function AdminClients() {
  const [clients, setClients] = useState<AdminClient[] | null>(null);
  const [error, setError] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  // El buscador vive en la URL (?q=ana): al volver de un detalle se conserva.
  const buscado = searchParams.get('q') ?? '';

  useEffect(() => {
    getAllClients().then(setClients).catch(() => setError(true));
  }, []);

  function setBuscado(valor: string) {
    const nuevos = new URLSearchParams(searchParams);
    if (valor) nuevos.set('q', valor);
    else nuevos.delete('q');
    setSearchParams(nuevos, { replace: true }); // tipear no llena el historial
  }

  // Las solicitudes más viejas primero: son las que llevan más tiempo esperando
  const solicitudes = clients
    ?.filter((c) => c.bajaSolicitadaEn)
    .sort((a, b) => new Date(a.bajaSolicitadaEn!).getTime() - new Date(b.bajaSolicitadaEn!).getTime());

  // "ana gomez" encuentra a "Ana Gómez" (sin importar mayúsculas, tildes ni orden).
  const palabras = normalize(buscado).split(' ').filter(Boolean);
  const visibles = clients?.filter((c) => {
    const texto = normalize(`${c.nombre} ${c.apellido} ${c.mail} ${c.dni}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });

  const search = searchParams.toString();

  return (
    <div>
      <h1 className={styles.title}>Clientes</h1>

      {notice && <p className={styles.aviso} role="status">{notice}</p>}
      {error && <p className={styles.error}>No pudimos cargar los clientes.</p>}
      {!error && !clients && <p className={styles.empty}>Cargando…</p>}

      {/* Solo aparece si hay solicitudes */}
      {solicitudes && solicitudes.length > 0 && (
        <section className={styles.seccion}>
          <h2 className={styles.subtitulo}>Solicitudes de baja ({solicitudes.length})</h2>
          <ul className={styles.lista}>
            {solicitudes.map((c) => <Fila key={c.id} client={c} search={search} />)}
          </ul>
        </section>
      )}

      {clients && (
        <section className={styles.seccion}>
          <h2 className={styles.subtitulo}>Todos los clientes ({clients.length})</h2>

          <div className={styles.filtros}>
            <label className={styles.campo}>
              Buscar cliente
              <input
                type="search"
                placeholder="Nombre, apellido, correo o DNI"
                value={buscado}
                onChange={(e) => setBuscado(e.target.value)}
              />
            </label>
            {buscado && (
              <button type="button" className={styles.limpiar} onClick={() => setBuscado('')}>
                Limpiar búsqueda
              </button>
            )}
          </div>

          {visibles && visibles.length === 0 && <p className={styles.empty}>No hay clientes para mostrar.</p>}
          {visibles && visibles.length > 0 && (
            <ul className={styles.lista}>
              {visibles.map((c) => <Fila key={c.id} client={c} search={search} />)}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
