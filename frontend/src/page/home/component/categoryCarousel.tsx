import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useCatalog } from '../../../context/catalogContext/useCatalog';
import CategoryIcon from './categoryIcon';
import styles from './categoryCarousel.module.css';

export default function CategoryCarousel() {
  const { categories } = useCatalog();
  // fila de tarjetas, para moverla con las flechas
  const rowRef = useRef<HTMLUListElement>(null);

  // Solo las categorías principales (las subcategorías se ven dentro de cada una)
  const principales = categories
    .filter((c) => c.padreId === null)
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  if (principales.length === 0) return null; // sin categorías (o todavía cargando) no hay nada que mostrar

  // Avanza o retrocede "una pantalla" de tarjetas.
  // En los extremos da la vuelta, como hacía el carrusel anterior.
  function scroll(direction: -1 | 1) {
    const row = rowRef.current;
    if (!row) return;
    const max = row.scrollWidth - row.clientWidth;

    if (direction === 1 && row.scrollLeft >= max - 1) {
      row.scrollTo({ left: 0, behavior: 'smooth' });
    } else if (direction === -1 && row.scrollLeft <= 1) {
      row.scrollTo({ left: max, behavior: 'smooth' });
    } else {
      row.scrollBy({ left: direction * row.clientWidth, behavior: 'smooth' });
    }
  }

  return (
    <section className={styles.section} aria-label="Categorías">
      {/* flechas solo en escritorio; en celular se desliza con el dedo */}
      <button type="button" className={styles.arrow} onClick={() => scroll(-1)} aria-label="Categorías anteriores">‹</button>

      <ul className={styles.row} ref={rowRef}>
        {principales.map((category) => (
          <li key={category.id} className={styles.item}>
            <Link to={`/categorias?categoria=${category.id}`} className={styles.card}>
              <span className={styles.iconCircle}>
                <CategoryIcon name={category.nombre} className={styles.icon} />
              </span>
              <span className={styles.title}>{category.nombre}</span>
              <span className={styles.cta}>Ver productos →</span>
            </Link>
          </li>
        ))}
      </ul>

      <button type="button" className={styles.arrow} onClick={() => scroll(1)} aria-label="Categorías siguientes">›</button>
    </section>
  );
}
