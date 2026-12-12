---
name: kapso-cod-setup
description: Instala y opera una automatización de confirmación de pedidos contra entrega por WhatsApp con Kapso, Shopify y Dropi. Úsala para preparar el entorno, conectar el número, validar plantillas, confirmar pedidos, enviar la guía y revisar la automatización. Triggers: "instala la automatización de WhatsApp", "configura Kapso para COD", "confirma pedidos por WhatsApp", "envía la guía", "revisa la automatización".
---

# kapso-cod-setup

Automatización para tiendas que venden contra entrega en Colombia. Confirma pedidos de Shopify por WhatsApp (Kapso), envía la guía cuando sale y controla recordatorios y gasto de mensajes. Los pasos manuales están en `MANUAL-automatizacion-whatsapp-kapso.md`, en esta misma carpeta.

## Reglas que no se rompen

1. **Nunca pidas llaves, tokens ni números reales en el chat.** Dile al usuario que los escriba directamente en `.env` y que avise cuando termine. Nunca los imprimas ni los repitas.
2. **Nunca envíes mensajes reales sin el OK explícito del usuario**, dado en esta conversación, para cada envío o lote.
3. **Empieza siempre en modo prueba** (`MODO_PRUEBA=true`). Solo envía a la lista blanca de `.env`. Pasar a `false` requiere aprobación.
4. **No crees pedidos en Dropi** (`create_order`). Esa herramienta escribe pedidos reales.
5. **No publiques plantillas** sin revisar el texto con el usuario. Las plantillas aprobadas por Meta no se editan: se crea una versión nueva.
6. **No borres la WABA ni números** sin confirmación explícita. Las plantillas viven en la WABA.

## Flujo de instalación

Cuando el usuario pida instalar, sigue estos pasos en orden y espera confirmación en cada uno que requiera acción humana:

1. **Requisitos.** Revisa Node.js 18 o superior (`node -v`). Si falta, pide instalar la versión LTS desde nodejs.org.
2. **Dependencias.** En esta carpeta: `npm install`.
3. **Configuración.** Copia `.env.example` a `.env`. Pide al usuario que llene los valores. Revisa `config.json` con el usuario: umbrales de anticipo, tope de mensajes y horario.
4. **Verificación.** Ejecuta `node scripts/verificar.js`. Muestra solo qué variables están presentes y si Kapso responde. Nunca muestres los valores.
5. **Número y WABA.** Guía al usuario según el manual (sección 3): número de prueba primero, luego el real. Confirma en Kapso que el número esté conectado.
6. **Plantillas.** Lista las plantillas actuales con `node scripts/listar-plantillas.js`. Si faltan las de `plantillas/`, muestra el texto de cada una y pide OK antes de crearlas con `node scripts/crear-plantilla.js plantillas/<archivo>.json`.
7. **Prueba.** Envía una confirmación de prueba a un número de la lista blanca con `node scripts/enviar-confirmacion.js`. Pide al usuario que confirme la recepción.
8. **Simulacro.** Antes de pasar a real, deja el sistema en modo simulacro un día.

## Operación diaria

- **Confirmar pedido nuevo:** `node scripts/enviar-confirmacion.js <telefono> <nombre> <producto> <valor> <direccion> <ciudad> <numeroPedido>`.
- **Enviar guía:** `node scripts/enviar-guia.js <telefono> <nombre> <guia> <transportadora> <tracking> <confirmadoEnISO> <numeroPedido>`. Si la ventana de 24 horas está abierta manda texto; si no, usa la plantilla de guía.
- **Revisar:** `node scripts/verificar.js` y revisa `state.json` (envíos registrados).

Cada envío respeta los frenos de `src/guard.js`: no duplicar, tope por pedido, tope diario y lista blanca en modo prueba.

## Reglas de negocio

Están en `config.json` y las lee `src/rules.js`. Los valores de ejemplo son de una tienda concreta: confirma con el usuario antes de usarlos.

- Anticipo si: devolución ≥ umbral, o entrega < umbral, o flete > límite.
- Monto del anticipo: 2 × flete.
- Recordatorios solo en el horario de `config.json`.

## Cuando algo falla

- `Must provide either an accessToken or kapsoApiKey`: llave vacía o con espacio. Pide revisar el `.env`.
- `Template name does not exist`: la plantilla no está aprobada en esa WABA o el idioma no coincide.
- `Cannot send non-template messages outside the 24-hour window`: usa la plantilla.
- Dropi responde con error de fecha: `list_orders` necesita `from` y `until`.
- `Billing needs attention`: no envíes hasta que el usuario agregue saldo.

Si el problema no se resuelve, para y explica al usuario qué revisar en Kapso o Meta. No improvises cambios en la WABA.
