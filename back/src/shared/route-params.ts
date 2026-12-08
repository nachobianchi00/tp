import { AppError } from './service-errors.js'

export function parseRouteId(value: string | string[]): number {
  if (typeof value !== 'string') {
    throw new AppError('Route parameter id must be a single string', 400)
  }

  const id = Number.parseInt(value, 10)
  if (!Number.isSafeInteger(id)) {
    throw new AppError('Route parameter id must be a safe integer', 400)
  }

  return id
}
/*En Express, req.params.id siempre llega como string, y en los tipos más nuevos puede ser string | string[] (por eso el parámetro tiene ese tipo). La función se asegura de que, cuando la usás en una query, tengas un number confiable.*/

// Lee un parámetro de query tipo ?conPedidos=true. Solo 'true' activa la opción.
export function parseFlag(value: unknown): boolean {
  if (value === undefined || value === 'false') return false
  if (value === 'true') return true
  throw new AppError('Query flag must be true or false', 400)
}
