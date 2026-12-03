import { Link } from 'react-router-dom';
import Navegator from './navegator';
import { useCart } from '../../../context/cartContext/useCart';
import { useAuth } from '../../../context/authContext/useAuth';
import styles from '../header.module.css';
import logo from '../../../asset/image/logo.webp';
import cartIcon from '../../../asset/image/icons/cart.svg';
import userIcon from '../../../asset/image/icons/user.svg';

export default function BarTop() {
  const { totalItems } = useCart();
  const { identity, checking } = useAuth();

  return (
    <div className={styles.barraSuperior}>
      <Link to="/" className={styles.logoLink}>
        <img src={logo} alt="Logo" className={styles.logo} />
      </Link>

      <Navegator />

      <div className={styles.acciones}>
        {identity?.tipo === 'admin' ? (
          <Link to="/admin" className={styles.usuarioLink}>
            {/* El viewBox replica el margen transparente del ícono de Mi cuenta. */}
            <svg
              className={styles.iconUsuario}
              width="32"
              height="32"
              viewBox="-4.1 -3.5 39 39"
              fill="none"
              stroke="#397F9F"
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="16" cy="16" r="14.8" />
              <rect x="8" y="9" width="16" height="14" rx="1.5" />
              <path d="M8 13.5H24 M14 13.5V23" />
            </svg>
            <span>Ir al panel</span>
          </Link>
        ) : (
          <>
            <Link
              to={identity ? '/mi-cuenta' : '/login'}
              state={identity ? undefined : { from: { pathname: '/mi-cuenta' } }}
              className={styles.usuarioLink}
            >
              <img src={userIcon} alt="" className={styles.iconUsuario} />
              <span>{checking || identity ? 'Mi cuenta' : 'Ingresar'}</span>
            </Link>

            <Link to="/carrito" className={styles.carritoBoton}>
              <img src={cartIcon} alt="" className={styles.iconCarrito} />
              <span className={styles.carritoTexto}>Carrito</span>
              {totalItems > 0 && <span className={styles.badge}>{totalItems}</span>}
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
