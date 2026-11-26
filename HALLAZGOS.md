# Hallazgos técnicos · Fiesta Viva

Fecha de revisión: 26/11/2026

## 1. Estado recibido

El ZIP recibido contenía `index.html`, `css/estilos.css`, `js/cotizador.js`,
`js/app.js`, `pruebas/cotizador.test.js`, `README.md` y los recursos de `img/`.
No se recibió una carpeta `.git`; por eso no hay historial previo que pueda
preservarse ni commits originales que se puedan verificar.

## 2. Línea base

Se ejecutó `node pruebas/cotizador.test.js` antes de los cambios. Las 10 pruebas
que venían en el ZIP terminaron correctamente.

La revisión del código detectó brechas que no estaban cubiertas por esas pruebas:
- La validación numérica convertía directamente el texto a `Number`, por lo que
  aceptaba formatos que el reto pide rechazar, como `050`.
- No se comprobaba que nombre y correo cumplieran las reglas reforzadas.
- No existía límite de fecha a 18 meses.
- Las claves heredadas de objetos requerían una comprobación segura.
- No había descuento por volumen ni barra de cócteles.
- No estaban implementadas las funciones de cotización en vivo, WhatsApp,
  persistencia local ni ampliación accesible de galería.

## 3. Cambios realizados

- Endurecimiento de validación: nombre con al menos tres letras Unicode, correo
  sin puntos consecutivos, invitados en formato entero decimal sin ceros iniciales,
  fecha entre 15 días y 18 meses, y claves de paquete/tipo comprobadas con
  `Object.hasOwn`.
- Extras normalizados, sin duplicados y filtrados contra la lista permitida.
- Barra de cócteles añadida a `TARIFAS`; las opciones se generan desde esa fuente.
- Descuento del 5 % desde 200 invitados, aplicado solo al paquete y antes del
  recargo de sábado. El IGV se calcula después de descuento y recargo.
- Actualización en vivo con espera de 400 ms en campos de texto/número y errores
  visibles después del primer envío.
- Enlace de WhatsApp generado desde una función pura; usa un número ficticio
  declarado en `TARIFAS` y no incluye correo ni notas.
- Persistencia `fiestaViva.v1` limitada a tipo, paquete, extras e invitados.
- Galería con botones, `<dialog>` nativo, navegación circular, cierre con Escape
  (nativo), clic exterior y retorno del foco.
- Seis preguntas frecuentes basadas únicamente en las reglas del cotizador.
- Versiones de 400 px en JPG y WebP para las seis ilustraciones de servicios y las
  cuatro imágenes de galería. Las diez versiones WebP pesan menos de 15 KB.

## 4. Pruebas y verificaciones ejecutadas

- Pruebas automáticas: 26 superadas.
- Sintaxis: `node --check js/cotizador.js` y `node --check js/app.js`, sin errores.
- HTML: 31 identificadores únicos, un diálogo nativo y ninguna referencia local
  `src`/`href` rota.
- `srcset`: 24 referencias de imagen comprobadas; ninguna ruta rota.
- Imágenes WebP 400 px: las 10 versiones generadas pesan menos de 15 KB.

Durante la ampliación de pruebas se detectó que `050` todavía era aceptado.
Se corrigió la expresión de validación para exigir un entero decimal sin cero
inicial y la suite completa pasó después de la corrección. El detalle de salida
está en `evidencias/pruebas-cotizador.txt`.

## 5. Verificaciones pendientes

No se declara como realizado lo que no pudo comprobarse en este entorno:
- Pruebas manuales en navegador real: móvil, escritorio, lectores de pantalla,
  foco del diálogo, almacenamiento bloqueado y apertura efectiva de WhatsApp.
- Lighthouse móvil antes/después: no se encontró Lighthouse instalado; no se
  inventan puntuaciones ni métricas.
- Capturas de pantalla de cada reto: no se generaron capturas de navegador.
- Commits por reto: el ZIP de entrada no incluía `.git`; no se simula historial
  ni se inventan commits anteriores.

Para cerrar estos puntos se necesita ejecutar el sitio en un navegador con
Lighthouse y realizar las comprobaciones manuales indicadas.
