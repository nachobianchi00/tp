import { useLocation } from 'react-router-dom';
import BarTop from './component/barTop';
import BarLower from './component/barLower';
import styles from './header.module.css';

// en estas páginas el header no queda fijo
const NON_STICKY_PAGES = ['/carrito', '/login', '/registro'];

export default function Header() {
  const { pathname } = useLocation();
  const isSticky = !NON_STICKY_PAGES.includes(pathname);

  return (
    <nav className={isSticky ? `${styles.header} ${styles.sticky}` : styles.header}>
      <BarTop />
      <BarLower />
    </nav>
  );
}