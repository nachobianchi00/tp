import type { PedidoEstado } from './pedidoType';

export interface ClienteType {
  id: number;
  nombre: string;
  apellido: string;
  dni: number;
  direccion: string;
  telefono: string;
  mail: string;
  password: string;
}

// bajaSolicitadaEn: fecha (ISO) en que el cliente pidió dar de baja su cuenta; null si no hay solicitud
export type ClientProfile = Omit<ClienteType, 'password'> & { bajaSolicitadaEn: string | null };

// Resumen de un pedido dentro de la ficha de un cliente (lo que devuelve GET /clientes)
export interface ClientOrderSummary {
  id: number;
  estado: PedidoEstado;
  fechaCreacion: string;
  total: number;
}

// Cliente tal como lo ve el admin: sus datos + sus pedidos
export type AdminClient = ClientProfile & { pedidos: ClientOrderSummary[] };

// Respuesta de GET /clientes/:id/impacto: qué pasaría si se elimina
export interface DeletionImpact {
  pedidos: number; // cuántos pedidos tiene
  bloqueantes: number[]; // ids de los que están en curso (pendiente o confirmado)
  puedeBorrarse: boolean;
}

export type ClientChanges = Partial<Omit<ClienteType, 'id'>>;

export interface AccountOutletContext {
  client: ClientProfile;
  reload: () => Promise<void>;
}