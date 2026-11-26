/**
 * Interfaz de Fiesta Viva: menú, formulario y resumen.
 * La lógica de negocio está en cotizador.js (se carga antes que este archivo).
 *
 * Seguridad: nunca se usa innerHTML. Todo texto se inserta con textContent,
 * así lo que escriba el usuario jamás se interpreta como código HTML.
 */
'use strict';

// Función autoejecutable: mantiene las variables fuera del ámbito global.
(() => {
  /* ---------- Año del pie de página ---------- */
  document.getElementById('anio').textContent = String(new Date().getFullYear());

  /* ---------- Menú responsive ---------- */
  const botonMenu = document.getElementById('menu-boton');
  const menu = document.getElementById('menu-principal');

  // Solo si hay JavaScript se oculta el menú en móvil (sin JS queda visible).
  document.documentElement.classList.add('js');

  function abrirMenu(abierto) {
    botonMenu.setAttribute('aria-expanded', String(abierto));
    menu.classList.toggle('menu--abierto', abierto);
  }

  const menuAbierto = () => botonMenu.getAttribute('aria-expanded') === 'true';

  botonMenu.addEventListener('click', () => abrirMenu(!menuAbierto()));

  menu.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) abrirMenu(false);
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && menuAbierto()) {
      abrirMenu(false);
      botonMenu.focus();
    }
  });

  // Al pasar a pantalla grande, el menú vuelve a su estado inicial.
  window.matchMedia('(min-width: 48em)').addEventListener('change', (evento) => {
    if (evento.matches) abrirMenu(false);
  });

  /* ---------- Cotizador ---------- */
  const formulario = document.getElementById('form-cotizador');
  const resumen = document.getElementById('resumen-contenido');
  const anuncio = document.getElementById('anuncio');
  const botonCalcular = document.getElementById('boton-calcular');
  // El orden importa: el foco va al primer campo inválido.
  const CAMPOS = ['nombre', 'correo', 'tipo', 'fecha', 'invitados', 'paquete'];
  const control = (nombre) => formulario.elements.namedItem(nombre);
  let hayResultado = false;

  /** Convierte una fecha local a "AAAA-MM-DD" (sin usar UTC). */
  function fechaParaInput(fecha) {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }

  function actualizarFechaMinima() {
    control('fecha').min = fechaParaInput(calcularFechaMinima(new Date()));
  }

  /** Lee el formulario y devuelve un objeto simple. */
  function leerDatos() {
    const datos = {};
    CAMPOS.forEach((nombre) => {
      datos[nombre] = control(nombre).value.trim();
    });
    // Solo se aceptan adicionales que existan en las tarifas.
    datos.adicionales = Array
      .from(formulario.querySelectorAll('input[name="adicionales"]:checked'),
        (casilla) => casilla.value)
      .filter((clave) => Object.prototype.hasOwnProperty.call(TARIFAS.adicionales, clave));
    return datos;
  }

  /** Valida con la lógica de negocio y completa los casos propios del navegador. */
  function obtenerErrores(datos) {
    const errores = validarDatos(datos, new Date());

    // Si lo escrito no es una fecha o un número, el navegador entrega "".
    if (control('fecha').validity.badInput) {
      errores.fecha = 'La fecha ingresada no existe o está incompleta.';
    }
    if (control('invitados').validity.badInput) {
      errores.invitados = 'Ingresa un número entero entre ' +
        `${TARIFAS.invitadosMinimo} y ${TARIFAS.invitadosMaximo}.`;
    }
    return errores;
  }

  /** Muestra u oculta el error de un campo. */
  function pintarError(nombre, mensaje = '') {
    const campo = control(nombre);
    document.getElementById(`${nombre}-error`).textContent = mensaje;
    if (mensaje) {
      campo.setAttribute('aria-invalid', 'true');
    } else {
      campo.removeAttribute('aria-invalid');
    }
  }

  /** Crea un elemento y le asigna texto de forma segura. */
  function crear(etiqueta, texto, clase) {
    const elemento = document.createElement(etiqueta);
    if (texto !== undefined) elemento.textContent = texto;
    if (clase) elemento.className = clase;
    return elemento;
  }

  function mostrarMensaje(texto) {
    resumen.replaceChildren(crear('p', texto));
    hayResultado = false;
  }

  /** Construye el resumen sin interpretar HTML (protección contra XSS). */
  function mostrarCotizacion(datos, cotizacion) {
    const fragmento = document.createDocumentFragment();

    const saludo = crear('p', undefined, 'resumen__saludo');
    saludo.append(
      document.createTextNode('Hola, '),
      crear('strong', datos.nombre),
      document.createTextNode('. Este es tu presupuesto referencial.')
    );

    const fechaLegible = new Intl.DateTimeFormat('es-PE', { dateStyle: 'full' })
      .format(leerFecha(datos.fecha));

    const ficha = crear('dl', undefined, 'resumen__lista');
    const agregar = (lista, termino, valor, clase) => {
      const fila = crear('div', undefined, clase);
      fila.append(crear('dt', termino), crear('dd', valor));
      lista.append(fila);
    };
    agregar(ficha, 'Correo', datos.correo);
    agregar(ficha, 'Evento', TARIFAS.tiposEvento[datos.tipo]);
    agregar(ficha, 'Fecha', fechaLegible);

    const detalle = crear('dl', undefined, 'resumen__lista resumen__importes');
    agregar(detalle,
      `Paquete ${cotizacion.paquete} (${cotizacion.invitados} × ` +
      `${formatearSoles(cotizacion.precioPorInvitado)})`,
      formatearSoles(cotizacion.costoPaquete));
    cotizacion.detalleAdicionales.forEach((extra) => {
      agregar(detalle, extra.nombre, formatearSoles(extra.precio));
    });
    if (cotizacion.detalleAdicionales.length === 0) {
      agregar(detalle, 'Servicios adicionales', 'Ninguno');
    }
    agregar(detalle, 'Base', formatearSoles(cotizacion.base));
    if (cotizacion.esSabado) {
      agregar(detalle, 'Recargo por sábado (10 %)', formatearSoles(cotizacion.recargoSabado));
    }
    agregar(detalle, 'Subtotal', formatearSoles(cotizacion.subtotal));
    agregar(detalle, 'IGV (18 %)', formatearSoles(cotizacion.igv));
    agregar(detalle, 'Total', formatearSoles(cotizacion.total), 'resumen__total');

    fragmento.append(saludo, ficha, detalle);
    resumen.replaceChildren(fragmento);
    hayResultado = true;
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    actualizarFechaMinima(); // por si la página quedó abierta de un día a otro

    const datos = leerDatos();
    const errores = obtenerErrores(datos);
    CAMPOS.forEach((nombre) => pintarError(nombre, errores[nombre]));

    const primero = CAMPOS.find((nombre) => errores[nombre]);
    if (primero) {
      mostrarMensaje('Revisa los campos marcados para ver tu cotización.');
      control(primero).focus();
      return;
    }

    mostrarCotizacion(datos, calcularCotizacion(datos));
    // En pantallas pequeñas el resumen queda debajo: lo acercamos a la vista.
    resumen.parentElement.scrollIntoView({ block: 'nearest' });
  });

  /** Reacciona a cada cambio del usuario. */
  function alCambiar(evento) {
    const { name } = evento.target;

    // El error desaparece en cuanto el dato queda corregido.
    if (CAMPOS.includes(name) && control(name).hasAttribute('aria-invalid')) {
      pintarError(name, obtenerErrores(leerDatos())[name]);
    }
    // Un resultado anterior ya no corresponde a los datos nuevos.
    if (hayResultado) {
      mostrarMensaje('Cambiaste un dato. Pulsa «Calcular cotización» para actualizar.');
    }
  }

  formulario.addEventListener('input', alCambiar);
  formulario.addEventListener('change', alCambiar);

  /* ---------- Selección de paquete desde las tarjetas ---------- */
  document.querySelectorAll('button[data-paquete]').forEach((boton) => {
    boton.addEventListener('click', () => {
      const clave = boton.dataset.paquete;
      if (!Object.prototype.hasOwnProperty.call(TARIFAS.paquetes, clave)) return;

      const selector = control('paquete');
      selector.value = clave;
      selector.dispatchEvent(new Event('change', { bubbles: true }));
      selector.focus({ preventScroll: true });
      selector.closest('.campo').scrollIntoView({ block: 'center' });
      anuncio.textContent =
        `Paquete ${TARIFAS.paquetes[clave].nombre} seleccionado en el cotizador.`;
    });
  });

  actualizarFechaMinima();
  botonCalcular.disabled = false;
})();
