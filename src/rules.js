export function normalizarTelefono(raw) {
  return String(raw ?? '').replace(/\D/g, '').slice(-10);
}

// Dropi devuelve probabilidades en 0-1 o en 0-100; se normalizan a 0-1.
function aFraccion(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  return n > 1 ? n / 100 : n;
}

export function evaluarAnticipo({ huella, flete, config }) {
  const { devolucion_maxima, entrega_minima, flete_maximo, multiplicador_flete } = config.anticipo;
  const entrega = aFraccion(huella?.delivery_probability);
  const devolucion = aFraccion(huella?.return_probability);
  const sinDatos = (entrega ?? 0) === 0 && (devolucion ?? 0) === 0;

  const motivos = [];
  if (!sinDatos) {
    if (devolucion !== null && devolucion >= devolucion_maxima) {
      motivos.push(`devolución ${Math.round(devolucion * 100)}% >= ${Math.round(devolucion_maxima * 100)}%`);
    }
    if (entrega !== null && entrega < entrega_minima) {
      motivos.push(`entrega ${Math.round(entrega * 100)}% < ${Math.round(entrega_minima * 100)}%`);
    }
  }
  if (Number(flete) > flete_maximo) {
    motivos.push(`flete ${flete} > ${flete_maximo}`);
  }

  const requiere = motivos.length > 0;
  return {
    requiere,
    motivos,
    monto: requiere ? multiplicador_flete * Number(flete) : 0,
    sinDatosHuella: sinDatos,
  };
}
