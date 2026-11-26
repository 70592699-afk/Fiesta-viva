/**
 * Lógica de negocio del cotizador de Fiesta Viva Eventos S.A.C.
 *
 * Este archivo NO accede al DOM: solo recibe datos y devuelve resultados.
 * Por eso funciona igual en el navegador y en Node.js (pruebas).
 */
'use strict';

/** Reglas y precios del negocio (en soles, sin IGV). */
const TARIFAS = Object.freeze({
  paquetes: Object.freeze({
    esencial: Object.freeze({ nombre: 'Esencial', precio: 45 }),
    clasico: Object.freeze({ nombre: 'Clásico', precio: 70 }),
    premium: Object.freeze({ nombre: 'Premium', precio: 110 })
  }),
  adicionales: Object.freeze({
    dj: Object.freeze({ nombre: 'DJ y sonido', precio: 900 }),
    fotografia: Object.freeze({ nombre: 'Fotografía y video', precio: 1200 }),
    horaLoca: Object.freeze({ nombre: 'Hora loca', precio: 650 }),
    animacion: Object.freeze({ nombre: 'Animación infantil', precio: 500 }),
    postres: Object.freeze({ nombre: 'Mesa de postres', precio: 750 })
  }),
  tiposEvento: Object.freeze({
    cumpleanos: 'Cumpleaños',
    boda: 'Boda',
    quinceanero: 'Quinceañero',
    babyShower: 'Baby shower',
    corporativo: 'Evento corporativo',
    infantil: 'Fiesta infantil'
  }),
  invitadosMinimo: 20,
  invitadosMaximo: 500,
  diasAnticipacion: 15,
  recargoSabado: 0.10,
  igv: 0.18
});

/**
 * Comprueba que una clave pertenezca realmente a un objeto.
 * Evita aceptar claves heredadas como "toString" o "__proto__".
 */
function existeClave(objeto, clave) {
  return typeof clave === 'string' &&
    Object.prototype.hasOwnProperty.call(objeto, clave);
}

/** Convierte a texto sin espacios sobrantes; null y undefined quedan vacíos. */
function limpiarTexto(valor) {
  return valor === null || valor === undefined ? '' : String(valor).trim();
}

/** Redondea un importe a dos decimales corrigiendo el error binario. */
function redondear(monto) {
  return Math.round(monto * 100 * (1 + Number.EPSILON)) / 100;
}

/**
 * Lee una fecha "AAAA-MM-DD" como fecha LOCAL.
 * (new Date('2026-12-12') se interpreta en UTC y en Perú daría el día 11).
 * Devuelve null si el formato es incorrecto o la fecha no existe.
 */
function leerFecha(texto) {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpiarTexto(texto));
  if (!partes) return null;

  const anio = Number(partes[1]);
  const mes = Number(partes[2]) - 1; // En JavaScript enero es 0
  const dia = Number(partes[3]);
  const fecha = new Date(anio, mes, dia);

  // JavaScript convierte el 30 de febrero en marzo: aquí lo detectamos.
  const existe = fecha.getFullYear() === anio &&
    fecha.getMonth() === mes &&
    fecha.getDate() === dia;

  return existe ? fecha : null;
}

/** Primera fecha que se puede reservar: hoy + 15 días calendario. */
function calcularFechaMinima(hoy) {
  return new Date(
    hoy.getFullYear(),
    hoy.getMonth(),
    hoy.getDate() + TARIFAS.diasAnticipacion
  );
}

/** Devuelve el número de invitados si es válido; en otro caso, null. */
function leerInvitados(valor) {
  const texto = limpiarTexto(valor);
  if (!/^\d+$/.test(texto)) return null; // rechaza vacío, texto y decimales

  const numero = Number(texto);
  const enRango = numero >= TARIFAS.invitadosMinimo &&
    numero <= TARIFAS.invitadosMaximo;

  return enRango ? numero : null;
}

/**
 * Valida los datos del formulario.
 * @param {object} datos nombre, correo, tipo, fecha, invitados, paquete.
 * @param {Date} [hoy] fecha de referencia (las pruebas usan una fija).
 * @returns {object} un mensaje por cada campo con error; {} si todo es válido.
 */
