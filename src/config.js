import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const aqui = dirname(fileURLToPath(import.meta.url));
const raiz = join(aqui, '..');

export const config = JSON.parse(readFileSync(join(raiz, 'config.json'), 'utf8'));

export const env = {
  kapsoApiKey: process.env.KAPSO_API_KEY || '',
  testPhoneNumberId: process.env.KAPSO_TEST_PHONE_NUMBER_ID || '',
  testWabaId: process.env.KAPSO_TEST_WABA_ID || '',
  realPhoneNumberId: process.env.KAPSO_REAL_PHONE_NUMBER_ID || '',
  realWabaId: process.env.KAPSO_REAL_WABA_ID || '',
  modoPrueba: process.env.MODO_PRUEBA !== 'false',
  listaBlanca: (process.env.LISTA_BLANCA || '').split(',').map((s) => s.trim()).filter(Boolean),
};

export const rutaState = join(raiz, 'state.json');
export const rutaCostos = join(raiz, 'costos.jsonl');
export const rutaPlantillas = join(raiz, 'plantillas');
