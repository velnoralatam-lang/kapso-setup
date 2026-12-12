import { env } from '../src/config.js';
import { crearCliente } from '../src/kapso.js';

const waba = process.argv[2] === 'prueba' ? env.testWabaId : env.realWabaId;
if (!waba) {
  console.error('Falta la WABA en .env (KAPSO_REAL_WABA_ID o KAPSO_TEST_WABA_ID).');
  process.exit(1);
}

const res = await crearCliente().templates.list({ businessAccountId: waba });
for (const t of res.data || []) {
  console.log(`${t.status.padEnd(10)} ${t.category.padEnd(10)} ${t.language.padEnd(7)} ${t.name}`);
}
if (!res.data?.length) console.log('No hay plantillas en esta WABA.');
