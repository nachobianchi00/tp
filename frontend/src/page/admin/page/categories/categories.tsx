import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { deleteCategory, getCategories, getCategoryDeletionImpact } from '../../../../service/category.service';
import type { CategoryType } from '../../../../type/categoryType';
import { decideCategoryDeletion } from '../../../../util/deletion';
import { normalize } from '../../../../util/normalize';
import styles from './categories.module.css';

// El backend también manda los productos de cada categoría (solo se usa para contarlos).
type AdminCategory = CategoryType & { productos?: unknown[] };

function textoCantidad(cantidad: number, singular: string, plural: string) {
  return cantidad === 1 ? `1 ${singular}` : `${cantidad} ${plural}`;
}

// Principales ordenadas por nombre, cada una seguida de sus subcategorías
function ordenarPorJerarquia(categories: AdminCategory[]): AdminCategory[] {
  const porNombre = (a: AdminCategory, b: AdminCategory) => a.nombre.localeCompare(b.nombre, 'es');
  const ids = new Set(categories.map((c) => c.id));
  // Una subcategoría cuyo padre no está en la lista se trata como principal para no esconderla
  const principales = categories.filter((c) => !c.categoriaPadre || !ids.has(c.categoriaPadre)).sort(porNombre);

  return principales.flatMap((principal) => [
    principal,
    ...categories.filter((c) => c.categoriaPadre === principal.id).sort(porNombre),
  ]);
}

export default function AdminCategories() {
  const [categories, setCategories] = useState<AdminCategory[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  // El buscador vive en la URL (?q=lacteos): al volver de la edición se conserva.
  const buscado = searchParams.get('q') ?? '';
  const search = searchParams.toString();

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setLoadError(true));
  }, []);

  function setBuscado(valor: string) {
    const nuevos = new URLSearchParams(searchParams);
    if (valor) nuevos.set('q', valor);
    else nuevos.delete('q');
    setSearchParams(nuevos, { replace: true }); // tipear no llena el historial
  }

  async function handleDelete(category: AdminCategory) {
    if (busy) return;
    setBusy(true);
    setMessage('');

    try {
      // Primero se pregunta al backend si la categoría tiene subcategorías o productos.
      const decision = decideCategoryDeletion(
        `la categoría "${category.nombre}"`,
        await getCategoryDeletionImpact(category.id),
      );
      if (!decision.allowed) {
        setMessage(decision.message);
        return;
      }
      if (!window.confirm(decision.question)) return;

      await deleteCategory(category.id);
      setCategories((previous) => previous?.filter((item) => item.id !== category.id) ?? null);
    } catch {
      setMessage('No se pudo eliminar la categoría.');
    } finally {
      setBusy(false);
    }
  }

  const nombreDe = (id: number | null | undefined) => categories?.find((c) => c.id === id)?.nombre;

  // "lacteos" encuentra "Lácteos" y también las subcategorías que cuelgan de ella.
  const palabras = normalize(buscado).split(' ').filter(Boolean);
  const visibles = categories && ordenarPorJerarquia(categories).filter((c) => {
    const texto = normalize(`${c.nombre} ${nombreDe(c.categoriaPadre) ?? ''}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });

  return (
    <div>
      <h1 className={styles.title}>Categorías</h1>

      <div className={styles.barra}>
        <label className={styles.campo}>
          Buscar categoría
          <input
            type="search"
            placeholder="Nombre de la categoría"
            value={buscado}
            onChange={(e) => setBuscado(e.target.value)}
          />
        </label>

        {buscado && (
          <button type="button" className={styles.limpiar} onClick={() => setBuscado('')}>
            Limpiar búsqueda
          </button>
        )}

        <Link to="/admin/categorias/nueva" state={{ search }} className={styles.agregar}>
          Agregar categoría
        </Link>
      </div>

      {notice && <p className={styles.aviso} role="status">{notice}</p>}
      {message && <p className={styles.error} role="alert">{message}</p>}
      {loadError && <p className={styles.error}>No pudimos cargar las categorías.</p>}
      {!loadError && !categories && <p className={styles.empty}>Cargando…</p>}
      {categories && categories.length === 0 && <p className={styles.empty}>Todavía no hay categorías.</p>}
      {categories && categories.length > 0 && visibles?.length === 0 && (
        <p className={styles.empty}>No hay categorías para mostrar.</p>
      )}

      {visibles && visibles.length > 0 && (
        <ul className={styles.lista}>
          {visibles.map((category) => {
            const padre = nombreDe(category.categoriaPadre);
            const subcategorias = categories?.filter((c) => c.categoriaPadre === category.id).length ?? 0;
            const productos = category.productos?.length ?? 0;

            return (
              <li key={category.id} className={`${styles.fila} ${padre ? styles.sub : ''}`}>
                <div className={styles.nombre}>
                  <strong>{category.nombre}</strong>
                  <span className={styles.dato}>
                    {padre ? `Subcategoría de ${padre}` : 'Categoría principal'}
                    {' · '}
                    {!padre && `${textoCantidad(subcategorias, 'subcategoría', 'subcategorías')} · `}
                    {textoCantidad(productos, 'producto', 'productos')}
                  </span>
                </div>

                <div className={styles.acciones}>
                  <Link
                    to={`/admin/categorias/${category.id}`}
                    state={{ search }}
                    className={styles.iconButton}
                    aria-label={`Editar ${category.nombre}`}
                    title="Editar categoría"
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
                    onClick={() => handleDelete(category)}
                    aria-label={`Eliminar ${category.nombre}`}
                    title="Eliminar categoría"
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