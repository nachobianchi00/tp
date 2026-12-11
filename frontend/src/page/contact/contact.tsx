import styles from './contact.module.css';

// teléfono y horarios son de ejemplo
export default function Contact() {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Contacto</h1>
      <p>¿Tenés alguna consulta sobre un pedido o un producto? Escribinos o pasá por el local.</p>

      <section className={styles.section}>
        <h2 className={styles.subtitle}>Escribinos</h2>
        <p>Mail: <a href="mailto:tpdsiutn@hotmail.com">tpdsiutn@hotmail.com</a></p>
        <p>Teléfono: (0341) 555-0123</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.subtitle}>Horarios de atención</h2>
        <p>Lunes a viernes: 8 a 21 h</p>
        <p>Sábados: 8 a 14 h</p>
        <p>Domingos y feriados: cerrado</p>
      </section>

      <section className={styles.section}>
        <h2 className={styles.subtitle}>Dónde estamos</h2>
        <p>Zeballos 1341, Rosario</p>
      </section>
    </div>
  );
}
