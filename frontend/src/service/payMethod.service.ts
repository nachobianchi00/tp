import { http } from './http';
import type { PayMethod } from '../type/payMethod';
import type { DeletionImpact } from '../type/deletionImpact';

export async function getPayMethods(): Promise<PayMethod[]> {
  const { data } = await http<{ data: PayMethod[] }>('/metodos-pago');
  return data;
}

export async function createPayMethod(description: string, active: boolean): Promise<PayMethod> {
  const { data } = await http<{ data: PayMethod }>('/metodos-pago', {
    method: 'POST',
    body: JSON.stringify({ descripcion: description, estado: active }),
  });
  return data;
}

export async function updatePayMethod(id: number, description: string, active: boolean): Promise<PayMethod> {
  const { data } = await http<{ data: PayMethod }>(`/metodos-pago/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ descripcion: description, estado: active }),
  });
  return data;
}

export async function getPayMethodDeletionImpact(id: number): Promise<DeletionImpact> {
  const { data } = await http<{ data: DeletionImpact }>(`/metodos-pago/${id}/impacto`);
  return data;
}

// withOrders = true: el admin confirmó que se borren también sus pedidos (cancelados o entregados)
export async function deletePayMethod(id: number, withOrders = false): Promise<void> {
  await http(`/metodos-pago/${id}${withOrders ? '?conPedidos=true' : ''}`, { method: 'DELETE' });
}