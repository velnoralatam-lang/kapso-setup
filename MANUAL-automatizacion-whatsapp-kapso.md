# Manual: automatización de confirmación de pedidos contra entrega con Kapso, Dropi y Claude

Este manual explica cómo montar un sistema que confirma pedidos de Shopify por WhatsApp, avisa al cliente cuando sale la guía y controla los recordatorios y el gasto de mensajes. Sirve para tiendas que venden contra entrega en Colombia con Dropi como proveedor de envíos.

Los datos entre `<corchetes>` son tuyos. No pegues llaves, tokens ni números reales en el chat de Claude: escríbelos directamente en el archivo `.env`.

---

## 0. Qué vas a construir

| Pieza | Para qué sirve |
|---|---|
| Shopify | Tu tienda. Genera los pedidos. |
| Dropi + su MCP | Dropi despacha, da el estado de la guía y el historial del comprador (huella). |
| Kapso | Envía y recibe mensajes de WhatsApp por la API oficial de Meta. |
| Meta Business Manager | Dueño de tu número, de tus plantillas y de la app. |
| Claude Code | Escribe y ejecuta los scripts, y revisa lo que pasa. |

**Lo que hace el sistema:**

1. Entra un pedido nuevo: envía una plantilla de confirmación.
2. El cliente toca "CONFIRMAR PEDIDO" (botón de la plantilla).
3. Cuando sale la guía, le manda el número de guía dentro de la ventana de 24 horas, o con una plantilla si la ventana ya se cerró.
4. Si el cliente no responde, manda recordatorios (no más de dos, y nada después de 48 horas).
5. Si el cliente escribe algo distinto, avisa al operador.

**Lo que NO hace:** no responde preguntas libres y no aprueba pedidos en Dropi. Eso sigue siendo humano.

---

## 1. Requisitos

- [ ] Tienda Shopify (Colombia, COP).
- [ ] Cuenta de Dropi con acceso al MCP.
- [ ] Cuenta de Kapso (plan gratis para empezar: 2.000 mensajes al mes, un número).
- [ ] Negocio verificado en Meta Business Manager. Sin verificación el límite de mensajes es bajo.
- [ ] Un número de celular que no esté en uso en WhatsApp Business, o que puedas desvincular.
- [ ] Un segundo WhatsApp de respaldo para confirmar a mano si algo falla.
- [ ] Node.js 18 o superior.
- [ ] Claude Code instalado, con el conector de Dropi conectado.
- [ ] Tu página de Facebook y tu cuenta de Instagram profesional, vinculadas al mismo negocio.

---

## 2. Preparar Meta Business Manager

1. Entra a business.facebook.com y crea (o usa) tu portafolio comercial.
2. Verifica el negocio: Configuración del negocio → Centro de seguridad. Sin esto, Meta limita los mensajes.
3. Crea un **usuario del sistema** para la automatización (por ejemplo `Publicador <tienda>`). No uses el usuario personal para la llave.
4. Asígnale la cuenta de WhatsApp (WABA) con permisos completos y la app de Meta.
5. Genera el token del usuario del sistema con expiración **Nunca** y los permisos `whatsapp_business_management` y `whatsapp_business_messaging`. Guárdalo en tu `.env`; no lo compartas.

---

## 3. Conseguir el número de WhatsApp

**Para pruebas (recomendado primero):**

1. En Kapso, entra a *Phone numbers → Set up number*.
2. Elige **Instant setup with US digital number**. No pide SIM ni código.
3. Anota el *Phone number ID* (número largo).

**Para el número real:**

1. Si el número está en WhatsApp Business app, primero hay que desvincularlo de cualquier proveedor anterior (otro BSP). En Meta Business Manager: Cuentas de WhatsApp → tu cuenta → Socios → quita al socio anterior.
2. En Kapso, *Connect number → Connect my own number* y sigue el popup de Meta.
3. En el popup, elige tu portafolio y **la WABA existente**. Si Meta te pide crear una cuenta nueva, cancela: crear otra WABA significa perder las plantillas aprobadas.
4. Verifica con el código que llega al celular (si el número ya está en la WABA, no suele pedirlo).
5. Kapso muestra el número como *Connected*. Confirma en Meta que la calidad aparezca en "Alta" o "Sin datos".

