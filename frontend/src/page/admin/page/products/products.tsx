import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { deleteProduct, getProductDeletionImpact, getProducts } from '../../../../service/product.service';
import type { ProductType } from '../../../../type/productType';
import { decideDeletion } from '../../../../util/deletion';
import { normalize } from '../../../../util/normalize';
import { productImage } from '../../../../util/productImage';
import { hayStock, textoStock } from '../../../../util/stock';
import styles from './products.module.css';

const POR_PAGINA = 15;

export default function AdminProducts() {
  const [products, setProducts] = useState<ProductType[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const notice = (location.state as { notice?: string } | null)?.notice;

  // El buscador vive en la URL (?q=leche): al volver de la edición se conserva.
  const buscado = searchParams.get('q') ?? '';
  const paginaPedida = Number(searchParams.get('pagina')) || 1;
  const search = searchParams.toString();

  useEffect(() => {
    getProducts().then(setProducts).catch(() => setLoadError(true));
  }, []);

  function setBuscado(valor: string) {
    const nuevos = new URLSearchParams(searchParams);
    if (valor) nuevos.set('q', valor);
    else nuevos.delete('q');
    nuevos.delete('pagina'); // una búsqueda nueva empieza en la primera página
    setSearchParams(nuevos, { replace: true }); // tipear no llena el historial
  }

  function setPagina(numero: number) {
    const nuevos = new URLSearchParams(searchParams);
    if (numero > 1) nuevos.set('pagina', String(numero));
    else nuevos.delete('pagina');
    setSearchParams(nuevos, { replace: true });
  }

  async function handleDelete(product: ProductType) {
    if (busy) return;
    setBusy(true);
    setMessage('');

    try {
      // Primero se pregunta al backend qué pasaría (pedidos asociados) y recién después se confirma.
      const decision = decideDeletion(
        `el producto "${product.nombre}"`,
        await getProductDeletionImpact(product.id),
        'Podés desactivarlo para que deje de ofrecerse.',
      );
      if (!decision.allowed) {
        setMessage(decision.message);
        return;
      }
      if (!window.confirm(decision.question)) return;

      await deleteProduct(product.id, decision.withOrders);
      setProducts((previous) => previous?.filter((item) => item.id !== product.id) ?? null);
    } catch {
      setMessage('No se pudo eliminar el producto.');
    } finally {
      setBusy(false);
    }
  }

  // "leche entera" encuentra "Leche Entera 1L" (sin importar mayúsculas, tildes ni orden).
  const palabras = normalize(buscado).split(' ').filter(Boolean);
  const visibles = products?.filter((p) => {
    const texto = normalize(`${p.nombre} ${p.categorias.map((c) => c.nombre).join(' ')}`);
    return palabras.every((palabra) => texto.includes(palabra));
  });

  // Se muestran de a 15; si la página pedida ya no existe (por ejemplo tras eliminar), se usa la última.
  const totalPaginas = Math.max(1, Math.ceil((visibles?.length ?? 0) / POR_PAGINA));
  const pagina = Math.min(Math.max(1, paginaPedida), totalPaginas);
  const deLaPagina = visibles?.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  return (
    <div>
      <h1 className={styles.title}>Productos</h1>

      <div className={styles.barra}>
        <label className={styles.campo}>
          Buscar producto
          <input
            type="search"
            placeholder="Nombre o categoría"
            value={buscado}
            onChange={(e) => setBuscado(e.target.value)}
          />
        </label>

        {buscado && (
          <button type="button" className={styles.limpiar} onClick={() => setBuscado('')}>
            Limpiar búsqueda
          </button>
        )}

        <Link to="/admin/productos/nuevo" state={{ search }} className={styles.agregar}>
          Agregar producto
        </Link>
      </div>

      {notice && <p className={styles.aviso} role="status">{notice}</p>}
      {message && <p className={styles.error} role="alert">{message}</p>}
      {loadError && <p className={styles.error}>No pudimos cargar los productos.</p>}
      {!loadError && !products && <p className={styles.empty}>Cargando…</p>}
      {products && products.length === 0 && <p className={styles.empty}>Todavía no hay productos.</p>}
      {products && products.length > 0 && visibles?.length === 0 && (
        <p className={styles.empty}>No hay productos para mostrar.</p>
      )}

      {deLaPagina && deLaPagina.length > 0 && (
        <ul className={styles.lista}>
          {deLaPagina.map((product) => (
            <li key={product.id} className={styles.fila}>
              <img
                className={styles.imagen}
                src={productImage(product.nombre, product.imagenUrl)}
                alt=""
                width={52}
                height={52}
              />

              <div className={styles.nombre}>
                <strong>{product.nombre}</strong>
                <span className={styles.dato}>
                  {product.categorias.map((c) => c.nombre).join(', ') || 'Sin categoría'}
                </span>
              </div>

              <span className={styles.precio}>${Number(product.precio).toFixed(2)}</span>

              <div className={styles.estados}>
                <span className={`${styles.stock} ${hayStock(product.cantidad) ? styles.conStock : styles.sinStock}`}>
                  {textoStock(product.cantidad)}
                </span>
                {!product.estado && <span className={styles.inactivo}>Inactivo</span>}
              </div>

              <div className={styles.acciones}>
                <Link
                  to={`/admin/productos/${product.id}`}
                  state={{ search }}
                  className={styles.iconButton}
                  aria-label={`Editar ${product.nombre}`}
                  title="Editar producto"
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
                  onClick={() => handleDelete(product)}
                  aria-label={`Eliminar ${product.nombre}`}
                  title="Eliminar producto"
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

      {totalPaginas > 1 && (
        <nav className={styles.paginacion} aria-label="Páginas de productos">
          <button type="button" disabled={pagina === 1} onClick={() => setPagina(pagina - 1)}>
            Anterior
          </button>
          <span>Página {pagina} de {totalPaginas}</span>
          <button type="button" disabled={pagina === totalPaginas} onClick={() => setPagina(pagina + 1)}>
            Siguiente
          </button>
        </nav>
      )}
    </div>
  );
}