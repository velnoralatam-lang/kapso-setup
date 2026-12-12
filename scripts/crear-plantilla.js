import { readFileSync } from 'node:fs';
import { env } from '../src/config.js';
import { crearCliente } from '../src/kapso.js';

const archivo = process.argv[2];
if (!archivo) {
  console.error('Uso: node scripts/crear-plantilla.js plantillas/<archivo>.json');
  process.exit(1);
}

const def = JSON.parse(readFileSync(archivo, 'utf8'));
if (!def.name || !def.body || !def.category || !def.language) {
  console.error('La plantilla necesita name, body, category y language.');
  process.exit(1);
}

const res = await crearCliente().templates.create({
  businessAccountId: env.realWabaId,
  name: def.name,
  language: def.language,
  category: def.category,
  parameterFormat: 'POSITIONAL',
  components: [
    {
      type: 'BODY',
      text: def.body,
      example: { body_text: [def.ejemplo] },
    },
  ],
});

console.log(`Enviada a revisión de Meta: ${def.name} -> ${res.status} (${res.id})`);
console.log('Revisa el estado con: node scripts/listar-plantillas.js');
