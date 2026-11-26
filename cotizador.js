// =========================================================
// Fiesta Viva · cotizador.js
// Reglas de negocio puras: no accede al DOM.
// =========================================================

const TARIFAS = {
  tipos: {
    cumpleanos: "Cumpleaños",
    boda: "Boda",
    quinceanero: "Quinceañero",
    babyshower: "Baby shower",
    corporativo: "Evento corporativo",
    infantil: "Fiesta infantil",
  },
  paquetes: {
    esencial: { nombre: "Esencial", precio: 45 },
    clasico: { nombre: "Clásico", precio: 70 },
    premium: { nombre: "Premium", precio: 110 },
  },
  extras: {
    dj: { nombre: "DJ y sonido", precio: 900 },
    foto: { nombre: "Fotografía y video", precio: 1200 },
    horaLoca: { nombre: "Hora loca", precio: 650 },
    animacion: { nombre: "Animación infantil", precio: 500 },
    postres: { nombre: "Mesa de postres", precio: 750 },
    barra: { nombre: "Barra de cócteles", precio: 1100 },
  },
  minInvitados: 20,
  maxInvitados: 500,
  diasAnticipacion: 15,
  mesesMaximos: 18,
  descuentoVolumen: 0.05,
  minimoDescuento: 200,
  recargoSabado: 0.10,
  igv: 0.18,
  whatsapp: "51930941513", // Número ficticio para demostración académica.
};

const PATRON_CORREO = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]{2,})+$/;
const PATRON_NOMBRE = /^[\p{L}][\p{L}\s'’-]*$/u;

function redondear(valor) {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

function leerFecha(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto || "")) return null;
  const [a, m, d] = texto.split("-").map(Number);
  const fecha = new Date(a, m - 1, d);
  return fecha.getFullYear() === a && fecha.getMonth() === m - 1 && fecha.getDate() === d
    ? fecha : null;
}

function sumarMeses(fecha, meses) {
  const resultado = new Date(fecha.getFullYear(), fecha.getMonth(), 1);
  const ultimoDia = new Date(fecha.getFullYear(), fecha.getMonth() + meses + 1, 0).getDate();
  resultado.setMonth(fecha.getMonth() + meses, Math.min(fecha.getDate(), ultimoDia));
  return resultado;
}

function diasEntre(desde, hasta) {
  const inicio = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate());
  const fin = new Date(hasta.getFullYear(), hasta.getMonth(), hasta.getDate());
  return Math.round((fin - inicio) / 86400000);
}

function validarDatos(datos, hoy = new Date()) {
  const errores = {};
  const nombre = String(datos.nombre ?? "").trim();
  const correo = String(datos.correo ?? "").trim();

  if ([...nombre.matchAll(/\p{L}/gu)].length < 3 || !PATRON_NOMBRE.test(nombre)) {
    errores.nombre = "Escribe un nombre válido con al menos 3 letras.";
  }
  if (!PATRON_CORREO.test(correo) || correo.includes("..")) {
    errores.correo = "Escribe un correo válido, por ejemplo ana@correo.com.";
  }
  if (!Object.hasOwn(TARIFAS.tipos, datos.tipo)) {
    errores.tipo = "Selecciona el tipo de evento.";
  }

  const fecha = leerFecha(datos.fecha);
  if (!fecha) {
    errores.fecha = "Selecciona una fecha válida.";
  } else {
    if (diasEntre(hoy, fecha) < TARIFAS.diasAnticipacion) {
      errores.fecha = `Reservamos con al menos ${TARIFAS.diasAnticipacion} días de anticipación.`;
    } else if (fecha > sumarMeses(hoy, TARIFAS.mesesMaximos)) {
      errores.fecha = `La fecha no puede superar ${TARIFAS.mesesMaximos} meses de anticipación.`;
    }
  }

  const textoInvitados = String(datos.invitados ?? "").trim();
  const invitados = Number(textoInvitados);
  if (!/^(?:0|[1-9]\d*)$/.test(textoInvitados) || !Number.isSafeInteger(invitados) ||
      invitados < TARIFAS.minInvitados || invitados > TARIFAS.maxInvitados) {
    errores.invitados = `Ingresa un número entero entre ${TARIFAS.minInvitados} y ${TARIFAS.maxInvitados}.`;
  }
  if (!Object.hasOwn(TARIFAS.paquetes, datos.paquete)) {
    errores.paquete = "Selecciona un paquete.";
  }
  return errores;
}

