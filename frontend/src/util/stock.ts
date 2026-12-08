export function hayStock(cantidad: number): boolean {
  return cantidad > 0;
}

export function textoStock(cantidad: number): string {
  return hayStock(cantidad) ? `Stock: ${cantidad}` : 'Sin stock';
}