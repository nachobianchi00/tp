import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { createAdmin, getAdmins, updateAdmin } from '../../../../service/admin.service';
import { adminErrorMessage } from '../../../../util/adminError';
import styles from './adminForm.module.css';

export default function AdminForm() {
  const { id } = useParams(); // sin id = administrador nuevo
  const editingId = id === undefined ? null : Number(id);
  const navigate = useNavigate();
  const location = useLocation();

  // La lista manda su búsqueda (?q=...) para que "Volver" la deje como estaba.
  const search = (location.state as { search?: string } | null)?.search;
  const volver = search ? `/admin/administradores?${search}` : '/admin/administradores';

  const [name, setName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dni, setDni] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Si se está editando, busca al administrador en la lista (el formulario nace en estado "cargando")
  useEffect(() => {
    getAdmins()
      .then((list) => {
        if (editingId === null) return;
        const current = list.find((admin) => admin.id === editingId);
        if (!current) {
          setNotFound(true);
          return;
        }
        setName(current.nombre);
        setLastName(current.apellido);
        setDni(String(current.dni));
        setEmail(current.mail);
      })
      .catch((cause) => setError(adminErrorMessage(cause, 'No se pudo cargar el administrador.')))
      .finally(() => setLoading(false));
  }, [editingId]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || saving) return;

    setError('');

    if (name.trim() === '' || lastName.trim() === '' || email.trim() === '') {
      setError('Completá nombre, apellido y correo.');
      return;
    }

    const dniNumber = Number(dni);
    if (!Number.isSafeInteger(dniNumber) || dniNumber <= 0) {
      setError('El DNI debe ser un número entero positivo.');
      return;
    }

    if (editingId === null && password.trim() === '') {
      setError('Ingresá una contraseña para el nuevo administrador.');
      return;
    }

    const adminInput = {
      name: name.trim(),
      lastName: lastName.trim(),
      dni: dniNumber,
      email: email.trim().toLowerCase(),
    };
    const newPassword = password.trim();

    setSaving(true);

    try {
      const saved = editingId === null
        ? await createAdmin(adminInput, newPassword)
        : await updateAdmin(editingId, adminInput, newPassword || undefined);

      const nombre = `${saved.nombre} ${saved.apellido}`;
      navigate(volver, {
        replace: true,
        state: { notice: editingId === null ? `Se agregó a ${nombre}.` : `Se guardaron los cambios de ${nombre}.` },
      });
    } catch (cause) {
      setError(adminErrorMessage(cause, 'No se pudo guardar el administrador. Revisá los datos.'));
      setSaving(false);
    }
  }

  if (notFound) return <p>No encontramos a ese administrador. <Link to={volver}>Volver a administradores</Link></p>;

  return (
    <div>
      <Link to={volver} className={styles.volver}>← Volver a administradores</Link>
      <h1 className={styles.title}>{editingId === null ? 'Agregar administrador' : 'Editar administrador'}</h1>

      {loading && <p className={styles.texto}>Cargando…</p>}

      {!loading && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div>
            <label htmlFor="admin-name">Nombre</label>
            <input
              id="admin-name" type="text" required maxLength={255}
              disabled={saving} value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="admin-last-name">Apellido</label>
            <input
              id="admin-last-name" type="text" required maxLength={255}
              disabled={saving} value={lastName}
              onChange={(event) => setLastName(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="admin-dni">DNI</label>
            <input
              id="admin-dni" type="number" required min="1" step="1"
              disabled={saving} value={dni}
              onChange={(event) => setDni(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="admin-email">Correo electrónico</label>
            <input
              id="admin-email" type="email" required maxLength={255}
              disabled={saving} value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="admin-password">
              {editingId === null ? 'Contraseña' : 'Nueva contraseña (opcional)'}
            </label>
            <input
              id="admin-password" type="password" autoComplete="new-password"
              required={editingId === null} disabled={saving}
              value={password}
              placeholder={editingId === null ? '' : 'Dejá vacío para conservar la actual'}
              onChange={(event) => setPassword(event.target.value)}
            />
          </div>

          {error && <p className={styles.error} role="alert">{error}</p>}

          <div className={styles.botones}>
            <button type="submit" className={styles.guardar} disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar administrador'}
            </button>
            <Link to={volver} className={styles.cancelar}>Cancelar</Link>
          </div>
        </form>
      )}
    </div>
  );
}