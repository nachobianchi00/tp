// Test unitario: validaciones que usan los servicios para revisar lo que llega en el body.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AppError, optionalString, requirePositiveInteger } from '../dist/shared/service-errors.js'

test('requirePositiveInteger acepta un entero positivo', () => {
  assert.equal(requirePositiveInteger(5, 'cantidad'), 5)
})

test('requirePositiveInteger rechaza 0, negativos, decimales y textos con error 400', () => {
  for (const valor of [0, -1, 1.5, '3', null]) {
    assert.throws(
      () => requirePositiveInteger(valor, 'cantidad'),
      (error) => error instanceof AppError && error.statusCode === 400,
    )
  }
})

test('optionalString toma vacío como "sin dato" y recorta espacios', () => {
  assert.equal(optionalString('', 'observacion'), undefined)
  assert.equal(optionalString(undefined, 'observacion'), undefined)
  assert.equal(optionalString('  Mitre 456  ', 'domicilioEnvio'), 'Mitre 456')
})