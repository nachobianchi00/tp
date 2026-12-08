import type { CategoryDeletionImpact, DeletionImpact } from '../type/deletionImpact';

// Qué hacer con un pedido de eliminación, según lo que contesta el backend en /impacto:
//  - allowed: false → no se puede; message explica por qué.
//  - allowed: true  → se puede; question es el texto del cartel de confirmación y
//                     withOrders indica si hay que borrar también sus pedidos.
export type DeletionDecision =
  | { allowed: false; message: string }
  | { allowed: true; withOrders: boolean; question: string };

// subject es cómo se nombra en las frases: 'el producto "Arroz"', 'a Ana Gómez', etc.
// hint (opcional) se agrega al final cuando no se puede, por ejemplo "Podés desactivarlo…".
export function decideDeletion(subject: string, impact: DeletionImpact, hint = ''): DeletionDecision {
  if (!impact.puedeBorrarse) {
    const cantidad = impact.bloqueantes.length;
    const ids = impact.bloqueantes.map((id) => `#${id}`).join(', ');
    const enCurso = cantidad === 1 ? 'un pedido en curso asociado' : `${cantidad} pedidos en curso asociados`;
    const accion = cantidad === 1 ? 'entregarlo o cancelarlo' : 'entregarlos o cancelarlos';
    return {
      allowed: false,
      message: `No se puede eliminar ${subject}: hay ${enCurso} (${ids}). Primero hay que ${accion}.${hint ? ` ${hint}` : ''}`,
    };
  }

  if (impact.pedidos === 0) {
    return { allowed: true, withOrders: false, question: `¿Eliminar ${subject}? Esta acción no se puede deshacer.` };
  }

  const asociados = impact.pedidos === 1
    ? 'el pedido asociado (cancelado o entregado)'
    : `los ${impact.pedidos} pedidos asociados (cancelados o entregados)`;
  return {
    allowed: true,
    withOrders: true,
    question: `Se va a eliminar ${subject} junto con ${asociados}. Esta acción no se puede deshacer. ¿Confirmás?`,
  };
}

// Las categorías solo se pueden eliminar si no tienen subcategorías ni productos.
export function decideCategoryDeletion(subject: string, impact: CategoryDeletionImpact): DeletionDecision {
  if (!impact.puedeBorrarse) {
    const partes = [
      impact.subcategorias > 0 && (impact.subcategorias === 1 ? '1 subcategoría' : `${impact.subcategorias} subcategorías`),
      impact.productos > 0 && (impact.productos === 1 ? '1 producto' : `${impact.productos} productos`),
    ].filter(Boolean).join(' y ');
    return {
      allowed: false,
      message: `No se puede eliminar ${subject}: tiene ${partes}. Primero hay que eliminarlos o moverlos a otra categoría.`,
    };
  }
  return { allowed: true, withOrders: false, question: `¿Eliminar ${subject}? Esta acción no se puede deshacer.` };
}
