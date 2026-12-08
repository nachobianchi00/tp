import { useEffect, useState } from 'react';
import { decideDeletion } from '../../../../util/deletion';
import type { FormEvent } from 'react';
import {
  createDeliveryMethod,
  deleteDeliveryMethod,
  getDeliveryMethodDeletionImpact,
  getDeliveryMethods,
  updateDeliveryMethod,
} from '../../../../service/deliveryMethod.service';
import { HttpError } from '../../../../service/http';
import type { DeliveryMethod } from '../../../../type/deliveryMethod';
import styles from './deliveryMethods.module.css';

export default function AdminDeliveryMethods() {
  const [methods, setMethods] = useState<DeliveryMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Campos del formulario (el costo se guarda como texto mientras se escribe)
  const [description, setDescription] = useState('');
  const [cost, setCost] = useState('');
  const [time, setTime] = useState('');
  const [needsAddress, setNeedsAddress] = useState(true);
  const [active, setActive] = useState(true);

  useEffect(() => {
    getDeliveryMethods()
      .then(setMethods)
      .catch(() => setError('No se pudieron cargar las formas de envío.'))
      .finally(() => setLoading(false));
  }, []);

  function resetForm() {
    setEditingId(null);
    setDescription('');
    setCost('');
    setTime('');
    setNeedsAddress(true);
    setActive(true);
    setError('');
  }

  function handleEdit(method: DeliveryMethod) {
    setEditingId(method.id);
    setDescription(method.descripcion);
    setCost(String(method.costo));
    setTime(method.tiempoEstimado ?? '');
    setNeedsAddress(method.requiereDireccion);
    setActive(method.estado);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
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

      setMethods((previous) =>
        editingId === null
          ? [...previous, saved]
          : previous.map((method) => (method.id === saved.id ? saved : method)),
      );
      resetForm();
    } catch (cause) {
      setError(
        cause instanceof HttpError && cause.status === 400
          ? 'Revisá los datos: alguno no es válido.'
          : 'No se pudo guardar la forma de envío.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(method: DeliveryMethod) {
    if (saving) return;

    setSaving(true);
    setError('');
    try {
      // Primero se pregunta al backend qué pasaría (pedidos asociados) y recién después se confirma.
      const decision = decideDeletion(
        `la forma de envío "${method.descripcion}"`,
        await getDeliveryMethodDeletionImpact(method.id),
        'Podés desactivarla para que deje de ofrecerse.',
      );
      if (!decision.allowed) {
        setError(decision.message);
        return;
      }
      if (!window.confirm(decision.question)) return;

      await deleteDeliveryMethod(method.id, decision.withOrders);
      setMethods((previous) => previous.filter((item) => item.id !== method.id));
      if (editingId === method.id) resetForm();
    } catch {
      setError('No se pudo eliminar la forma de envío.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <h1 className={styles.title}>Formas de envío</h1>
      <p className={styles.intro}>Administrá cómo pueden recibir sus pedidos los clientes.</p>

      <form className={styles.form} onSubmit={handleSubmit}>
        <h2 className={styles.formTitle}>
          {editingId === null ? 'Nueva forma de envío' : 'Editar forma de envío'}
        </h2>

        <div className={styles.fields}>
          <label className={styles.field}>
            Nombre
            <input
              type="text"
              required
              maxLength={255}
              placeholder="Ej: Envío a domicilio"
              value={description}
              disabled={saving}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            Costo ($)
            <input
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
          </label>

          <label className={styles.field}>
            Tiempo estimado
            <input
              type="text"
              required
              maxLength={255}
              placeholder="Ej: 24 a 48 hs"
              value={time}
              disabled={saving}
              onChange={(event) => setTime(event.target.value)}
            />
          </label>

          <label className={styles.field}>
            Estado
            <select
              value={active ? 'active' : 'inactive'}
              disabled={saving}
              onChange={(event) => setActive(event.target.value === 'active')}
            >
              <option value="active">Activa</option>
              <option value="inactive">Inactiva</option>
            </select>
          </label>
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

        <div className={styles.formActions}>
          <button type="submit" className={styles.primary} disabled={loading || saving}>
            {saving ? 'Guardando…' : 'Guardar forma de envío'}
          </button>
          {editingId !== null && (
            <button type="button" className={styles.secondary} disabled={saving} onClick={resetForm}>
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading && <p className={styles.empty}>Cargando…</p>}
      {!loading && methods.length === 0 && <p className={styles.empty}>Todavía no hay formas de envío.</p>}

      <ul className={styles.list}>
        {methods.map((method) => (
          <li key={method.id} className={styles.row}>
            <div className={styles.info}>
              <strong>{method.descripcion}</strong>
              <span className={styles.detail}>
                {method.costo === 0 ? 'Sin costo' : `$${method.costo}`}
                {' · '}{method.tiempoEstimado || 'Sin tiempo estimado'}
                {' · '}{method.requiereDireccion ? 'A domicilio' : 'Retiro en el local'}
              </span>
            </div>

            <span className={`${styles.badge} ${method.estado ? styles.active : styles.inactive}`}>
              {method.estado ? 'Activa' : 'Inactiva'}
            </span>

            <div className={styles.actions}>
              <button
                type="button"
                className={styles.iconButton}
                disabled={saving}
                onClick={() => handleEdit(method)}
                aria-label={`Editar ${method.descripcion}`}
              >
                <svg
                  viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="m16 3 5 5-12 12H4v-5L16 3Z" />
                  <path d="m14 5 5 5" />
                </svg>
              </button>

              <button
                type="button"
                className={`${styles.iconButton} ${styles.deleteButton}`}
                disabled={saving}
                onClick={() => handleDelete(method)}
                aria-label={`Eliminar ${method.descripcion}`}
              >
                <svg
                  viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 6h18" />
                  <path d="M9 6V4h6v2" />
                  <path d="M5 6l1 14h12l1-14" />
                  <path d="M10 10v6M14 10v6" />
                </svg>
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}