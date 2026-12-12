import { WhatsAppClient } from '@kapso/whatsapp-cloud-api';
import { env } from './config.js';

export function crearCliente() {
  if (!env.kapsoApiKey) throw new Error('Falta KAPSO_API_KEY en .env');
  return new WhatsAppClient({
    baseUrl: 'https://api.kapso.ai/meta/whatsapp',
    kapsoApiKey: env.kapsoApiKey,
  });
}

export function numeroDestino(tel10, codigoPais) {
  return `${codigoPais}${tel10}`;
}

export function phoneNumberIdReal() {
  if (!env.realPhoneNumberId) throw new Error('Falta KAPSO_REAL_PHONE_NUMBER_ID en .env');
  return env.realPhoneNumberId;
}

export function phoneNumberIdPrueba() {
  if (!env.testPhoneNumberId) throw new Error('Falta KAPSO_TEST_PHONE_NUMBER_ID en .env');
  return env.testPhoneNumberId;
}
