import styles from './aboutUs.module.css';

export default function AboutUs() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Sobre nosotros</h1>
      <p>
        Somos un supermercado de barrio de Rosario que decidió llevar sus góndolas a internet.
        Queremos que hacer las compras te lleve unos minutos y no toda la tarde.
      </p>

      <section className={styles.section}>
        <h2 className={styles.subtitle}>Qué ofrecemos</h2>
        <p>Los mismos precios que en el local, sin recargo por comprar online.</p>
        <p>Te lo llevamos a tu casa o lo pasás a buscar por la sucursal el mismo día.</p>
        <p>Pagás en efectivo o por transferencia. Te avisamos apenas confirmamos tu pedido.</p>
      </section>

      {/* el supermercado es ficticio, es nuestro TP */}
      <section className={styles.section}>
        <h2 className={styles.subtitle}>El proyecto</h2>
        <p>
          Esta tienda es el trabajo práctico de Desarrollo de Software de la UTN Facultad Regional Rosario.
          La armamos entre:
        </p>
        <ul>
          <li>Ignacio Bianchi Paredes</li>
          <li>Ignacio Martin</li>
          <li>Lautaro Porta</li>
          <li>Leonel Gambotto</li>
        </ul>
      </section>
    </div>
  );
}
