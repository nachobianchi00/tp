import { Link } from 'react-router-dom';
import { useCatalog } from '../../../context/catalogContext/useCatalog';
import { productImage } from '../../../util/productImage';
import { hayStock } from '../../../util/stock';
import styles from './productCarousel.module.css';

const MAX_POR_GONDOLA = 8;

export default function ProductCarousel() {
  const { categories, products, loading } = useCatalog();

  if (loading) return null;

  // Solo las categorías principales tienen góndola propia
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
    .filter((g) => g.items.length > 0); // no mostramos góndolas vacías

  if (gondolas.length === 0) return null;

  return (
    <div className={styles.container}>
      {gondolas.map(({ categoria, items }) => (
        <section key={categoria.id} className={styles.shelf} aria-labelledby={`gondola-${categoria.id}`}>
          <div className={styles.header}>
            <h2 id={`gondola-${categoria.id}`} className={styles.title}>{categoria.nombre}</h2>
            <Link to={`/categorias?categoria=${categoria.id}`} className={styles.seeAll}>
              Ver todos
            </Link>
          </div>

          <ul className={styles.row}>
            {items.map((p) => (
              <li key={p.id} className={styles.item}>
                <Link to={`/producto/${p.id}`} className={styles.card}>
                  <img
                    src={productImage(p.nombre, p.imagenUrl)}
                    alt={p.nombre}
                    className={styles.image}
                    loading="lazy"
                  />
                  <p className={styles.name}>{p.nombre}</p>
                  <p className={styles.price}>${p.precio}</p>
                  {!hayStock(p.cantidad) && <p className={styles.noStock}>Sin stock</p>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}