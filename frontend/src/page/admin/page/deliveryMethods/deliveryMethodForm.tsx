import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { createDeliveryMethod, getDeliveryMethods, updateDeliveryMethod } from '../../../../service/deliveryMethod.service';
import { HttpError } from '../../../../service/http';
import styles from './deliveryMethodForm.module.css';

export default function DeliveryMethodForm() {
  const { id } = useParams(); // sin id = forma de envío nueva
  const editingId = id === undefined ? null : Number(id);
  const navigate = useNavigate();
  const location = useLocation();

  // La lista manda su búsqueda (?q=...) para que "Volver" la deje como estaba.
  const search = (location.state as { search?: string } | null)?.search;
  const volver = search ? `/admin/metodos-envio?${search}` : '/admin/metodos-envio';

  // El costo se guarda como texto mientras se escribe
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState('');
  const [time, setTime] = useState('');
  const [needsAddress, setNeedsAddress] = useState(true);
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Si se está editando, busca la forma de envío en la lista (el formulario nace en estado "cargando")
  useEffect(() => {
    getDeliveryMethods()
      .then((list) => {
        if (editingId === null) return;
        const current = list.find((method) => method.id === editingId);
        if (!current) {
          setNotFound(true);
          return;
        }
        setDescription(current.descripcion);
        setCost(String(current.costo));
        setTime(current.tiempoEstimado ?? '');
        setNeedsAddress(current.requiereDireccion);
        setActive(current.estado);
      })
      .catch(() => setError('No se pudo cargar la forma de envío.'))
      .finally(() => setLoading(false));
  }, [editingId]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || saving) return;

    const costNumber = Number(cost);
    if (cost.trim() === '' || !Number.isFinite(costNumber) || costNumber < 0) {
      setError('El costo tiene que ser un número igual o mayor a 0.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const input = {
        descripcion: description.trim(),
        costo: costNumber,
        requiereDireccion: needsAddress,
        tiempoEstimado: time.trim(),
        estado: active,
      };
      const saved = editingId === null
        ? await createDeliveryMethod(input)
        : await updateDeliveryMethod(editingId, input);

      navigate(volver, {
        replace: true,
        state: { notice: editingId === null ? `Se agregó "${saved.descripcion}".` : `Se guardaron los cambios de "${saved.descripcion}".` },
      });
    } catch (cause) {
      setError(
        cause instanceof HttpError && cause.status === 400
          ? 'Revisá los datos: alguno no es válido.'
          : 'No se pudo guardar la forma de envío.',
      );
      setSaving(false);
    }
  }

  if (notFound) return <p>No encontramos esa forma de envío. <Link to={volver}>Volver a formas de envío</Link></p>;

  return (
    <div>
      <Link to={volver} className={styles.volver}>← Volver a formas de envío</Link>
      <h1 className={styles.title}>{editingId === null ? 'Agregar forma de envío' : 'Editar forma de envío'}</h1>

      {loading && <p className={styles.texto}>Cargando…</p>}

      {!loading && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div>
            <label htmlFor="delivery-description">Nombre</label>
            <input
              id="delivery-description"
              type="text"
              required
              maxLength={255}
              placeholder="Ej: Envío a domicilio"
              value={description}
              disabled={saving}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="delivery-state">Estado</label>
            <select
              id="delivery-state"
              disabled={saving}
              value={active ? 'active' : 'inactive'}
              onChange={(event) => setActive(event.target.value === 'active')}
            >
              <option value="active">Activa</option>
              <option value="inactive">Inactiva</option>
            </select>
            <span className={styles.ayuda}>Si está inactiva, los clientes no la ven al comprar.</span>
          </div>

          <div>
            <label htmlFor="delivery-cost">Costo ($)</label>
            <input
              id="delivery-cost"
              type="number"
              required
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="0"
              value={cost}
              disabled={saving}
              onChange={(event) => setCost(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="delivery-time">Tiempo estimado</label>
            <input
              id="delivery-time"
              type="text"
              required
              maxLength={255}
              placeholder="Ej: 24 a 48 hs"
              value={time}
              disabled={saving}
              onChange={(event) => setTime(event.target.value)}
            />
          </div>

          <label className={styles.check}>
            <input
              type="checkbox"
              checked={needsAddress}
              disabled={saving}
              onChange={(event) => setNeedsAddress(event.target.checked)}
            />
            Es envío a domicilio (se envía a la dirección registrada del cliente)
          </label>

          {error && <p className={styles.error} role="alert">{error}</p>}

          <div className={styles.botones}>
            <button type="submit" className={styles.guardar} disabled={saving || description.trim() === ''}>
              {saving ? 'Guardando…' : 'Guardar forma de envío'}
            </button>
            <Link to={volver} className={styles.cancelar}>Cancelar</Link>
          </div>
        </form>
      )}
    </div>
  );
}