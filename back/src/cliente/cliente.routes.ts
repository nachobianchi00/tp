import { Router } from 'express'
import { findAll, findOne, add, update, remove, impact, requestDeletion, cancelDeletionRequest } from './cliente.controler.js'
import { requireAdmin, requireAdminOrSelf, requireSelf } from '../shared/auth.middleware.js'

export const clienteRouter = Router()

clienteRouter.get('/', requireAdmin, findAll)
clienteRouter.get('/:id', requireAdminOrSelf, findOne)
clienteRouter.get('/:id/impacto', requireAdmin, impact)
clienteRouter.post('/', add)
clienteRouter.post('/:id/solicitar-baja', requireSelf, requestDeletion)
clienteRouter.delete('/:id/solicitar-baja', requireSelf, cancelDeletionRequest)
clienteRouter.put('/:id', requireAdminOrSelf, update)
clienteRouter.delete('/:id', requireAdmin, remove)
