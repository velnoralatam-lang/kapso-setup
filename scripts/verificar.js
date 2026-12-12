import { env, config } from '../src/config.js';
import { crearCliente } from '../src/kapso.js';

const requeridas = ['KAPSO_API_KEY', 'KAPSO_TEST_PHONE_NUMBER_ID', 'KAPSO_TEST_WABA_ID', 'KAPSO_REAL_PHONE_NUMBER_ID', 'KAPSO_REAL_WABA_ID'];
const claves = {
  KAPSO_API_KEY: env.kapsoApiKey,
  KAPSO_TEST_PHONE_NUMBER_ID: env.testPhoneNumberId,
  KAPSO_TEST_WABA_ID: env.testWabaId,
  KAPSO_REAL_PHONE_NUMBER_ID: env.realPhoneNumberId,
  KAPSO_REAL_WABA_ID: env.realWabaId,
};

console.log('Variables en .env (sin mostrar valores):');
let faltan = 0;
for (const k of requeridas) {
  const ok = Boolean(claves[k]);
  if (!ok) faltan++;
  console.log(`  ${ok ? 'OK    ' : 'FALTA '} ${k}`);
}
console.log(`  ${env.modoPrueba ? 'MODO PRUEBA' : 'MODO REAL  '} (MODO_PRUEBA)`);
console.log(`  Lista blanca: ${env.listaBlanca.length} número(s)`);
console.log(`  Umbrales: devolución >= ${config.anticipo.devolucion_maxima * 100}%, entrega < ${config.anticipo.entrega_minima * 100}%, flete > ${config.anticipo.flete_maximo}`);

if (faltan > 0) {
  console.log(`\nFaltan ${faltan} variable(s). Complétalas en .env y vuelve a ejecutar.`);
  process.exit(1);
}

try {
  const cliente = crearCliente();
  await cliente.templates.list({ businessAccountId: env.realWabaId });
  console.log('\nConexión con Kapso: OK (la WABA real responde)');
} catch (e) {
  console.log(`\nConexión con Kapso: FALLA -> ${String(e.message || e).slice(0, 200)}`);
  console.log('Revisa que el número esté conectado en Kapso y que la WABA sea la correcta.');
  process.exit(1);
}
