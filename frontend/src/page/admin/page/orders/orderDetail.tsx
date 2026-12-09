import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useCatalog } from '../../../../context/catalogContext/useCatalog';
import { HttpError } from '../../../../service/http';
import { addOrderDetail, changeOrderState, deleteOrder, getOrder, removeOrderDetail, updateOrderDetail, } from '../../../../service/order.service';
import type { OrderAction } from '../../../../service/order.service';
import type { PedidoEstado, PedidoType } from '../../../../type/pedidoType';
import styles from './orderDetail.module.css';

interface ActionConfig {
  texto: string;
  pregunta: string;
  peligro?: boolean;
}

const ACCIONES: Record<OrderAction, ActionConfig> = {
  confirmar: { texto: 'Confirmar pedido', pregunta: '¿Confirmar el pedido? Se descuenta el stock de los productos.' },
  entregar: { texto: 'Marcar como entregado', pregunta: '¿Marcar el pedido como entregado?' },
  cancelar: { texto: 'Cancelar pedido', pregunta: '¿Cancelar el pedido? Si estaba confirmado, se devuelve el stock.', peligro: true },
};

// Qué acciones se ofrecen según el estado actual (el backend vuelve a validarlas).
const ACCIONES_POR_ESTADO: Record<PedidoEstado, OrderAction[]> = {
  pendiente: ['confirmar', 'cancelar'],
  confirmado: ['entregar', 'cancelar'],
  entregado: [],
  cancelado: [],
};

// Solo se borran pedidos cancelados o entregados(los demas siguen en curso y no se pueden borrar)
const SE_PUEDE_ELIMINAR: PedidoEstado[] = ['cancelado', 'entregado'];

