// Test unitario: al editar algo, solo se aceptan los campos permitidos.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { requireAllowedFields } from '../dist/shared/service-errors.js'

test('acepta un body que solo tiene campos permitidos', () => {
  const body = { observacion: 'Tocar timbre' }
  assert.deepEqual(requireAllowedFields(body, ['observacion', 'domicilioEnvio']), body)
})

test('rechaza con error 400 un campo que no se puede modificar', () => {
  assert.throws(
    () => requireAllowedFields({ total: 0 }, ['observacion', 'domicilioEnvio']),
    { statusCode: 400, message: 'total cannot be updated' },
  )
})