import { useEffect, useState } from 'react';
import type { SubmitEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { createProduct, getProduct, updateProduct, uploadProductImage } from '../../../../service/product.service';
import { getCategories } from '../../../../service/category.service';
import type { CategoryType } from '../../../../type/categoryType';
import { productImage } from '../../../../util/productImage';
import styles from './productForm.module.css';

interface LocationState {
  search?: string; // búsqueda de la lista: "Volver" la deja como estaba
  notice?: string;
}

export default function ProductForm() {
  const { id } = useParams(); // sin id = producto nuevo
  const editingId = id === undefined ? null : Number(id);
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as LocationState | null;

  const volver = state?.search ? `/admin/productos?${state.search}` : '/admin/productos';

  const [categories, setCategories] = useState<CategoryType[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('');
  const [active, setActive] = useState(true);
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [photo, setPhoto] = useState<{ file: File; previewUrl: string } | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  /*
    'file' guarda el archivo elegido y 'previewUrl' es una dirección temporal
    que el navegador usa para mostrarlo; este efecto la libera cuando cambia la foto.
  */
  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.previewUrl);
  }, [photo]);

  // Carga las categorías y, si se está editando, el producto (el formulario nace en estado "cargando")
  useEffect(() => {
    Promise.all([getCategories(), editingId === null ? null : getProduct(editingId)])
      .then(([categoryList, product]) => {
        setCategories(categoryList);
        if (!product) return;
        setName(product.nombre);
        setDescription(product.descripcion);
        setPrice(String(product.precio));
        setStock(String(product.cantidad));
        setActive(product.estado);
        setCurrentImage(product.imagenUrl ?? null);

        // La categoría principal va primero, la subcategoría después.
        // Si el producto solo tiene guardada la subcategoría, la principal se deduce de ella.
        const own = categoryList.filter((category) => product.categorias.some((c) => c.id === category.id));
        const child = own.find((category) => category.categoriaPadre);
        const parent = own.find((category) => !category.categoriaPadre)
          ?? categoryList.find((category) => category.id === child?.categoriaPadre);
        setSelectedCategoryIds(
          parent ? (child ? [parent.id, child.id] : [parent.id]) : []
        );
      })
      .catch(() => (editingId === null ? setError('No se pudieron cargar las categorías.') : setNotFound(true)))
      .finally(() => setLoading(false));
  }, [editingId]);

  function handleCategoryChange(position: number, value: string) {
    if (position === 0) {
      setSelectedCategoryIds(value === '' ? [] : [Number(value)]);
      return;
    }

    setSelectedCategoryIds((previous) => {
      const firstId = previous[0];
      if (firstId === undefined) return [];
      return value === '' ? [firstId] : [firstId, Number(value)];
    });
  }

  function selectPhoto(file?: File) {
    if (!file || saving) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setPhotoError('Elegí una imagen JPG, PNG o WebP.');
      return;
    }

    setPhotoError('');
    setPhoto({ file, previewUrl: URL.createObjectURL(file) });
  }

  function clearPhoto() {
    setPhoto(null);
    setPhotoError('');
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || saving) return;

    setError('');

    if (selectedCategoryIds.length === 0 || selectedCategoryIds.length > 2) {
      setError('Seleccioná una o dos categorías.');
      return;
    }

    const parent = categories.find((category) =>
      category.id === selectedCategoryIds[0] && !category.categoriaPadre
    );

    if (!parent) {
      setError('Seleccioná una categoría principal.');
      return;
    }

    if (selectedCategoryIds.length === 2) {
      const child = categories.find((category) =>
        category.id === selectedCategoryIds[1] && category.categoriaPadre === parent.id
      );

      if (!child) {
        setError('La subcategoría debe pertenecer a la categoría seleccionada.');
        return;
      }
    }

    if (name.trim() === '' || description.trim() === '') {
      setError('Completá el nombre y la descripción.');
      return;
    }

    setSaving(true);

    try {
      const productInput = {
        name: name.trim(),
        description: description.trim(),
        price: Number(price),
        stock: Number(stock),
        active,
        categoryIds: selectedCategoryIds,
      };

      const saved = editingId === null
        ? await createProduct(productInput)
        : await updateProduct(editingId, productInput);

      // La foto es un segundo paso: si falla, el producto ya quedó guardado
      if (photo) {
        try {
          await uploadProductImage(saved.id, photo.file);
        } catch {
          navigate(`/admin/productos/${saved.id}`, {
            replace: true,
            state: { search: state?.search, notice: 'El producto se guardó, pero la foto no. Volvé a elegirla y guardá de nuevo.' },
          });
          return;
        }
      }

      navigate(volver, {
        replace: true,
        state: { notice: editingId === null ? `Se agregó "${saved.nombre}".` : `Se guardaron los cambios de "${saved.nombre}".` },
      });
    } catch {
      setError('No se pudo guardar el producto.');
    } finally {
      setSaving(false);
    }
  }

  if (notFound) return <p>No encontramos ese producto. <Link to={volver}>Volver a productos</Link></p>;

  const imagenMostrada = photo?.previewUrl ?? (currentImage ? productImage(name, currentImage) : null);

  return (
    <div>
      <Link to={volver} className={styles.volver}>← Volver a productos</Link>
      <h1 className={styles.title}>{editingId === null ? 'Agregar producto' : 'Editar producto'}</h1>

      {state?.notice && <p className={styles.aviso} role="status">{state.notice}</p>}
      {loading && <p className={styles.texto}>Cargando…</p>}

      {!loading && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div>
            <label htmlFor="product-name">Nombre</label>
            <input
              id="product-name"
              type="text"
              required
              maxLength={255}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="product-state">Estado</label>
            <select
              id="product-state"
              value={active ? 'active' : 'inactive'}
              onChange={(event) => setActive(event.target.value === 'active')}
            >
              <option value="active">Activo</option>
              <option value="inactive">Inactivo</option>
            </select>
          </div>

          <div>
            <label htmlFor="product-price">Precio</label>
            <input
              id="product-price"
              type="number"
              required
              min="0"
              step="0.01"
              value={price}
              onChange={(event) => setPrice(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="product-stock">Stock</label>
            <input
              id="product-stock"
              type="number"
              required
              min="0"
              step="1"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
            />
          </div>

          <div>
            <label htmlFor="product-category">Categoría</label>
            <select
              id="product-category"
              required
              disabled={saving}
              value={selectedCategoryIds[0] ?? ''}
              onChange={(event) => handleCategoryChange(0, event.target.value)}
            >
              <option value="">Seleccioná una categoría</option>
              {categories.filter((category) => !category.categoriaPadre).map((category) => (
                <option key={category.id} value={category.id}>{category.nombre}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="product-second-category">Subcategoría</label>
            <select
              id="product-second-category"
              disabled={saving || selectedCategoryIds.length === 0}
              value={selectedCategoryIds[1] ?? ''}
              onChange={(event) => handleCategoryChange(1, event.target.value)}
            >
              <option value="">Sin subcategoría</option>
              {categories
                .filter((category) =>
                  selectedCategoryIds.length > 0 && category.categoriaPadre === selectedCategoryIds[0]
                )
                .map((category) => (
                  <option key={category.id} value={category.id}>{category.nombre}</option>
                ))}
            </select>
          </div>

          <div className={styles.completo}>
            <label htmlFor="product-description">Descripción</label>
            <textarea
              id="product-description"
              required
              maxLength={255}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          <div className={styles.completo}>
            <label htmlFor="product-photo">Imagen</label>

            <div
              className={styles.photoZone}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                selectPhoto(event.dataTransfer.files[0]);
              }}
            >
              <input
                id="product-photo"
                className={styles.photoInput}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={imagenMostrada ? 'Cambiar foto' : 'Elegir foto'}
                disabled={saving}
                onChange={(event) => {
                  selectPhoto(event.currentTarget.files?.[0]);
                  event.currentTarget.value = '';
                }}
              />

              {imagenMostrada ? (
                <img className={styles.thumbnail} src={imagenMostrada} alt="Vista previa" width={52} height={52} />
              ) : (
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
                  stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 16V4m-5 5 5-5 5 5M4 16v4h16v-4" />
                </svg>
              )}

              <span className={styles.photoText}>
                {photo
                  ? photo.file.name
                  : currentImage
                    ? 'Imagen actual · elegí o arrastrá otra para reemplazarla'
                    : 'Elegí o arrastrá una imagen'}
              </span>

              {photo && (
                <button
                  type="button"
                  className={styles.removePhoto}
                  aria-label="Quitar foto"
                  title="Quitar foto"
                  disabled={saving}
                  onClick={clearPhoto}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                    strokeLinecap="round" aria-hidden="true">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              )}
            </div>

            {photoError && <p className={styles.error} role="alert">{photoError}</p>}
          </div>

          {categories.length === 0 && (
            <p className={`${styles.texto} ${styles.completo}`}>
              Primero creá una categoría para poder agregar productos.
            </p>
          )}

          {error && <p className={`${styles.error} ${styles.completo}`} role="alert">{error}</p>}

          <div className={`${styles.botones} ${styles.completo}`}>
            <button
              type="submit"
              className={styles.guardar}
              disabled={saving || selectedCategoryIds.length === 0}
            >
              {saving ? 'Guardando…' : 'Guardar producto'}
            </button>

            <Link to={volver} className={styles.cancelar}>Cancelar</Link>
          </div>
        </form>
      )}
    </div>
  );
}
