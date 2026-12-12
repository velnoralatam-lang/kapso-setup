import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarTelefono, evaluarAnticipo } from '../src/rules.js';
import { decidirMensajeGuia, VENTANA_MS } from '../src/confirmacion.js';

const config = {
  anticipo: { devolucion_maxima: 0.5, entrega_minima: 0.6, flete_maximo: 28000, multiplicador_flete: 2 },
};

test('normaliza teléfono a 10 dígitos', () => {
  assert.equal(normalizarTelefono('+57 300 123 4567'), '3001234567');
  assert.equal(normalizarTelefono('573001234567'), '3001234567');
});

test('sin datos de huella y flete normal: no pide anticipo', () => {
  const r = evaluarAnticipo({ huella: { delivery_probability: 0, return_probability: 0 }, flete: 22000, config });
  assert.equal(r.requiere, false);
  assert.equal(r.sinDatosHuella, true);
});

test('devolución en el umbral pide anticipo con monto doble del flete', () => {
  const r = evaluarAnticipo({ huella: { delivery_probability: 40, return_probability: 50 }, flete: 22000, config });
  assert.equal(r.requiere, true);
  assert.equal(r.monto, 44000);
});

test('entrega menor al mínimo pide anticipo (acepta escala 0-1)', () => {
  const r = evaluarAnticipo({ huella: { delivery_probability: 0.55, return_probability: 0.1 }, flete: 22000, config });
  assert.equal(r.requiere, true);
});

test('flete mayor al máximo pide anticipo aunque la huella sea buena', () => {
  const r = evaluarAnticipo({ huella: { delivery_probability: 90, return_probability: 5 }, flete: 28001, config });
  assert.equal(r.requiere, true);
});

test('flete exactamente en el máximo no pide anticipo', () => {
  const r = evaluarAnticipo({ huella: { delivery_probability: 90, return_probability: 5 }, flete: 28000, config });
  assert.equal(r.requiere, false);
});

test('guía dentro de 24 h usa texto; después usa plantilla; sin guía espera', () => {
  const ahora = Date.parse('2026-12-01T15:00:00Z');
  assert.equal(decidirMensajeGuia({ confirmadoEn: ahora - 3600000, ahora, guia: 'G1' }).accion, 'texto');
  assert.equal(decidirMensajeGuia({ confirmadoEn: ahora - VENTANA_MS - 1000, ahora, guia: 'G1' }).accion, 'plantilla');
  assert.equal(decidirMensajeGuia({ confirmadoEn: ahora, ahora, guia: null }).accion, 'esperar');
});
