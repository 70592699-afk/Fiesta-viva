# Instrucciones para asistentes de IA: Fiesta Viva Eventos S.A.C.

Proyecto académico (Desarrollo de Aplicaciones Web I, Laboratorio 13). La empresa es ficticia.

## Tecnologías
- Solo HTML5, CSS3 y JavaScript puro. Sin frameworks ni librerías externas.
- Pruebas con `node:assert` en Node.js 18 o superior.

## Arquitectura
- `js/cotizador.js`: reglas de negocio. No accede al DOM. Exporta solo si existe `module`.
- `js/app.js`: interfaz. Se carga después de `cotizador.js`.
- `css/estilos.css`: estilos mobile-first con las variables de la paleta oficial.

## Seguridad
- Prohibido `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write` y `eval`.
- Usar `createElement`, `textContent`, `createTextNode`, `DocumentFragment` y `replaceChildren`.
- Validar antes de calcular; comprobar claves con `Object.prototype.hasOwnProperty.call`.

## Reglas del cotizador
- Paquetes por invitado: Esencial 45, Clásico 70, Premium 110 (sin IGV).
- Invitados: enteros de 20 a 500. Anticipación mínima: 15 días.
- Sábado: +10 % sobre paquete + adicionales. IGV: 18 % sobre el subtotal.
- Fechas locales (nunca `new Date('AAAA-MM-DD')`).
- Si cambia una tarifa, actualizar también `index.html` y las pruebas.

## Imágenes
- Usar exclusivamente los archivos de `img/`, sin renombrarlos, descargarlos ni generarlos.

## Calidad
- HTML semántico, foco visible, teclado, `aria-*` (objetivo WCAG 2.2 AA).
- Ejecutar `node pruebas/cotizador.test.js` antes de dar un cambio por terminado.