**Cuidado con el cambio de número:** un número solo puede tener un proveedor de API a la vez. Desvincula el anterior antes de conectar el nuevo. Si el anterior todavía aparece como activo, la conexión falla.

---

## 4. Conectar Kapso con tu proyecto

1. En Kapso, ve a *Integrations → API keys* y crea una llave.
2. Crea la carpeta `whatsapp-cod/` con este `.env` (copia los valores reales, sin espacios después del `=`):

```
KAPSO_API_KEY=<tu llave>
KAPSO_TEST_PHONE_NUMBER_ID=<id del número de prueba>
KAPSO_TEST_WABA_ID=<id de la WABA de prueba>
KAPSO_REAL_PHONE_NUMBER_ID=<id del número real>
KAPSO_REAL_WABA_ID=<id de la WABA real>
INSTAGRAM_ACCESS_TOKEN=<token del usuario del sistema>   # solo si publicarás en Instagram
```

3. Agrega `.env` a `.gitignore`. Nunca subas ese archivo.
4. Instala las dependencias:

```
npm install @kapso/whatsapp-cloud-api dotenv
```

5. Prueba la conexión con un script que mande un texto a tu número personal. Recuerda que el texto libre solo funciona dentro de las 24 horas después de que ese número te escribió.

**Errores comunes:**

- `Must provide either an accessToken or kapsoApiKey`: la llave está vacía o tiene un espacio al inicio del valor.
- `Cannot send non-template messages outside the 24-hour window`: normal. Usa una plantilla.
- `WhatsApp configuration not found`: la WABA no está conectada a Kapso.

---

## 5. Crear las plantillas

Las plantillas son obligatorias para escribirle a un cliente que no te escribió antes. Meta las revisa; tardan minutos a 24 horas.

**Reglas que sí se cumplen (aprendidas en la práctica):**

- Usa categoría **UTILITY** para confirmaciones, guías y avisos de entrega. Si el texto suena a venta, Meta la rechaza o la reclasifica.
- Nombres en minúsculas con guiones bajos, sin repetir: `confirmacion_pedido_v1`, `alistamiento_guia_v1`.
- El idioma debe coincidir con el que mandas en el código (`es` o `es_CO`).
- Las variables son posicionales: `{{1}}`, `{{2}}`… El orden en el código debe ser el mismo.
- Puedes usar botones de respuesta rápida (`CONFIRMAR PEDIDO`). Al tocarlos, Kapso recibe el texto del botón.
- Una plantilla aprobada no se edita: se crea una versión nueva (`_v2`).

**Plantillas mínimas para este sistema:**

| Nombre | Cuándo | Variables |
|---|---|---|
| `confirmacion_pedido_v1` | pedido nuevo | nombre, producto, valor, dirección, ciudad |
| `confirmacion_recordatorio_1` | sin respuesta a las 3 h | igual |
| `confirmacion_recordatorio_2` | sin respuesta a las ~20 h | igual |
| `guia_generada` | sale la guía | nombre, número de guía, transportadora |
| `en_reparto` | aviso antes de la entrega | nombre, producto, valor |
| `novedad` | la transportadora registra una novedad | transportadora, dirección, motivo |

---

## 6. Conectar Dropi (MCP)

1. En Claude Code, agrega el conector de Dropi (MCP oficial de Dropi). El token caduca: si aparece "token expirado", desconéctalo y vuelve a conectarlo en Conectores.
2. Prueba `list_orders` con un rango de fechas. **Siempre usa fecha de inicio y fin**; sin ellas la consulta falla.
3. Para la huella del comprador usa `get_customer_fingerprint_profile` con el teléfono.

**Qué devuelve la huella:** `delivery_probability` y `return_probability` en escala 0–100. Si ambos están en 0, no hay datos suficientes: no es un comprador malo.

**Límites:** el MCP no cambia estados ni montos en Dropi. Eso sigue siendo manual. Y `create_order` **sí crea pedidos reales**: no lo uses en pruebas.