function normalizarExtras(extras) {
  return [...new Set((Array.isArray(extras) ? extras : []).filter(
    (clave) => typeof clave === "string" && Object.hasOwn(TARIFAS.extras, clave)
  ))];
}

function calcularCotizacion(datos) {
  if (!Object.hasOwn(TARIFAS.paquetes, datos.paquete) ||
      !Object.hasOwn(TARIFAS.tipos, datos.tipo)) {
    throw new TypeError("El tipo de evento o paquete no es válido.");
  }
  const paquete = TARIFAS.paquetes[datos.paquete];
  const invitados = Number(String(datos.invitados).trim());
  if (!Number.isInteger(invitados) || invitados < TARIFAS.minInvitados || invitados > TARIFAS.maxInvitados) {
    throw new RangeError("La cantidad de invitados no es válida.");
  }

  const detalle = [];
  const base = redondear(paquete.precio * invitados);
  detalle.push({ concepto: `Paquete ${paquete.nombre} × ${invitados} invitados`, monto: base });

  const descuento = invitados >= TARIFAS.minimoDescuento
    ? redondear(base * TARIFAS.descuentoVolumen) : 0;
  if (descuento > 0) detalle.push({ concepto: "Descuento por volumen (5 %)", monto: -descuento });

  let extras = 0;
  for (const clave of normalizarExtras(datos.extras)) {
    const extra = TARIFAS.extras[clave];
    extras += extra.precio;
    detalle.push({ concepto: extra.nombre, monto: extra.precio });
  }

  const fecha = leerFecha(datos.fecha);
  const esSabado = fecha !== null && fecha.getDay() === 6;
  const baseConDescuento = base - descuento;
  const recargo = esSabado ? redondear((baseConDescuento + extras) * TARIFAS.recargoSabado) : 0;
  if (recargo > 0) detalle.push({ concepto: "Recargo por sábado (10 %)", monto: recargo });

  const subtotal = redondear(baseConDescuento + extras + recargo);
  const igv = redondear(subtotal * TARIFAS.igv);
  const total = redondear(subtotal + igv);
  return {
    tipo: TARIFAS.tipos[datos.tipo], detalle, base, descuento, extras,
    recargo, subtotal, igv, total, esSabado,
  };
}

function crearMensajeWhatsApp(datos, cotizacion) {
  const extras = normalizarExtras(datos.extras)
    .map((clave) => TARIFAS.extras[clave].nombre).join(", ") || "Ninguno";
  return [
    "Hola, Fiesta Viva. Quisiera consultar esta cotización:",
    `Nombre: ${String(datos.nombre).trim()}`,
    `Evento: ${cotizacion.tipo}`,
    `Fecha: ${datos.fecha}`,
    `Invitados: ${String(datos.invitados).trim()}`,
    `Paquete: ${TARIFAS.paquetes[datos.paquete].nombre}`,
    `Adicionales: ${extras}`,
    `Total referencial: ${formatearSoles(cotizacion.total)}`,
  ].join("\n");
}

function formatearSoles(monto) {
  return new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(monto);
}

if (typeof module !== "undefined") {
  module.exports = {
    TARIFAS, validarDatos, calcularCotizacion, formatearSoles, leerFecha,
    normalizarExtras, crearMensajeWhatsApp, sumarMeses,
  };
}
