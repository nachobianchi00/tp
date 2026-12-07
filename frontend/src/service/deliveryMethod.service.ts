import { http } from './http';
import type { DeliveryMethod } from '../type/deliveryMethod';

// Los datos que se mandan al back para crear o editar una forma de envío.
export interface DeliveryMethodInput {
  descripcion: string;
  costo: number;
  requiereDireccion: boolean;
  tiempoEstimado: string;
  estado: boolean;
}

// El back manda el costo como texto (es un decimal): se pasa a número.
function toDeliveryMethod(method: DeliveryMethod): DeliveryMethod {
  return { ...method, costo: Number(method.costo) };
}

export async function getDeliveryMethods(): Promise<DeliveryMethod[]> {
  const { data } = await http<{ data: DeliveryMethod[] }>('/metodos-envio');
  return data.map(toDeliveryMethod);
}

export async function createDeliveryMethod(input: DeliveryMethodInput): Promise<DeliveryMethod> {
  const { data } = await http<{ data: DeliveryMethod }>('/metodos-envio', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return toDeliveryMethod(data);
}

export async function updateDeliveryMethod(id: number, input: DeliveryMethodInput): Promise<DeliveryMethod> {
  const { data } = await http<{ data: DeliveryMethod }>(`/metodos-envio/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
  return toDeliveryMethod(data);
}

export async function deleteDeliveryMethod(id: number): Promise<void> {
  await http(`/metodos-envio/${id}`, { method: 'DELETE' });
}