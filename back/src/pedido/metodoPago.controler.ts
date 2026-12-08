import { Request, Response } from 'express'
import { parseFlag, parseRouteId } from '../shared/route-params.js'
import {
  createMetodoPago,
  deleteMetodoPago,
  findAllMetodosPago,
  findMetodoPago,
  impactoMetodoPago,
  updateMetodoPago,
} from './metodoPago.service.js'

async function findAll(_req: Request, res: Response) {
  res.json({ message: 'found all metodos de pago', data: await findAllMetodosPago() })
}

async function findOne(req: Request, res: Response) {
  res.json({ message: 'found metodo de pago', data: await findMetodoPago(parseRouteId(req.params.id)) })
}

async function add(req: Request, res: Response) {
  res.status(201).json({ message: 'metodo de pago created', data: await createMetodoPago(req.body) })
}

async function update(req: Request, res: Response) {
  res.json({
    message: 'metodo de pago updated',
    data: await updateMetodoPago(parseRouteId(req.params.id), req.body),
  })
}

async function impact(req: Request, res: Response) {
  res.json({ message: 'found deletion impact', data: await impactoMetodoPago(parseRouteId(req.params.id)) })
}

async function remove(req: Request, res: Response) {
  await deleteMetodoPago(parseRouteId(req.params.id), parseFlag(req.query.conPedidos))
  res.json({ message: 'metodo de pago deleted' })
}

export { findAll, findOne, add, update, remove, impact }
