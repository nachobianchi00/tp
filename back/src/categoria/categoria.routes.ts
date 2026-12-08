import { Router } from 'express'
import { findAll, findOne, add, update, remove, impact } from './categoria.controler.js'
import { requireAdmin } from '../shared/auth.middleware.js'

export const categoriaRouter = Router()

categoriaRouter.get('/', findAll)
categoriaRouter.get('/:id', findOne)
categoriaRouter.get('/:id/impacto', requireAdmin, impact)
categoriaRouter.post('/', requireAdmin, add)
categoriaRouter.put('/:id', requireAdmin, update)
categoriaRouter.delete('/:id', requireAdmin, remove)
