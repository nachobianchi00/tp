import { HttpError } from '../service/http';

// Traduce el error del back a un mensaje para el admin
export function adminErrorMessage(error: unknown, fallback: string) {
  if (error instanceof HttpError) {
    if (error.status === 409) {
      return 'Ya existe una cuenta con ese correo o un administrador con ese DNI.';
    }
    if (error.status === 401 || error.status === 403) {
      return 'Volvé a ingresar con una cuenta de administrador.';
    }
    if (error.status === 404) {
      return 'Ese administrador ya no existe. Recargá la página.';
    }
  }
  return fallback;
}