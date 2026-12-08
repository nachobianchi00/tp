import { http } from './http';
import { authService } from './auth.service';
import type { AdminClient, ClientChanges, ClientProfile } from '../type/clientType';
import type { DeletionImpact } from '../type/deletionImpact';

export async function getClient(id: number): Promise<ClientProfile> {
  const { data } = await http<{ data: ClientProfile }>(`/clientes/${id}`);
  const { nombre, apellido, dni, direccion, telefono, mail } = data;
  return { id: data.id, nombre, apellido, dni, direccion, telefono, mail, bajaSolicitadaEn: data.bajaSolicitadaEn ?? null };
}

export async function updateClient(id: number, changes: ClientChanges) {
  await http(`/clientes/${id}`, { method: 'PUT', body: JSON.stringify(changes) });
}

// El cliente pide dar de baja su cuenta. Si no tenía pedidos el backend la borra en el momento
// (eliminado: true y cierra la sesión); si tenía pedidos queda solicitada y la confirma un admin.
export async function requestAccountDeletion(id: number): Promise<{ eliminado: boolean }> {
  const { data } = await http<{ data: { eliminado: boolean } }>(`/clientes/${id}/solicitar-baja`, { method: 'POST' });
  return data;
}

export async function cancelAccountDeletion(id: number) {
  await http(`/clientes/${id}/solicitar-baja`, { method: 'DELETE' });
}

export async function confirmPassword(mail: string, password: string) {
  await authService.login({ mail, password, tipo: 'cliente' });
}

// ---------- Administración (solo admin) ----------

function toAdminClient(data: AdminClient): AdminClient {
  const { id, nombre, apellido, dni, direccion, telefono, mail } = data;
  return {
    id, nombre, apellido, dni, direccion, telefono, mail,
    bajaSolicitadaEn: data.bajaSolicitadaEn ?? null,
    pedidos: data.pedidos.map((p) => ({ ...p, total: Number(p.total) })),
  };
}

export async function getAllClients(): Promise<AdminClient[]> {
  const { data } = await http<{ data: AdminClient[] }>('/clientes');
  return data.map(toAdminClient);
}

export async function getClientDetail(id: number): Promise<AdminClient> {
  const { data } = await http<{ data: AdminClient }>(`/clientes/${id}`);
  return toAdminClient(data);
}

export async function getClientDeletionImpact(id: number): Promise<DeletionImpact> {
  const { data } = await http<{ data: DeletionImpact }>(`/clientes/${id}/impacto`);
  return data;
}

// withOrders = true: el admin confirmó que se borren también sus pedidos (cancelados o entregados)
export async function deleteClient(id: number, withOrders: boolean) {
  await http(`/clientes/${id}${withOrders ? '?conPedidos=true' : ''}`, { method: 'DELETE' });
}
