/**
 * Pruebas automáticas del cotizador.
 * Ejecutar desde la carpeta del proyecto:  node pruebas/cotizador.test.js
 */
'use strict';

const assert = require('node:assert');
const {
  validarDatos,
  calcularCotizacion,
  formatearSoles
} = require('../js/cotizador.js');

// Fecha fija (23 de noviembre de 2026) para que el resultado no cambie con los días.
const HOY = new Date(2026, 10, 23);

/** Datos correctos; cada prueba cambia solo lo que necesita. */
function datosValidos(cambios = {}) {
  return {
    nombre: 'María Torres',
    correo: 'maria@correo.com',
    tipo: 'boda',
    fecha: '2026-12-12',
    invitados: '120',
    paquete: 'premium',
    adicionales: ['dj', 'fotografia'],
    ...cambios
  };
}

const errores = (cambios) => validarDatos(datosValidos(cambios), HOY);

let superadas = 0;
let falladas = 0;

function prueba(nombre, comprobacion) {
  try {
    comprobacion();
    superadas += 1;
    console.log(`  OK     ${nombre}`);
  } catch (error) {
    falladas += 1;
    console.log(`  FALLA  ${nombre}\n         ${error.message}`);
  }
}

console.log('Pruebas del cotizador de Fiesta Viva\n');

prueba('1. Datos válidos: no hay errores', () => {
  assert.deepStrictEqual(errores(), {});
});

prueba('2. Nombre corto y correo inválido se rechazan', () => {
  const resultado = errores({ nombre: 'Al', correo: 'correo-sin-arroba' });
  assert.ok(resultado.nombre);
  assert.ok(resultado.correo);
});

prueba('3. Tipo de evento vacío se rechaza', () => {
  assert.ok(errores({ tipo: '' }).tipo);
});

prueba('4. Con 14 días falla y con 15 días pasa', () => {
  assert.ok(errores({ fecha: '2026-12-07' }).fecha);
  assert.strictEqual(errores({ fecha: '2026-12-08' }).fecha, undefined);
});

prueba('5. La fecha inexistente 2027-02-30 se rechaza', () => {
  assert.match(errores({ fecha: '2027-02-30' }).fecha, /no existe/);
});

prueba('6. Límites y formato del número de invitados', () => {
  for (const invalido of ['19', '501', '45.5', 'veinte', '']) {
    assert.ok(errores({ invitados: invalido }).invitados, `Debió fallar: "${invalido}"`);
  }
  for (const valido of ['20', '500']) {
    assert.strictEqual(errores({ invitados: valido }).invitados, undefined,
      `Debió pasar: ${valido}`);
  }
});

prueba('7. Viernes, Clásico, 50 invitados y sin extras', () => {
  const c = calcularCotizacion(datosValidos({
    fecha: '2026-12-11', paquete: 'clasico', invitados: '50', adicionales: []
  }));
  assert.strictEqual(c.esSabado, false);
  assert.strictEqual(c.recargoSabado, 0);
  assert.strictEqual(c.subtotal, 3500);
  assert.strictEqual(c.igv, 630);
  assert.strictEqual(c.total, 4130);
});

prueba('8. Sábado, Premium, 120 invitados, DJ y fotografía', () => {
  const c = calcularCotizacion(datosValidos());
  assert.strictEqual(c.esSabado, true);
  assert.strictEqual(c.recargoSabado, 1530);
  assert.strictEqual(c.subtotal, 16830);
  assert.strictEqual(c.igv, 3029.4);
  assert.strictEqual(c.total, 19859.4);
});

prueba('9. Los extras desconocidos se ignoran', () => {
  const normal = calcularCotizacion(datosValidos());
  const alterado = calcularCotizacion(datosValidos({
    adicionales: ['dj', 'fotografia', 'gratis', 'toString', '__proto__', '<script>']
  }));
  assert.deepStrictEqual(alterado, normal);
});

prueba('10. Formato monetario es-PE con dos decimales', () => {
  const esperado = new Intl.NumberFormat('es-PE', {
    style: 'currency', currency: 'PEN', minimumFractionDigits: 2
  }).format(19859.4);
  const texto = formatearSoles(19859.4);

  assert.strictEqual(texto, esperado);
  // \s también reconoce los espacios Unicode que inserta Intl.
  assert.match(texto, /^S\/\s*19,859\.40$/u);
});

console.log(`\nResultado: ${superadas} superadas, ${falladas} falladas.`);
// Código de salida distinto de cero si algo falla (útil en GitHub).
process.exitCode = falladas === 0 ? 0 : 1;
