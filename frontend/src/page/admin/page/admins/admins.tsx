import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { deleteAdmin, getAdmins, type AdminUser } from '../../../../service/admin.service';
import { useAuth } from '../../../../context/authContext/useAuth';
import { adminErrorMessage } from '../../../../util/adminError';
import { normalize } from '../../../../util/normalize';
import styles from './admins.module.css';

export default function Admins() {
  const { identity } = useAuth();
  const [admins, setAdmins] = useState<AdminUser[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const [deleted, setDeleted] = useState('');
  const [busy, setBusy] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const notice = deleted || (location.state as { notice?: string } | null)?.notice;

  // El buscador vive en la URL (?q=ana): al volver de la edición se conserva.
  const buscado = searchParams.get('q') ?? '';
  const search = searchParams.toString();

  useEffect(() => {
    getAdmins()
      .then(setAdmins)
      .catch((cause) => setLoadError(adminErrorMessage(cause, 'No pudimos cargar los administradores.')));
  }, []);

  function setBuscado(valor: string) {
    const nuevos = new URLSearchParams(searchParams);
    if (valor) nuevos.set('q', valor);
    else nuevos.delete('q');
    setSearchParams(nuevos, { replace: true }); // tipear no llena el historial
  }

  async function handleDelete(admin: AdminUser) {
    if (busy || admin.id === identity?.id) return;
    const nombre = `${admin.nombre} ${admin.apellido}`;
    if (!window.confirm(`¿Eliminar al administrador "${nombre}"? Esta acción no se puede deshacer.`)) return;

    setBusy(true);
    setMessage('');
    setDeleted('');

    try {
      await deleteAdmin(admin.id);
      setAdmins((previous) => previous?.filter((item) => item.id !== admin.id) ?? null);
      setDeleted(`Se eliminó a ${nombre}.`);
    } catch (cause) {
      setMessage(adminErrorMessage(cause, 'No se pudo eliminar el administrador.'));
    } finally {
      setBusy(false);
    }
  }

  // "ana gomez" encuentra a "Ana Gómez" (sin importar mayúsculas, tildes ni orden).
  const palabras = normalize(buscado).split(' ').filter(Boolean);
  const visibles = admins?.filter((a) => {
    const texto = normalize(`${a.nombre} ${a.apellido} ${a.mail} ${a.dni}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });

  return (
    <div>
      <h1 className={styles.title}>Administradores</h1>

      <div className={styles.barra}>
        <label className={styles.campo}>
          Buscar administrador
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

        <Link to="/admin/administradores/nuevo" state={{ search }} className={styles.agregar}>
          Agregar administrador
        </Link>
      </div>

      {notice && <p className={styles.aviso} role="status">{notice}</p>}
      {message && <p className={styles.error} role="alert">{message}</p>}
      {loadError && <p className={styles.error}>{loadError}</p>}
      {!loadError && !admins && <p className={styles.empty}>Cargando…</p>}
      {admins && admins.length === 0 && <p className={styles.empty}>Todavía no hay administradores.</p>}
      {admins && admins.length > 0 && visibles?.length === 0 && (
        <p className={styles.empty}>No hay administradores para mostrar.</p>
      )}

      {visibles && visibles.length > 0 && (
        <ul className={styles.lista}>
          {visibles.map((admin) => {
            const nombre = `${admin.nombre} ${admin.apellido}`;
            const esMiCuenta = admin.id === identity?.id;

            return (
              <li key={admin.id} className={styles.fila}>
                <div className={styles.nombre}>
                  <strong>{nombre}</strong>
                  <span className={styles.dato}>{admin.mail} · DNI {admin.dni}</span>
                  {esMiCuenta && <span className={styles.chip}>Tu cuenta</span>}
                </div>

                <div className={styles.acciones}>
                  <Link
                    to={`/admin/administradores/${admin.id}`}
                    state={{ search }}
                    className={styles.iconButton}
                    aria-label={`Editar a ${nombre}`}
                    title="Editar administrador"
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
                    disabled={busy || esMiCuenta}
                    onClick={() => handleDelete(admin)}
                    aria-label={`Eliminar a ${nombre}`}
                    title={esMiCuenta ? 'Tu cuenta actual no se elimina desde esta pantalla' : 'Eliminar administrador'}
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
            );
          })}
        </ul>
      )}
    </div>
  );
}