---

## 7. Reglas de negocio (ajústalas a tu tienda)

El sistema usa estas reglas. Están en `src/rules.js`; cámbialas a tus números.

- **Anticipo** si se cumple una condición:
  - devolución ≥ 50 %, o
  - entrega < 60 % (sin mínimo de órdenes), o
  - flete cotizado > 28.000 COP.
- **Monto del anticipo:** 2 × flete (ida y vuelta). El producto se cobra contra entrega.
- **Números de prueba excluidos** del envío y del barrido.
- **Tope de 3 mensajes por pedido** y **tope diario** (ej. 200).
- **Solo entre 7:00 y 20:00** para recordatorios.
- **Modo prueba:** mientras `MODO_PRUEBA` no esté en `false`, solo se envía a una lista blanca de números.

---

## 8. Evitar duplicados y bloqueos

- Guarda cada envío en un archivo (`state.json`) con teléfono, número de pedido y tipo. Antes de mandar, revisa si ya existe.
- Los webhooks de Shopify pueden llegar repetidos: usa el número de pedido como llave única.
- Mismo teléfono con dos pedidos en 24 horas: no mandes el segundo; avisa al operador.
- Un producto en pausa (agotado o en revisión) no genera mensajes; avisa.
- Verifica la firma de los webhooks antes de procesarlos (HMAC de Shopify).

---

## 9. Pruebas antes de salir a clientes

1. **Solo tu número:** lista blanca con tu celular.
2. **Modo simulacro:** el sistema escribe en un log lo que habría mandado, sin enviar. Compara un día con lo que harías a mano.
3. **En vivo:** apaga la confirmación manual para no duplicar.

**Checklist antes de activar:**

- [ ] Número real conectado en Kapso y con calidad "Alta" o "Sin datos".
- [ ] Plantillas en estado *Approved*.
- [ ] Ninguna llave en el chat ni en el repositorio.
- [ ] `MODO_PRUEBA=false` solo cuando el simulacro haya salido bien.
- [ ] Interruptor de apagado probado.
- [ ] Tu WhatsApp de respaldo sabe qué hacer si el sistema falla.

---

## 10. Gasto y facturación

- Kapso cobra por mensajes y tiene un saldo de créditos. Si el saldo se acaba, los envíos se caen sin aviso. Revisa **Billing** en el panel antes de cada campaña.
- Meta cobra los mensajes de servicio fuera de la ventana de 24 horas a partir de octubre de 2026.
- Lleva un registro de costos (`costos.jsonl`) con tipo de mensaje y plantilla, para saber cuánto cuesta cada pedido confirmado.

---

## 11. Problemas frecuentes

| Síntoma | Causa probable | Solución |
|---|---|---|
| "Template name does not exist" | Nombre o idioma no coincide | Revisa la lista de plantillas aprobadas |
| No llegan respuestas del cliente | Webhook de Kapso no configurado | Revisa la configuración del webhook en Kapso |
| Dropi responde con error de fecha | Falta el rango `from/until` | Pásalo siempre en `list_orders` |
| La plantilla se rechaza | Texto parece promoción | Cambia a categoría UTILITY y quita lenguaje de venta |
| Kapso dice "Billing needs attention" | Sin saldo ni método de pago | Agrega saldo antes de enviar |

---

## 12. Seguridad

- Las llaves van solo en `.env`, nunca en el chat, en capturas ni en el repositorio.
- Usa un usuario del sistema de Meta, no tu cuenta personal.
- Revisa cada tanto qué apps y socios tienen acceso a tu WABA, y quita los que ya no uses.
- Si una llave se filtra, rótala en Kapso o en Meta y actualiza el `.env`.

---

## 13. Qué NO copiar tal cual

- Las reglas de huella, flete y anticipo son ejemplos de una tienda concreta. Tu tienda puede tener otros números.
- Las plantillas de ejemplo tienen un tono y unos productos concretos. Cámbialas por las tuyas.
- Los IDs de número, WABA y tienda son únicos de cada cuenta: los tuyos van en tu `.env`.
