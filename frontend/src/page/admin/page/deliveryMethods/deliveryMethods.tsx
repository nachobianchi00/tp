import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  deleteDeliveryMethod,
  getDeliveryMethodDeletionImpact,
  getDeliveryMethods,
} from '../../../../service/deliveryMethod.service';
import type { DeliveryMethod } from '../../../../type/deliveryMethod';
import { decideDeletion } from '../../../../util/deletion';
import { normalize } from '../../../../util/normalize';
import styles from './deliveryMethods.module.css';

export default function AdminDeliveryMethods() {
  const [methods, setMethods] = useState<DeliveryMethod[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  // El buscador vive en la URL (?q=domicilio): al volver de la edición se conserva.
  const buscado = searchParams.get('q') ?? '';
  const search = searchParams.toString();

  useEffect(() => {
    getDeliveryMethods().then(setMethods).catch(() => setLoadError(true));
  }, []);

  function setBuscado(valor: string) {
    const nuevos = new URLSearchParams(searchParams);
    if (valor) nuevos.set('q', valor);
    else nuevos.delete('q');
    setSearchParams(nuevos, { replace: true }); // tipear no llena el historial
  }

  async function handleDelete(method: DeliveryMethod) {
    if (busy) return;
    setBusy(true);
    setMessage('');

    try {
      // Primero se pregunta al backend qué pasaría (pedidos asociados) y recién después se confirma.
      const decision = decideDeletion(
        `la forma de envío "${method.descripcion}"`,
        await getDeliveryMethodDeletionImpact(method.id),
        'Podés desactivarla para que deje de ofrecerse.',
      );
      if (!decision.allowed) {
        setMessage(decision.message);
        return;
      }
      if (!window.confirm(decision.question)) return;

      await deleteDeliveryMethod(method.id, decision.withOrders);
      setMethods((previous) => previous?.filter((item) => item.id !== method.id) ?? null);
    } catch {
      setMessage('No se pudo eliminar la forma de envío.');
    } finally {
      setBusy(false);
    }
  }

  const palabras = normalize(buscado).split(' ').filter(Boolean);
  const visibles = methods?.filter((m) => {
    const texto = normalize(m.descripcion);
    return palabras.every((palabra) => texto.includes(palabra));
  });

  return (
    <div>
      <h1 className={styles.title}>Formas de envío</h1>

      <div className={styles.barra}>
        <label className={styles.campo}>
          Buscar forma de envío
          <input
            type="search"
            placeholder="Nombre de la forma de envío"
            value={buscado}
            onChange={(e) => setBuscado(e.target.value)}
          />
        </label>

        {buscado && (
          <button type="button" className={styles.limpiar} onClick={() => setBuscado('')}>
            Limpiar búsqueda
          </button>
        )}

        <Link to="/admin/metodos-envio/nuevo" state={{ search }} className={styles.agregar}>
          Agregar forma de envío
        </Link>
      </div>

      {notice && <p className={styles.aviso} role="status">{notice}</p>}
      {message && <p className={styles.error} role="alert">{message}</p>}
      {loadError && <p className={styles.error}>No pudimos cargar las formas de envío.</p>}
      {!loadError && !methods && <p className={styles.empty}>Cargando…</p>}
      {methods && methods.length === 0 && <p className={styles.empty}>Todavía no hay formas de envío.</p>}
      {methods && methods.length > 0 && visibles?.length === 0 && (
        <p className={styles.empty}>No hay formas de envío para mostrar.</p>
      )}

      {visibles && visibles.length > 0 && (
        <ul className={styles.lista}>
          {visibles.map((method) => (
            <li key={method.id} className={styles.fila}>
              <div className={styles.nombre}>
                <strong>{method.descripcion}</strong>
                <span className={styles.dato}>
                  {method.costo === 0 ? 'Sin costo' : `$${method.costo}`}
                  {' · '}{method.tiempoEstimado || 'Sin tiempo estimado'}
                  {' · '}{method.requiereDireccion ? 'A domicilio' : 'Retiro en el local'}
                </span>
                <span className={`${styles.estado} ${method.estado ? styles.activo : styles.inactivo}`}>
                  {method.estado ? 'Activa' : 'Inactiva'}
                </span>
              </div>

              <div className={styles.acciones}>
                <Link
                  to={`/admin/metodos-envio/${method.id}`}
                  state={{ search }}
                  className={styles.iconButton}
                  aria-label={`Editar ${method.descripcion}`}
                  title="Editar forma de envío"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="m16 3 5 5-12 12H4v-5L16 3Z" />
                    <path d="m14 5 5 5" />
                  </svg>
                </Link>

                <button
                  type="button"
                  className={`${styles.iconButton} ${styles.deleteButton}`}
                  disabled={busy}
                  onClick={() => handleDelete(method)}
                  aria-label={`Eliminar ${method.descripcion}`}
                  title="Eliminar forma de envío"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3 6h18" />
                    <path d="M9 6V4h6v2" />
                    <path d="M5 6l1 14h12l1-14" />
                    <path d="M10 10v6M14 10v6" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}