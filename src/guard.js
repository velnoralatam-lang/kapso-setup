import { readFileSync, writeFileSync, existsSync } from 'node:fs';

export function crearGuardia({ statePath, config, modoPrueba, listaBlanca }) {
  const state = existsSync(statePath)
    ? JSON.parse(readFileSync(statePath, 'utf8'))
    : { enviados: [] };

  const hoy = () => new Date().toISOString().slice(0, 10);
  const guardar = () => writeFileSync(statePath, JSON.stringify(state, null, 2));

  function puedeEnviar({ telefono10, tipo, orderId }) {
    if (modoPrueba && !listaBlanca.includes(telefono10)) {
      return { ok: false, motivo: 'modo prueba: el número no está en LISTA_BLANCA' };
    }
    if (config.telefonos_excluidos.includes(telefono10)) {
      return { ok: false, motivo: 'número excluido en config.json' };
    }
    const clave = `${telefono10}:${tipo}:${orderId}`;
    if (state.enviados.some((e) => e.clave === clave)) {
      return { ok: false, motivo: 'ya se envió este tipo de mensaje para este pedido' };
    }
    const delPedido = state.enviados.filter((e) => e.orderId === orderId).length;
    if (delPedido >= config.limites.mensajes_por_pedido) {
      return { ok: false, motivo: `tope de ${config.limites.mensajes_por_pedido} mensajes por pedido` };
    }
    const delDia = state.enviados.filter((e) => e.fecha === hoy()).length;
    if (delDia >= config.limites.mensajes_por_dia) {
      return { ok: false, motivo: `tope diario de ${config.limites.mensajes_por_dia} mensajes` };
    }
    return { ok: true };
  }

  function registrar({ telefono10, tipo, orderId }) {
    state.enviados.push({ clave: `${telefono10}:${tipo}:${orderId}`, telefono10, tipo, orderId, fecha: hoy() });
    guardar();
  }

  return { puedeEnviar, registrar, state };
}
