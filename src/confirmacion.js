export const VENTANA_MS = 24 * 60 * 60 * 1000;

export function decidirMensajeGuia({ confirmadoEn, ahora, guia }) {
  if (!guia) return { accion: 'esperar' };
  const dentroDeVentana = ahora - confirmadoEn < VENTANA_MS;
  return { accion: dentroDeVentana ? 'texto' : 'plantilla' };
}

export function textoGuia({ nombre, guia, transportadora }) {
  return (
    `¡Gracias por confirmar tu pedido, ${nombre}!\n\n` +
    `Tu guía es ${guia} con ${transportadora}.\n\n` +
    'Te avisamos cuando salga a reparto. Ten listo el pago contra entrega al recibir.'
  );
}

export function parametrosPlantillaGuia({ nombre, guia, transportadora, tracking }) {
  return {
    cuerpo: [nombre, guia, transportadora],
    boton: [tracking],
  };
}
