import { Request, Response } from 'express'
import { parseFlag, parseRouteId } from '../shared/route-params.js'
import {
  cancelarSolicitudBaja,
  createCliente,
  deleteCliente,
  findAllClientes,
  findCliente,
  impactoCliente,
  solicitarBajaCliente,
  updateCliente,
} from './cliente.service.js'

async function findAll(_req: Request, res: Response) {
  res.json({ message: 'found all clientes', data: await findAllClientes() })
}

async function findOne(req: Request, res: Response) {
  res.json({ message: 'found cliente', data: await findCliente(parseRouteId(req.params.id)) })
}

async function add(req: Request, res: Response) {
  res.status(201).json({ message: 'cliente created', data: await createCliente(req.body) })
}

async function update(req: Request, res: Response) {
  res.json({
    message: 'cliente updated',
    data: await updateCliente(parseRouteId(req.params.id), req.body),
  })
}

async function impact(req: Request, res: Response) {
  res.json({ message: 'found deletion impact', data: await impactoCliente(parseRouteId(req.params.id)) })
}

async function remove(req: Request, res: Response) {
  await deleteCliente(parseRouteId(req.params.id), parseFlag(req.query.conPedidos))
  res.json({ message: 'cliente deleted' })
}

// El cliente pide la baja de su cuenta. Si no tenía pedidos se borra en el momento y se cierra su sesión.
async function requestDeletion(req: Request, res: Response) {
  const { eliminado } = await solicitarBajaCliente(parseRouteId(req.params.id))
  if (!eliminado) {
    return res.json({ message: 'deletion requested', data: { eliminado } })
  }
  req.session.destroy(() => {
    res.clearCookie('connect.sid')
    res.json({ message: 'cliente deleted', data: { eliminado } })
  })
}

async function cancelDeletionRequest(req: Request, res: Response) {
  await cancelarSolicitudBaja(parseRouteId(req.params.id))
  res.json({ message: 'deletion request cancelled' })
}

export { findAll, findOne, add, update, remove, impact, requestDeletion, cancelDeletionRequest }
