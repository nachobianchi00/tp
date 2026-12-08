import { http } from './http';
import type { ProductType } from '../type/productType';
import type { DeletionImpact } from '../type/deletionImpact';

interface ProductInput {
  name: string;
  description: string;
  price: number;
  stock: number;
  active: boolean;
  categoryIds: number[];
}

function serializeProduct(product: ProductInput): string {
  return JSON.stringify({
    nombre: product.name,
    descripcion: product.description,
    precio: product.price,
    cantidad: product.stock,
    estado: product.active,
    categorias: product.categoryIds,
  });
}

export async function getProducts(): Promise<ProductType[]> {
  const { data } = await http<{ data: ProductType[] }>('/productos');
  return data;
}

export async function getProduct(id: number): Promise<ProductType> {
  const { data } = await http<{ data: ProductType }>(`/productos/${id}`);
  return data;
}

export async function createProduct(product: ProductInput): Promise<ProductType> {
  const { data } = await http<{ data: ProductType }>('/productos', {
    method: 'POST',
    body: serializeProduct(product),
  });
  return data;
}

export async function updateProduct(id: number, product: ProductInput): Promise<ProductType> {
  const { data } = await http<{ data: ProductType }>(`/productos/${id}`, {
    method: 'PUT',
    body: serializeProduct(product),
  });
  return data;
}

export async function uploadProductImage(id: number, photo: File): Promise<ProductType> {
  const { data } = await http<{ data: ProductType }>(`/productos/${id}/imagen`, {
    method: 'PUT',
    headers: { 'Content-Type': photo.type },
    body: photo,
  });
  return data;
}

export async function getProductDeletionImpact(id: number): Promise<DeletionImpact> {
  const { data } = await http<{ data: DeletionImpact }>(`/productos/${id}/impacto`);
  return data;
}

// withOrders = true: el admin confirmó que se borren también sus pedidos (cancelados o entregados)
export async function deleteProduct(id: number, withOrders = false): Promise<void> {
  await http(`/productos/${id}${withOrders ? '?conPedidos=true' : ''}`, { method: 'DELETE' });
}