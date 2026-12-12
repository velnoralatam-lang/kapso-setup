import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { env, config, rutaState } from '../src/config.js';
import { crearCliente, numeroDestino, phoneNumberIdPrueba, phoneNumberIdReal } from '../src/kapso.js';
import { crearGuardia } from '../src/guard.js';
import { normalizarTelefono } from '../src/rules.js';

const [telefono, nombre, producto, valor, direccion, ciudad, numeroPedido] = process.argv.slice(2);
if (!telefono || !nombre || !producto || !valor || !direccion || !ciudad || !numeroPedido) {
  console.error('Uso: node scripts/enviar-confirmacion.js <telefono> <nombre> <producto> <valor> <direccion> <ciudad> <numeroPedido>');
  process.exit(1);
}

const guardia = crearGuardia({ statePath: rutaState, config, modoPrueba: env.modoPrueba, listaBlanca: env.listaBlanca });
const tel10 = normalizarTelefono(telefono);
const permiso = guardia.puedeEnviar({ telefono10: tel10, tipo: 'confirmacion', orderId: numeroPedido });
if (!permiso.ok) {
  console.error('Bloqueado:', permiso.motivo);
  process.exit(1);
}

const modoPrueba = env.modoPrueba;
const phoneNumberId = modoPrueba ? phoneNumberIdPrueba() : phoneNumberIdReal();

const res = await crearCliente().messages.sendTemplate({
  phoneNumberId,
  to: numeroDestino(tel10, config.pais_codigo),
  template: {
    name: config.plantillas.confirmacion,
    language: { code: config.plantillas.idioma },
    components: [
      {
        type: 'body',
        parameters: [nombre, producto, String(valor), direccion, ciudad].map((text) => ({ type: 'text', text })),
      },
    ],
  },
});

guardia.registrar({ telefono10: tel10, tipo: 'confirmacion', orderId: numeroPedido });
console.log('Enviado:', JSON.stringify(res));
