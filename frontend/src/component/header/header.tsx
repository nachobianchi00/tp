import BarTop from './component/barTop';
import BarLower from './component/barLower';
import styles from './header.module.css';

export default function Header() {
  return (
    <nav className={styles.header}>
      <BarTop />
      <BarLower />
    </nav>
  );
}