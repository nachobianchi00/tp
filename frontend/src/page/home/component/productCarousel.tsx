import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../../context/catalogContext/useCatalog';
import { productImage } from '../../../util/productImage';
import { hayStock } from '../../../util/stock';
import { AddToCartButton } from '../../categories/component/productGrid';
import styles from './productCarousel.module.css';

const MAX_POR_GONDOLA = 8;
// Cuántas góndolas (filas) se muestran en el inicio, para que la página no sea eterna
const MAX_GONDOLAS = 4;

export default function ProductCarousel() {
  const { categories, products, loading } = useCatalog();
  // fila de cada góndola, para moverla con las flechas
  const rows = useRef(new Map<number, HTMLUListElement>());

  if (loading) return null;

  // Desplaza la fila de la góndola de la categoría indicada, en la dirección indicada (-1: izquierda, 1: derecha)
  function scrollRow(categoryId: number, direction: -1 | 1) {
    const row = rows.current.get(categoryId);
    row?.scrollBy({ left: direction * row.clientWidth * 0.8, behavior: 'smooth' });
  }

  // Muestra las categorías principales y sus productos. Cada góndola incluye a sus subcategorías.
  const principales = categories
    .filter((c) => c.padreId === null)
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  const gondolas = principales
    .map((categoria) => {
      // Misma regla que la página de categorías: la principal incluye a sus subcategorías
      const ids = [categoria.id, ...categories.filter((c) => c.padreId === categoria.id).map((c) => c.id)];

      const items = products
        .filter((p) => p.categorias.some((c) => ids.includes(c.id)))
        // primero los que tienen stock, después alfabético
        .sort((a, b) =>
          Number(hayStock(b.cantidad)) - Number(hayStock(a.cantidad)) || a.nombre.localeCompare(b.nombre)
        )
        .slice(0, MAX_POR_GONDOLA);

      return { categoria, items };
    })
    .filter((g) => g.items.length > 0) // no mostramos góndolas vacías
    .slice(0, MAX_GONDOLAS);

  if (gondolas.length === 0) return null;

  return (
    <div className={styles.container}>
      {gondolas.map(({ categoria, items }) => (
        <section key={categoria.id} className={styles.shelf} aria-labelledby={`gondola-${categoria.id}`}>
          <div className={styles.header}>
            <h2 id={`gondola-${categoria.id}`} className={styles.title}>{categoria.nombre}</h2>
            <div className={styles.actions}>
              <Link to={`/categorias?categoria=${categoria.id}`} className={styles.seeAll}>
                Ver todos
              </Link>
              {/* flechas solo en escritorio */}
              <button type="button" className={styles.arrow} onClick={() => scrollRow(categoria.id, -1)} aria-label={`Anteriores de ${categoria.nombre}`}>‹</button>
              <button type="button" className={styles.arrow} onClick={() => scrollRow(categoria.id, 1)} aria-label={`Siguientes de ${categoria.nombre}`}>›</button>
            </div>
          </div>

          <ul
            className={styles.row}
            ref={(el) => {
              if (el) rows.current.set(categoria.id, el);
              else rows.current.delete(categoria.id);
            }}
          >
            {items.map((p) => (
              <li key={p.id} className={styles.item}>
                {/* el botón va fuera del link para que no te lleve al detalle */}
                <Link to={`/producto/${p.id}`} className={styles.card}>
                  <img
                    src={productImage(p.nombre, p.imagenUrl)}
                    alt={p.nombre}
                    className={styles.image}
                    loading="lazy"
                  />
                  <p className={styles.name}>{p.nombre}</p>
                  <p className={styles.price}>${p.precio}</p>
                </Link>
                <AddToCartButton product={p} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      {/* el resto de las categorías se ve en la página de categorías */}
      <Link to="/categorias" className={styles.seeMore}>
        Ver todas las categorías
      </Link>
    </div>
  );
}