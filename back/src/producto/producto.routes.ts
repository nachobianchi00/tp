import { raw, Router } from 'express'
import { findAll, findOne, add, update, remove, uploadImage } from './producto.controler.js'
import { requireAdmin } from '../shared/auth.middleware.js'

export const productoRouter = Router()

productoRouter.get('/', findAll)
productoRouter.get('/:id', findOne)
productoRouter.post('/', requireAdmin, add)
productoRouter.put('/:id', requireAdmin, update)
productoRouter.put('/:id/imagen', requireAdmin, raw({ type: 'image/*', limit: '5mb' }), uploadImage, )
productoRouter.delete('/:id', requireAdmin, remove)
