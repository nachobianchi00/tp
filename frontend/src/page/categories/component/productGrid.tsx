import { Link } from 'react-router-dom';
import { useCart } from '../../../context/cartContext/useCart';
import { productImage } from '../../../util/productImage';
import { hayStock } from '../../../util/stock';
import type { ProductType } from '../../../type/productType';
import styles from './productGrid.module.css';

interface ProductGridProps {
  products: ProductType[];
  emptyMessage: string;
}

// Botón "Agregar": si el producto ya está en el carrito pasa a ser el selector (- cantidad +)
// se exporta porque también lo usa el carrusel del home
export function AddToCartButton({ product }: { product: ProductType }) {
  const { items, addToCart, updateQuantity, removeFromCart } = useCart();
  const quantityInCart = items.find((item) => item.product.id === product.id)?.quantity ?? 0;

  if (!hayStock(product.cantidad)) {
    return <button type="button" className={styles.addButton} disabled>Sin stock</button>;
  }

  if (quantityInCart === 0) {
    return (
      <button type="button" className={styles.addButton} onClick={() => addToCart(product, 1)}>
        Agregar
      </button>
    );
  }

  function handleDecrease() {
    // con 1 unidad, restar lo saca del carrito
    if (quantityInCart === 1) removeFromCart(product.id);
    else updateQuantity(product.id, quantityInCart - 1);
  }

  return (
    <div className={styles.quantitySelector}>
      <button
        type="button"
        onClick={handleDecrease}
        className={styles.quantityButton}
        aria-label={`Quitar una unidad de ${product.nombre}`}
      >
        −
      </button>
      <span className={styles.quantity} aria-live="polite">{quantityInCart}</span>
      <button
        type="button"
        onClick={() => updateQuantity(product.id, quantityInCart + 1)}
        className={styles.quantityButton}
        disabled={quantityInCart >= product.cantidad}
        aria-label={`Agregar una unidad de ${product.nombre}`}
      >
        +
      </button>
    </div>
  );
}

export default function ProductGrid({ products, emptyMessage }: ProductGridProps) {
  if (products.length === 0) {
    return <p className={styles.vacio}>{emptyMessage}</p>;
  }

  return (
    <div className={styles.grid}>
      {products.map((p) => (
        // el botón va fuera del link para que no te lleve al detalle
        <article key={p.id} className={styles.card}>
          <Link to={`/producto/${p.id}`} className={styles.info}>
            <img src={productImage(p.nombre, p.imagenUrl)} alt={p.nombre} className={styles.imagen} />
            <p className={styles.nombre}>{p.nombre}</p>
            <p className={styles.precio}>${p.precio}</p>
          </Link>
          <p className={styles.stock}>{p.cantidad === 0 ? 'Sin stock' : `Stock: ${p.cantidad}`}</p>
          <AddToCartButton product={p} />
        </article>
      ))}
    </div>
  );
}
