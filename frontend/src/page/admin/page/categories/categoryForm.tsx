import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { createCategory, getCategories, updateCategory } from '../../../../service/category.service';
import { HttpError } from '../../../../service/http';
import type { CategoryType } from '../../../../type/categoryType';
import styles from './categoryForm.module.css';

export default function CategoryForm() {
  const { id } = useParams(); // sin id = categoría nueva
  const editingId = id === undefined ? null : Number(id);
  const navigate = useNavigate();
  const location = useLocation();

  // La lista manda su búsqueda (?q=...) para que "Volver" la deje como estaba.
  const search = (location.state as { search?: string } | null)?.search;
  const volver = search ? `/admin/categorias?${search}` : '/admin/categorias';

  const [categories, setCategories] = useState<CategoryType[]>([]);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Carga las categorías (el formulario nace en estado "cargando")
  useEffect(() => {
    getCategories()
      .then((list) => {
        setCategories(list);
        if (editingId === null) return;
        const current = list.find((category) => category.id === editingId);
        if (!current) {
          setNotFound(true);
          return;
        }
        setName(current.nombre);
        setParentId(current.categoriaPadre ?? null);
      })
      .catch(() => setError('No se pudieron cargar las categorías.'))
      .finally(() => setLoading(false));
  }, [editingId]);

  // Si ya tiene subcategorías no puede pasar a ser subcategoría (solo hay dos niveles)
  const hasChildren = editingId !== null && categories.some((category) => category.categoriaPadre === editingId);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || saving || name.trim() === '') return;

    setSaving(true);
    setError('');

    try {
      const saved = editingId === null
        ? await createCategory(name.trim(), parentId)
        : await updateCategory(editingId, name.trim(), parentId);

      navigate(volver, {
        replace: true,
        state: { notice: editingId === null ? `Se agregó "${saved.nombre}".` : `Se guardaron los cambios de "${saved.nombre}".` },
      });
    } catch (e) {
      setError(
        e instanceof HttpError && e.status === 409
          ? 'Ya existe una categoría con ese nombre.'
          : 'No se pudo guardar la categoría.',
      );
      setSaving(false);
    }
  }

  if (notFound) return <p>No encontramos esa categoría. <Link to={volver}>Volver a categorías</Link></p>;

  return (
    <div>
      <Link to={volver} className={styles.volver}>← Volver a categorías</Link>
      <h1 className={styles.title}>{editingId === null ? 'Agregar categoría' : 'Editar categoría'}</h1>

      {loading && <p className={styles.texto}>Cargando…</p>}

      {!loading && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div>
            <label htmlFor="category-name">Nombre</label>
            <input
              id="category-name"
              type="text"
              required
              maxLength={255}
              value={name}
              disabled={saving}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="category-parent">Categoría padre</label>
            <select
              id="category-parent"
              value={parentId ?? ''}
              disabled={saving || hasChildren}
              onChange={(event) => setParentId(event.target.value === '' ? null : Number(event.target.value))}
            >
              <option value="">Ninguna (categoría principal)</option>
              {categories
                .filter((category) => !category.categoriaPadre && category.id !== editingId)
                .map((category) => (
                  <option key={category.id} value={category.id}>{category.nombre}</option>
                ))}
            </select>
            {hasChildren && (
              <span className={styles.ayuda}>
                Tiene subcategorías, por eso no puede ser subcategoría de otra.
              </span>
            )}
          </div>

          {error && <p className={styles.error} role="alert">{error}</p>}

          <div className={styles.botones}>
            <button type="submit" className={styles.guardar} disabled={saving || name.trim() === ''}>
              {saving ? 'Guardando…' : 'Guardar categoría'}
            </button>
            <Link to={volver} className={styles.cancelar}>Cancelar</Link>
          </div>
        </form>
      )}
    </div>
  );
}