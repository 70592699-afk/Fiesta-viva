# Fiesta Viva · Sitio web con cotizador de eventos

Proyecto académico del Laboratorio 13 de Desarrollo de aplicaciones web I.
Fiesta Viva Eventos S.A.C. es una empresa ficticia creada con fines académicos.
Se conservan el diseño, los paquetes, precios e ilustraciones originales.

## Cómo ejecutarlo

1. Abrir la carpeta `fiesta-viva3` en Visual Studio Code.
2. Abrir `index.html` con Live Server o servir la carpeta desde un servidor local.
3. Ejecutar las pruebas con `node pruebas/cotizador.test.js`.

## Estructura

- `index.html`: página, formulario, galería, diálogo y preguntas frecuentes.
- `css/estilos.css`: estilos mobile-first y componentes accesibles.
- `js/cotizador.js`: tarifas, validación, cálculo y mensaje de WhatsApp (funciones puras).
- `js/app.js`: menú, extras dinámicos, cotización en vivo, persistencia y galería.
- `img/`: logotipo, favicon e ilustraciones originales más versiones optimizadas.
- `pruebas/`: pruebas automáticas del cotizador.
- `HALLAZGOS.md`: diagnóstico, cambios y verificaciones pendientes.
- `evidencias/`: salidas de pruebas y comprobaciones realizadas.

## Reglas del cotizador

- De 20 a 500 invitados.
- Reserva con al menos 15 días de anticipación y hasta 18 meses.
- Sábado: recargo del 10 % sobre paquete descontado más extras.
- Desde 200 invitados: descuento del 5 % solo sobre el paquete.
- IGV del 18 % al final del cálculo.
- Los extras se leen desde `TARIFAS.extras`; incluyen barra de cócteles (S/ 1 100).
- Las notas del cliente no se guardan en `localStorage` ni se incluyen en WhatsApp.

## Seguridad y accesibilidad

- El contenido introducido por el usuario se inserta con `createElement` y
  `textContent`; no se utiliza `innerHTML`.
- Las notas tienen un máximo de 300 caracteres y conservan saltos de línea con
  `white-space: pre-wrap`.
- La galería usa botones y un `<dialog>` nativo, con cierre por Escape y retorno
  del foco al elemento que abrió la imagen.
- El resumen anuncia el total mediante `role="status"`; el contador de notas no
  utiliza `aria-live`.
- El guardado `fiestaViva.v1` contiene únicamente tipo, paquete, extras e
  invitados. No guarda nombre, correo, fecha ni notas.

## Registro de instrucciones y uso de IA

1. Instrucción del proyecto: continuar sobre el sitio Fiesta Viva existente,
   conservando diseño, precios, imágenes y estructura.
2. Instrucción de los retos: reforzar validaciones, extras, descuento por volumen,
   cotización en vivo, notas seguras, WhatsApp, guardado local, galería accesible,
   optimización de imágenes y preguntas frecuentes.
3. Instrucción de entrega: revisar el ZIP completo, ejecutar pruebas y no inventar
   resultados, capturas, métricas ni commits.

La IA se utilizó como apoyo para revisar y modificar código. Las pruebas y
verificaciones que sí se ejecutaron se registran en `evidencias/` y `HALLAZGOS.md`.

## Tabla de verificación de afirmaciones

| Afirmación | Comprobación disponible | Estado |
|---|---|---|
| El cotizador valida los datos reforzados | 26 pruebas automáticas | Comprobado en Node |
| `050`, `1e2`, `0x20`, `+50` y `20.0` se rechazan | Pruebas automáticas | Comprobado en Node |
| El límite superior es 18 meses | Casos 23/05/2028 y 24/05/2028 | Comprobado en Node |
| Los extras duplicados no se suman | Prueba automática | Comprobado en Node |
| El descuento se aplica desde 200 invitados | Casos 199 y 200 | Comprobado en Node |
| No hay inserción `innerHTML` en el resumen | Revisión del código | Comprobado en código |
| Las 10 WebP de 400 px pesan menos de 15 KB | Tamaño de archivos | Comprobado en archivos |
| Los recursos locales y `srcset` existen | Comprobación estática | Comprobado en archivos |
| El diálogo devuelve el foco y se ve bien en móvil | Requiere navegador real | Pendiente |
| Lighthouse móvil mejora frente a la línea base | Lighthouse no disponible en este entorno | Pendiente |

## Limitaciones de esta entrega

No se recibió historial `.git`. Por tanto, no se inventaron commits por reto.
Tampoco se generaron capturas de navegador ni puntuaciones Lighthouse ficticias.
Consulta `HALLAZGOS.md` para la lista de comprobaciones manuales pendientes.
