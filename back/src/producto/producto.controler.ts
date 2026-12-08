import { Request, Response } from 'express'
import { parseFlag, parseRouteId } from '../shared/route-params.js'
import { createProducto, deleteProducto, findAllProductos, findProducto, impactoProducto, updateProducto } from './producto.service.js'

async function findAll(_req: Request, res: Response) {
  res.json({ message: 'found all productos', data: await findAllProductos() })
}

async function findOne(req: Request, res: Response) {
  res.json({ message: 'found producto', data: await findProducto(parseRouteId(req.params.id)) })
}

async function add(req: Request, res: Response) {
  res.status(201).json({ message: 'producto created', data: await createProducto(req.body) })
}

async function update(req: Request, res: Response) {
  res.json({
    message: 'producto updated',
    data: await updateProducto(parseRouteId(req.params.id), req.body),
  })
}

async function impact(req: Request, res: Response) {
  res.json({ message: 'found deletion impact', data: await impactoProducto(parseRouteId(req.params.id)) })
}

async function remove(req: Request, res: Response) {
  await deleteProducto(parseRouteId(req.params.id), parseFlag(req.query.conPedidos))
  res.json({ message: 'producto deleted' })
}

export { findAll, findOne, add, update, remove, impact }