function errorText(error: unknown) {
  return error instanceof HttpError && error.status === 409
    ? 'No se pudo completar: el pedido cambió de estado o no hay stock suficiente.'
    : 'No se pudo completar la acción. Intentá de nuevo.';
}

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { products } = useCatalog();
  const [order, setOrder] = useState<PedidoType | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [nuevoProducto, setNuevoProducto] = useState('');
  const [nuevaCantidad, setNuevaCantidad] = useState(1);

  // La lista manda su filtro (?estado=...) para que "Volver" deje la lista como estaba.
  const search = (location.state as { search?: string } | null)?.search;
  const volver = search ? `/admin/pedidos?${search}` : '/admin/pedidos';

  useEffect(() => {
    getOrder(Number(id)).then(setOrder).catch(() => setNotFound(true));
  }, [id]);

  if (notFound) return <p>No encontramos ese pedido. <Link to={volver}>Volver a pedidos</Link></p>;
  if (!order) return <p>Cargando…</p>;

  async function handleAction(action: OrderAction) {
    if (!order || !window.confirm(ACCIONES[action].pregunta)) return;
    setBusy(true);
    setMessage('');
    try {
      await changeOrderState(order.id, action);
      setOrder(await getOrder(order.id)); // se vuelve a pedir para mostrar el estado real
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!order || !window.confirm('¿Eliminar el pedido definitivamente? No se puede deshacer.')) return;
    setBusy(true);
    setMessage('');
    try {
      await deleteOrder(order.id);
      navigate(volver, { replace: true });
    } catch (error) {
      setMessage(errorText(error));
      setBusy(false);
    }
  }

  // Cambia un renglón y vuelve a pedir el pedido para mostrar el total que calculó el backend.
  async function editDetail(run: () => Promise<void>) {
    if (!order) return;
    setBusy(true);
    setMessage('');
    try {
      await run();
      setOrder(await getOrder(order.id));
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!order || !nuevoProducto) return;
    editDetail(async () => {
      await addOrderDetail(order.id, Number(nuevoProducto), nuevaCantidad);
      setNuevoProducto('');
      setNuevaCantidad(1);
    });
  }

  const editable = order.estado === 'pendiente';
  const disponibles = products.filter(
    (p) => p.cantidad > 0 && !order.detallePedido.some((d) => d.producto === p.id),
  );


  const acciones = ACCIONES_POR_ESTADO[order.estado];
  const subtotal = order.detallePedido.reduce((suma, d) => suma + d.cantidad * d.precioUnitario, 0);

  return (
    <div>
      <Link to={volver} className={styles.volver}>← Volver a pedidos</Link>

      <header className={styles.encabezado}>
        <div>
          <h1 className={styles.title}>Pedido #{order.id}</h1>
          <span className={styles.fecha}>{new Date(order.fechaCreacion).toLocaleString('es-AR')}</span>
        </div>
        <span className={`${styles.estado} ${styles[order.estado]}`}>{order.estado}</span>
      </header>

      <section className={styles.card}>
        <h2 className={styles.subtitulo}>Cliente</h2>
        <dl className={styles.datos}>
          <dt>Nombre</dt><dd>{order.cliente.nombre} {order.cliente.apellido}</dd>
          <dt>DNI</dt><dd>{order.cliente.dni}</dd>
          <dt>Correo</dt><dd>{order.cliente.mail}</dd>
          <dt>Teléfono</dt><dd>{order.cliente.telefono}</dd>
          <dt>Dirección</dt><dd>{order.cliente.direccion}</dd>
        </dl>
      </section>

      <section className={styles.card}>
        <h2 className={styles.subtitulo}>Entrega y pago</h2>
        <dl className={styles.datos}>
          <dt>Envío</dt><dd>{order.metodoEnvio.descripcion}</dd>
          {order.domicilioEnvio && <><dt>Domicilio</dt><dd>{order.domicilioEnvio}</dd></>}
          <dt>Pago</dt><dd>{order.metodoPago.descripcion}</dd>
          {order.observacion && <><dt>Observación</dt><dd>{order.observacion}</dd></>}
        </dl>
      </section>

      <section className={styles.card}>
        <h2 className={styles.subtitulo}>Productos</h2>
        <ul className={styles.productos}>
          {order.detallePedido.map((d) => (
            <li key={d.id} className={styles.producto}>
              <span>{d.cantidad} x {products.find((p) => p.id === d.producto)?.nombre ?? `Producto #${d.producto}`}</span>
              <span>${(d.cantidad * d.precioUnitario).toFixed(2)}</span>
              {editable && (
                <span className={styles.editar}>
                  <button
                    type="button"
                    className={styles.mini}
                    aria-label="Restar uno"
                    disabled={busy || d.cantidad === 1}
                    onClick={() => editDetail(() => updateOrderDetail(d.id, d.cantidad - 1))}
                  >
                    −
                  </button>
                  <button
                    type="button"
                    className={styles.mini}
                    aria-label="Sumar uno"
                    disabled={busy}
                    onClick={() => editDetail(() => updateOrderDetail(d.id, d.cantidad + 1))}
                  >
                    +
                  </button>
                  <button
                    type="button"
                    className={styles.mini}
                    disabled={busy || order.detallePedido.length === 1}
                    title={order.detallePedido.length === 1 ? 'El pedido debe tener al menos un producto' : undefined}
                    onClick={() => editDetail(() => removeOrderDetail(d.id))}
                  >
                    Quitar
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>

        {editable && (
          <form className={styles.agregar} onSubmit={handleAdd}>
            <select
              aria-label="Producto a agregar"
              value={nuevoProducto}
              onChange={(e) => setNuevoProducto(e.target.value)}
            >
              <option value="">Agregar producto…</option>
              {disponibles.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre} (${p.precio})</option>
              ))}
            </select>
            <input
              type="number"
              aria-label="Cantidad"
              min={1}
              value={nuevaCantidad}
              onChange={(e) => setNuevaCantidad(Math.max(1, Number(e.target.value)))}
            />
            <button type="submit" className={styles.mini} disabled={busy || !nuevoProducto}>
              Agregar
            </button>
          </form>
        )}

        <dl className={styles.totales}>
          <dt>Subtotal</dt><dd>${subtotal.toFixed(2)}</dd>
          <dt>Envío</dt><dd>${order.metodoEnvio.costo.toFixed(2)}</dd>
          <dt className={styles.total}>Total</dt><dd className={styles.total}>${order.total.toFixed(2)}</dd>
        </dl>
      </section>

      {message && <p className={styles.error} role="alert">{message}</p>}

      <div className={styles.acciones}>
        {acciones.map((action) => (
          <button
            key={action}
            type="button"
            disabled={busy}
            className={ACCIONES[action].peligro ? `${styles.boton} ${styles.peligro}` : styles.boton}
            onClick={() => handleAction(action)}
          >
            {ACCIONES[action].texto}
          </button>
        ))}
        {SE_PUEDE_ELIMINAR.includes(order.estado) && (
          <button type="button" disabled={busy} className={`${styles.boton} ${styles.peligro}`} onClick={handleDelete}>
            Eliminar pedido
          </button>
        )}
      </div>
    </div>
  );
}