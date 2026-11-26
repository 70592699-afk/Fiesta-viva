// Pruebas del cotizador · ejecutar con: node pruebas/cotizador.test.js
const assert = require("node:assert/strict");
const {
  TARIFAS, validarDatos, calcularCotizacion, formatearSoles,
  normalizarExtras, crearMensajeWhatsApp,
} = require("../js/cotizador.js");

const HOY = new Date(2026, 10, 23);
const base = {
  nombre: "Ana Torres", correo: "ana@correo.com", tipo: "cumpleanos",
  fecha: "2026-12-18", invitados: "50", paquete: "clasico", extras: [],
};
let n = 0;
function prueba(nombre, fn) {
  fn(); n++; console.log("✔ " + nombre);
}

prueba("Datos correctos: sin errores", () => assert.deepEqual(validarDatos(base, HOY), {}));
prueba("Nombre corto y correo inválido", () => {
  const e = validarDatos({ ...base, nombre: " Al ", correo: "ana@correo" }, HOY);
  assert.ok(e.nombre && e.correo);
});
prueba("Tipo de evento no seleccionado", () => assert.ok(validarDatos({ ...base, tipo: "" }, HOY).tipo));
prueba("Fecha con menos de 15 días", () => {
  assert.ok(validarDatos({ ...base, fecha: "2026-12-07" }, HOY).fecha);
  assert.ok(!validarDatos({ ...base, fecha: "2026-12-08" }, HOY).fecha);
});
prueba("Fecha inexistente", () => assert.ok(validarDatos({ ...base, fecha: "2027-02-30" }, HOY).fecha));
prueba("Límites de invitados", () => {
  for (const v of ["19", "501", "45.5", "", "abc"]) assert.ok(validarDatos({ ...base, invitados: v }, HOY).invitados);
  for (const v of ["20", "500"]) assert.ok(!validarDatos({ ...base, invitados: v }, HOY).invitados);
});
prueba("Cálculo viernes: paquete clásico 50 invitados", () => {
  const c = calcularCotizacion(base);
  assert.equal(c.subtotal, 3500); assert.equal(c.igv, 630); assert.equal(c.total, 4130);
  assert.equal(c.esSabado, false);
});
prueba("Cálculo sábado: Premium 120 + DJ y fotografía", () => {
  const c = calcularCotizacion({ ...base, fecha: "2026-12-19", invitados: "120", paquete: "premium", extras: ["dj", "foto"] });
  assert.equal(c.subtotal, 16830); assert.equal(c.igv, 3029.4); assert.equal(c.total, 19859.4);
});
prueba("Extras desconocidos se ignoran", () => assert.equal(calcularCotizacion({ ...base, extras: ["dj", "fuegosArtificiales"] }).subtotal, 4400));
prueba("Formato de moneda peruana", () => assert.match(formatearSoles(19859.4), /^S\/\s19,859\.40$/));
prueba("Invitados rechaza notación, hexadecimal, ceros, signo y decimales", () => {
  for (const v of ["1e2", "0x20", "050", "+50", "20.0"]) assert.ok(validarDatos({ ...base, invitados: v }, HOY).invitados, v);
});
prueba("Invitados acepta espacios alrededor del entero", () => assert.ok(!validarDatos({ ...base, invitados: " 50 " }, HOY).invitados));
prueba("Extras duplicados se cuentan una sola vez", () => {
  const c = calcularCotizacion({ ...base, extras: ["dj", "dj", "foto", "dj"] });
  assert.equal(c.extras, 2100); assert.equal(c.detalle.filter(x => x.concepto === "DJ y sonido").length, 1);
});
prueba("Claves desconocidas y heredadas no se aceptan como extras", () => {
  assert.deepEqual(normalizarExtras(["toString", "constructor", "__proto__", "dj"]), ["dj"]);
});
prueba("Paquete y evento con claves heredadas se rechazan", () => {
  assert.ok(validarDatos({ ...base, paquete: "constructor" }, HOY).paquete);
  assert.ok(validarDatos({ ...base, tipo: "toString" }, HOY).tipo);
  assert.throws(() => calcularCotizacion({ ...base, paquete: "constructor" }), TypeError);
});
prueba("Fecha máxima: 23/05/2028 válida", () => assert.ok(!validarDatos({ ...base, fecha: "2028-05-23" }, HOY).fecha));
prueba("Fecha máxima: 24/05/2028 inválida", () => assert.ok(validarDatos({ ...base, fecha: "2028-05-24" }, HOY).fecha));
prueba("Nombre solo números y nombre de dos letras se rechazan", () => {
  assert.ok(validarDatos({ ...base, nombre: "123" }, HOY).nombre);
  assert.ok(validarDatos({ ...base, nombre: "Al" }, HOY).nombre);
});
prueba("Nombre con tildes y ñ se acepta", () => assert.ok(!validarDatos({ ...base, nombre: "José Ñandú" }, HOY).nombre));
prueba("Correo con dos puntos seguidos se rechaza", () => assert.ok(validarDatos({ ...base, correo: "ana@correo..com" }, HOY).correo));
prueba("Descuento no se aplica a 199 invitados", () => {
  const c = calcularCotizacion({ ...base, invitados: "199" });
  assert.equal(c.descuento, 0); assert.equal(c.base, 13930);
});
prueba("Descuento del 5 % se aplica a 200 invitados solo al paquete", () => {
  const c = calcularCotizacion({ ...base, invitados: "200", extras: ["dj"] });
  assert.equal(c.base, 14000); assert.equal(c.descuento, 700);
  assert.equal(c.subtotal, 14200); assert.equal(c.igv, 2556); assert.equal(c.total, 16756);
});
prueba("Barra de cócteles está en la fuente TARIFAS", () => {
  assert.equal(TARIFAS.extras.barra.precio, 1100);
  assert.equal(calcularCotizacion({ ...base, extras: ["barra"] }).extras, 1100);
});
prueba("Mensaje WhatsApp no incluye correo ni notas", () => {
  const msg = crearMensajeWhatsApp({ ...base, correo: "privado@correo.com", notas: "dato privado" }, calcularCotizacion(base));
  assert.ok(msg.includes("Ana Torres")); assert.ok(!msg.includes("privado"));
});
prueba("Número de WhatsApp de demostración definido en TARIFAS", () => assert.match(TARIFAS.whatsapp, /^\d{10,15}$/));
prueba("Descuento se aplica antes del recargo sabatino", () => {
  const c = calcularCotizacion({ ...base, fecha: "2026-12-19", invitados: "200", paquete: "clasico" });
  assert.equal(c.descuento, 700);
  assert.equal(c.recargo, 1330); // (14 000 - 700) × 10 %
  assert.equal(c.subtotal, 14630);
});

console.log(`\n${n} pruebas superadas`);
