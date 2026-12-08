import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { deletePayMethod, getPayMethodDeletionImpact, getPayMethods } from '../../../../service/payMethod.service';
import type { PayMethod } from '../../../../type/payMethod';
import { decideDeletion } from '../../../../util/deletion';
import { normalize } from '../../../../util/normalize';
import styles from './payMethods.module.css';

export default function AdminPayMethods() {
  const [methods, setMethods] = useState<PayMethod[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  // El buscador vive en la URL (?q=efectivo): al volver de la edición se conserva.
  const buscado = searchParams.get('q') ?? '';
  const search = searchParams.toString();

  useEffect(() => {
    getPayMethods().then(setMethods).catch(() => setLoadError(true));
  }, []);

  function setBuscado(valor: string) {
    const nuevos = new URLSearchParams(searchParams);
    if (valor) nuevos.set('q', valor);
    else nuevos.delete('q');
    setSearchParams(nuevos, { replace: true }); // tipear no llena el historial
  }

  async function handleDelete(method: PayMethod) {
    if (busy) return;
    setBusy(true);
    setMessage('');

    try {
      // Primero se pregunta al backend qué pasaría (pedidos asociados) y recién después se confirma.
      const decision = decideDeletion(
        `el método de pago "${method.descripcion}"`,
        await getPayMethodDeletionImpact(method.id),
        'Podés desactivarlo para que deje de ofrecerse.',
      );
      if (!decision.allowed) {
        setMessage(decision.message);
        return;
      }
      if (!window.confirm(decision.question)) return;

      await deletePayMethod(method.id, decision.withOrders);
      setMethods((previous) => previous?.filter((item) => item.id !== method.id) ?? null);
    } catch {
      setMessage('No se pudo eliminar el método de pago.');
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
      <h1 className={styles.title}>Métodos de pago</h1>

      <div className={styles.barra}>
        <label className={styles.campo}>
          Buscar método de pago
          <input
            type="search"
            placeholder="Nombre del método"
            value={buscado}
            onChange={(e) => setBuscado(e.target.value)}
          />
        </label>

        {buscado && (
          <button type="button" className={styles.limpiar} onClick={() => setBuscado('')}>
            Limpiar búsqueda
          </button>
        )}

        <Link to="/admin/metodos-pago/nuevo" state={{ search }} className={styles.agregar}>
          Agregar método de pago
        </Link>
      </div>

      {notice && <p className={styles.aviso} role="status">{notice}</p>}
      {message && <p className={styles.error} role="alert">{message}</p>}
      {loadError && <p className={styles.error}>No pudimos cargar los métodos de pago.</p>}
      {!loadError && !methods && <p className={styles.empty}>Cargando…</p>}
      {methods && methods.length === 0 && <p className={styles.empty}>Todavía no hay métodos de pago.</p>}
      {methods && methods.length > 0 && visibles?.length === 0 && (
        <p className={styles.empty}>No hay métodos de pago para mostrar.</p>
      )}

      {visibles && visibles.length > 0 && (
        <ul className={styles.lista}>
          {visibles.map((method) => (
            <li key={method.id} className={styles.fila}>
              <div className={styles.nombre}>
                <strong>{method.descripcion}</strong>
                <span className={`${styles.estado} ${method.estado ? styles.activo : styles.inactivo}`}>
                  {method.estado ? 'Activo' : 'Inactivo'}
                </span>
              </div>

              <div className={styles.acciones}>
                <Link
                  to={`/admin/metodos-pago/${method.id}`}
                  state={{ search }}
                  className={styles.iconButton}
                  aria-label={`Editar ${method.descripcion}`}
                  title="Editar método de pago"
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
                  title="Eliminar método de pago"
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