import { env, config, rutaState } from '../src/config.js';
import { crearCliente, numeroDestino, phoneNumberIdPrueba, phoneNumberIdReal } from '../src/kapso.js';
import { crearGuardia } from '../src/guard.js';
import { normalizarTelefono } from '../src/rules.js';
import { decidirMensajeGuia, textoGuia, parametrosPlantillaGuia } from '../src/confirmacion.js';

const [telefono, nombre, guia, transportadora, tracking, confirmadoEnIso, numeroPedido] = process.argv.slice(2);
if (!telefono || !nombre || !guia || !transportadora || !tracking || !confirmadoEnIso || !numeroPedido) {
  console.error('Uso: node scripts/enviar-guia.js <telefono> <nombre> <guia> <transportadora> <tracking> <confirmadoEnISO> <numeroPedido>');
  process.exit(1);
}

const guardia = crearGuardia({ statePath: rutaState, config, modoPrueba: env.modoPrueba, listaBlanca: env.listaBlanca });
const tel10 = normalizarTelefono(telefono);
const decision = decidirMensajeGuia({ confirmadoEn: Date.parse(confirmadoEnIso), ahora: Date.now(), guia });

if (decision.accion === 'esperar') {
  console.log('La guía aún no existe. No se envía nada.');
  process.exit(0);
}

const permiso = guardia.puedeEnviar({ telefono10: tel10, tipo: 'guia', orderId: numeroPedido });
if (!permiso.ok) {
  console.error('Bloqueado:', permiso.motivo);
  process.exit(1);
}

const cliente = crearCliente();
const phoneNumberId = env.modoPrueba ? phoneNumberIdPrueba() : phoneNumberIdReal();
const to = numeroDestino(tel10, config.pais_codigo);

let res;
if (decision.accion === 'texto') {
  res = await cliente.messages.sendText({ phoneNumberId, to, body: textoGuia({ nombre, guia, transportadora }) });
} else {
  const p = parametrosPlantillaGuia({ nombre, guia, transportadora, tracking });
  res = await cliente.messages.sendTemplate({
    phoneNumberId,
    to,
    template: {
      name: config.plantillas.guia,
      language: { code: config.plantillas.idioma },
      components: [
        { type: 'body', parameters: p.cuerpo.map((text) => ({ type: 'text', text })) },
        { type: 'button', sub_type: 'url', index: '0', parameters: p.boton.map((text) => ({ type: 'text', text })) },
      ],
    },
  });
}

guardia.registrar({ telefono10: tel10, tipo: 'guia', orderId: numeroPedido });
console.log(`Enviado (${decision.accion}):`, JSON.stringify(res));
