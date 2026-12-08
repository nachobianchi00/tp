import { EntityManager, FilterQuery } from '@mikro-orm/core'
import { AppError } from '../shared/service-errors.js'
import { DetallePedido } from './detallePedido.entity.js'
import { Pago } from './pago.entity.js'
import { EstadoPedido, Pedido } from './pedido.entity.js'

// Un pedido solo se puede borrar cuando ya terminó su ciclo: cancelado o entregado.
export const ESTADOS_BORRABLES: EstadoPedido[] = [EstadoPedido.CANCELADO, EstadoPedido.ENTREGADO]

// Qué pasaría si se borra un objeto (cliente, producto, método de pago o de envío).
export interface ImpactoBorrado {
  pedidos: number // cuántos pedidos tiene asociados
  bloqueantes: number[] // ids de los que están en curso (pendiente o confirmado)
  puedeBorrarse: boolean // true si ninguno está en curso
}

function pedidosAsociados(em: EntityManager, where: FilterQuery<Pedido>) {
  return em.find(Pedido, where, { fields: ['id', 'estado'] })
}

// Solo mira: sirve para mostrar el cartel de confirmación antes de borrar.
export async function calcularImpacto(
  em: EntityManager,
  where: FilterQuery<Pedido>,
): Promise<ImpactoBorrado> {
  const pedidos = await pedidosAsociados(em, where)
  const bloqueantes = pedidos
    .filter(pedido => !ESTADOS_BORRABLES.includes(pedido.estado))
    .map(pedido => pedido.id!)
  return { pedidos: pedidos.length, bloqueantes, puedeBorrarse: bloqueantes.length === 0 }
}

// Borra los pedidos indicados: primero lo que cuelga de ellos (renglones y pagos)
// y al final los pedidos. Debe llamarse dentro de una transacción.
export async function borrarPedidos(em: EntityManager, ids: number[]) {
  if (ids.length === 0) return
  await em.nativeDelete(DetallePedido, { pedido: { $in: ids } })
  await em.nativeDelete(Pago, { pedido: { $in: ids } })
  await em.nativeDelete(Pedido, { id: { $in: ids } })
}

// Deja libre al objeto antes de borrarlo:
//  - sin pedidos asociados: no hace nada;
//  - con algún pedido en curso: 409 (no se puede);
//  - con pedidos cancelados/entregados: 409 si no se confirmó, o los borra si conPedidos es true.
export async function liberarPedidos(
  em: EntityManager,
  where: FilterQuery<Pedido>,
  conPedidos: boolean,
) {
  const pedidos = await pedidosAsociados(em, where)
  if (pedidos.length === 0) return
  if (pedidos.some(pedido => !ESTADOS_BORRABLES.includes(pedido.estado))) {
    throw new AppError('It has orders in progress (pending or confirmed); finish or cancel them first', 409)
  }
  if (!conPedidos) {
    throw new AppError('It has associated orders; confirm to delete them together with it', 409)
  }
  await borrarPedidos(em, pedidos.map(pedido => pedido.id!))
}
