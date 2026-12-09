import { useEffect, useState } from 'react';
import { useAuth } from '../../../context/authContext/useAuth';
import { useCatalog } from '../../../context/catalogContext/useCatalog';
import { getClient } from '../../../service/client.service';
import type { DeliveryData } from '../../../type/deliveryData';
import type { DeliveryMethod } from '../../../type/deliveryMethod';
import styles from './delivery.module.css';

interface EntregaProps {
  entregaData: DeliveryData;
  onChange: (data: DeliveryData) => void;
}

export default function Entrega({ entregaData, onChange }: EntregaProps) {
  const { deliveryMethods } = useCatalog();
  const { identity } = useAuth();
  const [direccion, setDireccion] = useState('');

  useEffect(() => {
    if (identity) getClient(identity.id).then((c) => setDireccion(c.direccion)).catch(() => {});
  }, [identity]);

  function handleSelectMetodo(metodo: DeliveryMethod) {
    onChange({ ...entregaData, metodoEnvio: metodo, domicilioEnvio: entregaData.domicilioEnvio || direccion });
  }

  function handleDomicilioChange(value: string) {
    onChange({ ...entregaData, domicilioEnvio: value });
  }

  function handleObservacionChange(value: string) {
    onChange({ ...entregaData, observacion: value });
  }

  return (
    <section className={styles.container}>
      <h2 className={styles.titulo}>Entrega</h2>

      <div className={styles.opciones}>
        {deliveryMethods.map((metodo) => (
          <button
            key={metodo.id}
            onClick={() => handleSelectMetodo(metodo)}
            className={
              entregaData.metodoEnvio?.id === metodo.id
                ? `${styles.opcionBoton} ${styles.opcionSeleccionada}`
                : styles.opcionBoton
            }
          >
            {metodo.descripcion}
          </button>
        ))}
      </div>

      {entregaData.metodoEnvio?.requiereDireccion && (
        <>
          <p className={styles.envioInfo}>Tiempo estimado: {entregaData.metodoEnvio.tiempoEstimado}</p>
          <div className={styles.direccionBox}>
            <label className={styles.direccionLabel} htmlFor="domicilio">Se enviará a:</label>
            <input
              id="domicilio"
              className={styles.observacionInput}
              value={entregaData.domicilioEnvio}
              onChange={(e) => handleDomicilioChange(e.target.value)}
              placeholder="Calle, número, ciudad"
            />
          </div>
        </>
      )}

      {entregaData.metodoEnvio && !entregaData.metodoEnvio.requiereDireccion && (
        <p className={styles.retiroInfo}>
          Tiempo estimado: {entregaData.metodoEnvio.tiempoEstimado}
        </p>
      )}

      {entregaData.metodoEnvio && (
        <div className={styles.observacionBox}>
          <label className={styles.observacionLabel} htmlFor="observacion">
            Observaciones (opcional)
          </label>
          <textarea
            id="observacion"
            className={styles.observacionInput}
            value={entregaData.observacion}
            onChange={(e) => handleObservacionChange(e.target.value)}
            placeholder="Ej: tocar timbre, horario preferido, etc."
          />
        </div>
      )}
    </section>
  );
}