function validarDatos(datos, hoy = new Date()) {
  const entrada = datos || {};
  const errores = {};

  const nombre = limpiarTexto(entrada.nombre);
  if (!nombre) {
    errores.nombre = 'Ingresa tu nombre completo.';
  } else if (nombre.length < 3) {
    errores.nombre = 'El nombre debe tener al menos 3 caracteres.';
  }

  const correo = limpiarTexto(entrada.correo);
  if (!correo) {
    errores.correo = 'Ingresa tu correo electrónico.';
  } else if (!/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(correo)) {
    errores.correo = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
  }

  if (!existeClave(TARIFAS.tiposEvento, entrada.tipo)) {
    errores.tipo = 'Selecciona el tipo de evento.';
  }

  const textoFecha = limpiarTexto(entrada.fecha);
  const fecha = leerFecha(textoFecha);
  if (!textoFecha) {
    errores.fecha = 'Selecciona la fecha del evento.';
  } else if (!fecha) {
    errores.fecha = 'La fecha ingresada no existe.';
  } else if (fecha < calcularFechaMinima(hoy)) {
    errores.fecha = 'La fecha debe tener al menos ' +
      TARIFAS.diasAnticipacion + ' días de anticipación.';
  }

  if (!limpiarTexto(entrada.invitados)) {
    errores.invitados = 'Ingresa el número de invitados.';
  } else if (leerInvitados(entrada.invitados) === null) {
    errores.invitados = 'Ingresa un número entero entre ' +
      TARIFAS.invitadosMinimo + ' y ' + TARIFAS.invitadosMaximo + '.';
  }

  if (!existeClave(TARIFAS.paquetes, entrada.paquete)) {
    errores.paquete = 'Selecciona un paquete.';
  }

  return errores;
}

/**
 * Calcula la cotización. Los datos deben haberse validado antes; aun así,
 * se rechaza cualquier valor que impida hacer un cálculo correcto.
 * Los adicionales desconocidos o repetidos se ignoran.
 */
function calcularCotizacion(datos) {
  const entrada = datos || {};
  const fecha = leerFecha(entrada.fecha);
  const invitados = leerInvitados(entrada.invitados);

  if (!existeClave(TARIFAS.paquetes, entrada.paquete) ||
      invitados === null || fecha === null) {
    throw new Error('Datos no válidos: no se puede calcular la cotización.');
  }

  const paquete = TARIFAS.paquetes[entrada.paquete];
  const seleccion = Array.isArray(entrada.adicionales) ? entrada.adicionales : [];
  const detalleAdicionales = [...new Set(seleccion)]
    .filter((clave) => existeClave(TARIFAS.adicionales, clave))
    .map((clave) => ({ clave, ...TARIFAS.adicionales[clave] }));

  const costoPaquete = redondear(paquete.precio * invitados);
  const costoAdicionales = redondear(
    detalleAdicionales.reduce((suma, extra) => suma + extra.precio, 0)
  );
  const base = redondear(costoPaquete + costoAdicionales);
  const esSabado = fecha.getDay() === 6;
  const recargoSabado = esSabado ? redondear(base * TARIFAS.recargoSabado) : 0;
  const subtotal = redondear(base + recargoSabado);
  const igv = redondear(subtotal * TARIFAS.igv);
  const total = redondear(subtotal + igv);

  return {
    paquete: paquete.nombre,
    precioPorInvitado: paquete.precio,
    invitados,
    costoPaquete,
    detalleAdicionales,
    costoAdicionales,
    base,
    esSabado,
    recargoSabado,
    subtotal,
    igv,
    total
  };
}

const formateadorSoles = new Intl.NumberFormat('es-PE', {
  style: 'currency',
  currency: 'PEN',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

/** Muestra un monto como moneda peruana, por ejemplo S/ 19,859.40. */
function formatearSoles(monto) {
  return formateadorSoles.format(monto);
}

// Solo Node.js define "module": así el navegador no muestra errores.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    TARIFAS,
    validarDatos,
    calcularCotizacion,
    formatearSoles,
    leerFecha,
    calcularFechaMinima,
    redondear
  };
}
