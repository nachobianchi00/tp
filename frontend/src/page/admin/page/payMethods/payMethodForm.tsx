import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { createPayMethod, getPayMethods, updatePayMethod } from '../../../../service/payMethod.service';
import styles from './payMethodForm.module.css';

export default function PayMethodForm() {
  const { id } = useParams(); // sin id = método nuevo
  const editingId = id === undefined ? null : Number(id);
  const navigate = useNavigate();
  const location = useLocation();

  // La lista manda su búsqueda (?q=...) para que "Volver" la deje como estaba.
  const search = (location.state as { search?: string } | null)?.search;
  const volver = search ? `/admin/metodos-pago?${search}` : '/admin/metodos-pago';

  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Si se está editando, busca el método en la lista (el formulario nace en estado "cargando")
  useEffect(() => {
    getPayMethods()
      .then((list) => {
        if (editingId === null) return;
        const current = list.find((method) => method.id === editingId);
        if (!current) {
          setNotFound(true);
          return;
        }
        setDescription(current.descripcion);
        setActive(current.estado);
      })
      .catch(() => setError('No se pudo cargar el método de pago.'))
      .finally(() => setLoading(false));
  }, [editingId]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || saving || description.trim() === '') return;

    setSaving(true);
    setError('');

    try {
      const saved = editingId === null
        ? await createPayMethod(description.trim(), active)
        : await updatePayMethod(editingId, description.trim(), active);

      navigate(volver, {
        replace: true,
        state: { notice: editingId === null ? `Se agregó "${saved.descripcion}".` : `Se guardaron los cambios de "${saved.descripcion}".` },
      });
    } catch {
      setError('No se pudo guardar el método de pago.');
      setSaving(false);
    }
  }

  if (notFound) return <p>No encontramos ese método de pago. <Link to={volver}>Volver a métodos de pago</Link></p>;

  return (
    <div>
      <Link to={volver} className={styles.volver}>← Volver a métodos de pago</Link>
      <h1 className={styles.title}>{editingId === null ? 'Agregar método de pago' : 'Editar método de pago'}</h1>

      {loading && <p className={styles.texto}>Cargando…</p>}

      {!loading && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div>
            <label htmlFor="pay-description">Nombre</label>
            <input
              id="pay-description"
              type="text"
              required
              maxLength={255}
              value={description}
              disabled={saving}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="pay-state">Estado</label>
            <select
              id="pay-state"
              disabled={saving}
              value={active ? 'active' : 'inactive'}
              onChange={(event) => setActive(event.target.value === 'active')}
            >
              <option value="active">Activo</option>
              <option value="inactive">Inactivo</option>
            </select>
            <span className={styles.ayuda}>Si está inactivo, los clientes no lo ven al pagar.</span>
          </div>

          {error && <p className={styles.error} role="alert">{error}</p>}

          <div className={styles.botones}>
            <button type="submit" className={styles.guardar} disabled={saving || description.trim() === ''}>
              {saving ? 'Guardando…' : 'Guardar método de pago'}
            </button>
            <Link to={volver} className={styles.cancelar}>Cancelar</Link>
          </div>
        </form>
      )}
    </div>
  );
}