// Respuesta de GET /<entidad>/:id/impacto: qué pasaría si se elimina
// (clientes, productos, formas de pago y formas de envío).
export interface DeletionImpact {
  pedidos: number; // cuántos pedidos tiene asociados
  bloqueantes: number[]; // ids de los que están en curso (pendiente o confirmado)
  puedeBorrarse: boolean; // false si hay pedidos en curso
}

// Las categorías no se relacionan con pedidos: se bloquean si tienen algo adentro.
export interface CategoryDeletionImpact {
  subcategorias: number;
  productos: number;
  puedeBorrarse: boolean;
}
