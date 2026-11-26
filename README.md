# Fiesta Viva Eventos S.A.C.

**Desarrollo de Aplicaciones Web I · Semana 13 · Laboratorio N.° 13**
Docente: Mag. Charles García Donayres

> Empresa **ficticia**, creada con fines académicos.

## 1. Descripción
Página web responsive de una empresa de organización de eventos en Lima. Presenta servicios,
paquetes y galería, e incluye un cotizador con validaciones y cálculo de recargo e IGV.

## 2. Tecnologías
HTML5, CSS3 y JavaScript puro, sin frameworks ni librerías externas.
Desarrollo con Visual Studio Code y Live Server; pruebas con Node.js 18 o superior.

## 3. Estructura
```text
fiesta-viva/
├── .github/copilot-instructions.md
├── css/estilos.css
├── evidencias/               capturas de evidencia
├── img/                      imágenes del laboratorio (26 archivos)
├── js/cotizador.js           lógica de negocio (sin DOM)
├── js/app.js                 interfaz
├── pruebas/cotizador.test.js 10 pruebas automáticas
├── herramientas/verificar-imagenes.js
├── index.html
└── README.md
```

## 4. Requisitos
- Google Chrome o Microsoft Edge actualizado.
- Visual Studio Code con la extensión **Live Server**.
- Node.js 18 o superior (pruebas y verificación de imágenes).
- Las 26 imágenes originales copiadas en `img/`.

## 5. Abrir con Live Server
1. En VS Code: **Archivo > Abrir carpeta** y elige `fiesta-viva`.
2. Instala la extensión *Live Server* desde el panel de extensiones.
3. Clic derecho en `index.html` > **Open with Live Server**.

## 6. Pruebas
```bash
node pruebas/cotizador.test.js
node herramientas/verificar-imagenes.js
```
La primera debe mostrar `10 superadas, 0 falladas`. La segunda confirma que no falte
ninguna imagen y que los anchos de `srcset` (800w y 1600w) sean los reales.

## 7. Reglas del cotizador
| Concepto | Regla |
|---|---|
| Paquetes (por invitado, sin IGV) | Esencial S/ 45 · Clásico S/ 70 · Premium S/ 110 |
| Adicionales | DJ y sonido S/ 900 · Fotografía y video S/ 1,200 · Hora loca S/ 650 · Animación infantil S/ 500 · Mesa de postres S/ 750 |
| Invitados | Entero entre 20 y 500 |
| Fecha | Debe existir y tener 15 días o más de anticipación |
| Sábado | Recargo de 10 % sobre paquete + adicionales |
| IGV | 18 % sobre el subtotal (incluye el recargo) |
| Validaciones | Nombre (3 caracteres o más), correo, tipo y paquete obligatorios |

```text
costo paquete = precio × invitados
base          = costo paquete + adicionales
recargo       = base × 0.10 (solo sábado)
subtotal      = base + recargo
IGV           = subtotal × 0.18
total         = subtotal + IGV
```

**Ejemplo:** sábado 12/12/2026, Premium, 120 invitados, DJ y fotografía:
13,200 + 900 + 1,200 = 15,300; recargo 1,530; subtotal 16,830; IGV 3,029.40;
**total S/ 19,859.40**.

> El formulario compara con la fecha actual: el 12/12/2026 solo se acepta hasta el
> 27/11/2026. Después, usa otro sábado con al menos 15 días de anticipación (el importe es
> el mismo). Las pruebas usan una fecha fija (23/11/2026) y no cambian.

## 8. Decisiones técnicas
- **Dos archivos JavaScript:** la lógica se prueba en Node sin navegador.
- **Fechas locales:** `new Date('2026-12-12')` se interpreta en UTC y en Perú daría el día 11.
  Por eso se usa `new Date(año, mes, día)` y se compara el resultado para detectar fechas inexistentes.
- **Redondeo:** `redondear()` evita errores binarios como `0.1 + 0.2`.
- **Resultado desactualizado:** si cambia un dato, el resumen anterior se retira.
  No es cálculo automático: hay que pulsar el botón.
- **Imágenes:** `<picture>` ofrece WebP y deja JPG como alternativa; `aspect-ratio` y
  `object-fit` evitan deformaciones. Solo el hero tiene dos anchos, así que solo él usa
  varios tamaños en `srcset` con `sizes`.
- **Sin JavaScript:** el menú sigue visible y el cotizador queda deshabilitado con un aviso.

## 9. Prevención de XSS
**XSS (Cross-Site Scripting)** ocurre cuando una página interpreta como código un texto que
escribió un atacante. Ejemplo: `<img src=x onerror=alert(1)>` insertado con `innerHTML`
ejecutaría JavaScript.

Cómo se evitó:
- No se usa `innerHTML`. El resumen se arma con `createElement`, `textContent`,
  `createTextNode`, `DocumentFragment` y `replaceChildren`.
- Los datos se validan antes de calcular.
- Tipo, paquete y adicionales se comprueban contra las claves de `TARIFAS`.

**Demostración:** escribe el ejemplo anterior como nombre, completa lo demás y calcula.
Se verá como texto y no se ejecutará nada.

La validación en el navegador no sustituye la validación en un servidor. Este proyecto no
envía ni guarda datos.

## 10. Accesibilidad
HTML semántico, enlace «Saltar al contenido», etiquetas asociadas, foco visible, menú con
`aria-expanded` y `aria-controls` (cierra con Escape), errores con `aria-invalid` y
`aria-describedby`, resumen con `aria-live` y respeto a «reducir movimiento».
El objetivo es WCAG 2.2 AA; **no se ha realizado una auditoría formal** (por ejemplo,
Lighthouse o un lector de pantalla).

## 11. Uso de inteligencia artificial y prompts
Se usó **Claude (Anthropic)** para generar el código, los textos, las pruebas y esta
documentación a partir de las especificaciones del laboratorio.

Resumen del prompt principal:
> «Actúa como desarrollador web senior y construye la web de Fiesta Viva con HTML, CSS y
> JavaScript puro: secciones obligatorias, cotizador con reglas exactas, prevención de XSS,
> diez pruebas con node:assert, diseño mobile-first, accesibilidad y uso exclusivo de las
> imágenes proporcionadas».

**Revisión del equipo (completar antes de entregar):**
- [ ] Revisamos los textos, incluidas las características de cada paquete (propuestas por la IA).
- [ ] Revisamos el código y podemos explicarlo.
- [ ] Ejecutamos las pruebas en nuestro equipo.
- [ ] Añadimos aquí otros prompts que hayamos usado.

## 12. Correcciones al código generado por IA
Detectadas al revisar la primera versión en Chrome:

| Problema | Corrección |
|---|---|
| El resumen fijo tenía desplazamiento interno y podía ocultar el total | Se quitó la posición fija y la altura máxima |
| La altura del hero podía recortar demasiado la ilustración en pantallas anchas | La altura ahora crece con el ancho y se ajustó `object-position` |
| Quedaba un selector CSS de foco sin utilidad | Se eliminó |

_Agrega las correcciones que haga tu equipo._

## 13. Imágenes
Las imágenes son **ilustraciones de referencia**, no fotografías de eventos reales.
Solo se utilizan los recursos entregados en el laboratorio.

## 14. Git
```bash
git init
git add .
git commit -m "feat: landing de Fiesta Viva con cotizador"
```
