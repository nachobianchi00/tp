import { v2 as cloudinary } from 'cloudinary'
import { orm } from '../shared/db/orm.js'
import {
  optionalBoolean,
  requireAllowedFields,
  requireNonNegativeAmount,
  requireNonNegativeInteger,
  requirePositiveInteger,
  requireRecord,
  requireString,
  AppError,
} from '../shared/service-errors.js'
import { Categoria } from '../categoria/categoria.entity.js'
import { Producto } from './producto.entity.js'
import { calcularImpacto, liberarPedidos } from '../pedido/pedido-borrado.js'

const em = orm.em
const MAX_PRODUCT_PRICE = 99_999_999.99

async function findCategorias(value: unknown): Promise<Categoria[]> {
  if (!Array.isArray(value)) {
    throw new AppError('categorias must be an array of category IDs', 400)
  }
  const categoriaIds = value.map((id, index) =>
    requirePositiveInteger(id, `categorias[${index}]`),
  )
  if (new Set(categoriaIds).size !== categoriaIds.length) {
    throw new AppError('categorias must not contain duplicate IDs', 400)
  }
  const categorias = await em.find(Categoria, { id: { $in: categoriaIds } })
  if (categorias.length !== categoriaIds.length) {
    throw new AppError('One or more categories were not found', 404)
  }
  return categorias
}

function validateProductPrice(precio: number) {
  if (precio > MAX_PRODUCT_PRICE) {
    throw new AppError('precio exceeds the supported amount', 400)
  }
}

export async function findAllProductos() {
  return em.find(Producto, {}, { populate: ['categorias'] })
}

export async function findProducto(id: number) {
  const producto = await em.findOne(Producto, { id }, { populate: ['categorias'] })
  if (!producto) throw new AppError('Producto not found', 404)
  return producto
}

export async function createProducto(value: unknown) {
  const body = requireRecord(value)
  const nombre = requireString(body.nombre, 'nombre')
  const descripcion = requireString(body.descripcion, 'descripcion')
  const precio = requireNonNegativeAmount(body.precio, 'precio')
  const cantidad = requireNonNegativeInteger(body.cantidad, 'cantidad')
  const estado = optionalBoolean(body.estado, 'estado', true)
  validateProductPrice(precio)
  const categorias = body.categorias === undefined ? [] : await findCategorias(body.categorias)

  const producto = em.create(Producto, { nombre, descripcion, precio, cantidad, estado })
  producto.categorias.set(categorias)
  await em.flush()
  return producto
}

export async function updateProducto(id: number, value: unknown) {
  const producto = await findProducto(id)
  const body = requireAllowedFields(value, [
    'nombre', 'descripcion', 'precio', 'cantidad', 'estado', 'categorias',
  ])
  const updates: Partial<Pick<Producto, 'nombre' | 'descripcion' | 'precio' | 'cantidad' | 'estado'>> = {}
  if ('nombre' in body) updates.nombre = requireString(body.nombre, 'nombre')
  if ('descripcion' in body) updates.descripcion = requireString(body.descripcion, 'descripcion')
  if ('precio' in body) {
    updates.precio = requireNonNegativeAmount(body.precio, 'precio')
    validateProductPrice(updates.precio)
  }
  if ('cantidad' in body) updates.cantidad = requireNonNegativeInteger(body.cantidad, 'cantidad')
  if ('estado' in body) updates.estado = optionalBoolean(body.estado, 'estado', true)

  const categorias = body.categorias === undefined ? undefined : await findCategorias(body.categorias)
  em.assign(producto, updates)
  if (categorias !== undefined) producto.categorias.set(categorias)
  await em.flush()
  return producto
}

export async function uploadProductImage(id: number, file: Buffer, mimeType: string) {
  const product = await findProducto(id)
  const imageData = `data:${mimeType};base64,${file.toString('base64')}`

  const uploaded = await cloudinary.uploader.upload(imageData, {
    resource_type: 'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  }).catch(() => {
    throw new AppError('No se pudo subir la foto', 502)
  })

  product.imagenUrl = uploaded.secure_url
  await em.flush()
  return product
}

// Qué pasaría si se borra: cuántos pedidos lo incluyen y si alguno está en curso.
export async function impactoProducto(id: number) {
  await findProducto(id)
  return calcularImpacto(em, { detallePedido: { producto: id } })
}

// Con pedidos cancelados/entregados solo se borra si conPedidos es true (se borran los pedidos completos).
export async function deleteProducto(id: number, conPedidos = false) {
  await em.transactional(async transactionalEm => {
    const producto = await transactionalEm.findOne(Producto, { id })
    if (!producto) throw new AppError('Producto not found', 404)
    await liberarPedidos(transactionalEm, { detallePedido: { producto: id } }, conPedidos)
    transactionalEm.remove(producto)
    await transactionalEm.flush()
  })
}
