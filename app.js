// =========================================================
// Fiesta Viva · app.js
// Interfaz, accesibilidad, persistencia y galería.
// =========================================================

const botonMenu = document.querySelector(".menu-boton");
const menu = document.getElementById("menu-principal");

botonMenu?.addEventListener("click", () => {
  const abierto = menu.classList.toggle("abierto");
  botonMenu.setAttribute("aria-expanded", String(abierto));
  botonMenu.querySelector(".visualmente-oculto").textContent = abierto ? "Cerrar menú" : "Abrir menú";
});
menu?.addEventListener("click", (evento) => {
  if (evento.target.closest("a")) {
    menu.classList.remove("abierto");
    botonMenu.setAttribute("aria-expanded", "false");
  }
});

const formulario = document.getElementById("form-cotizacion");
const resultado = document.getElementById("resultado");
const campoNotas = document.getElementById("notas-cliente");
const contadorNotas = document.getElementById("contador-notas");
const CAMPOS = ["nombre", "correo", "tipo", "fecha", "invitados"];
const CLAVE_GUARDADO = "fiestaViva.v1";
let intentoEnvio = false;
let temporizadorVista = null;
let ultimaCotizacion = null;
let ultimosDatos = null;

function crear(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function leerFormulario() {
  const datos = new FormData(formulario);
  return {
    nombre: datos.get("nombre") || "",
    correo: datos.get("correo") || "",
    tipo: datos.get("tipo") || "",
    fecha: datos.get("fecha") || "",
    invitados: datos.get("invitados") || "",
    paquete: datos.get("paquete") || "",
    extras: datos.getAll("extras"),
    notas: datos.get("notas") || "",
  };
}

function mostrarErrores(errores, enfocar = false) {
  for (const campo of CAMPOS) {
    const entrada = document.getElementById(campo);
    const mensaje = document.getElementById("error-" + campo);
    if (!entrada || !mensaje) continue;
    const texto = errores[campo] || "";
    mensaje.textContent = texto;
    entrada.setAttribute("aria-invalid", texto ? "true" : "false");
  }
  const primero = CAMPOS.find((campo) => errores[campo]);
  if (enfocar && primero) document.getElementById(primero).focus();
}

function mostrarResumen(datos, cotizacion) {
  const saludo = crear("p", "", `Hola, ${datos.nombre.trim()}. Esta es tu cotización para: ${cotizacion.tipo}.`);
  const tabla = crear("table", "resumen__tabla");
  const cuerpo = document.createElement("tbody");
  const filas = [
    ...cotizacion.detalle.map((d) => [d.concepto, d.monto]),
    ["Subtotal", cotizacion.subtotal],
    ["IGV (18 %)", cotizacion.igv],
  ];
  for (const [concepto, monto] of filas) {
    const fila = document.createElement("tr");
    fila.append(crear("td", "", concepto), crear("td", "", formatearSoles(monto)));
    cuerpo.append(fila);
  }
  tabla.append(cuerpo);
  const total = crear("p", "resumen__total", "Total: " + formatearSoles(cotizacion.total));
  total.setAttribute("role", "status");
  total.setAttribute("aria-atomic", "true");
  const nota = crear("p", "resumen__nota", "Precio referencial. Te enviaremos la propuesta final a " + datos.correo.trim() + ".");
  const nodos = [saludo, tabla, total, nota];

  const notasLimpias = String(datos.notas ?? "").trim();
  if (notasLimpias) {
    const bloque = crear("div", "resumen__notas");
    bloque.append(crear("h4", "resumen__notas-titulo", "Tus notas"));
    bloque.append(crear("p", "resumen__notas-texto", notasLimpias));
    nodos.push(bloque);
  }

  const whatsapp = crear("a", "boton boton--claro boton--ancho", "Consultar por WhatsApp");
  whatsapp.href = `https://wa.me/${TARIFAS.whatsapp}?text=${encodeURIComponent(crearMensajeWhatsApp(datos, cotizacion))}`;
  whatsapp.target = "_blank";
  whatsapp.rel = "noopener noreferrer";
  whatsapp.setAttribute("aria-label", "Abrir WhatsApp con el resumen de la cotización");
  nodos.push(whatsapp);
  resultado.replaceChildren(...nodos);
  ultimaCotizacion = cotizacion;
  ultimosDatos = datos;
}

function evaluarFormulario({ mostrarVacios = false, enfocar = false } = {}) {
  const datos = leerFormulario();
  const errores = validarDatos(datos);
  if (mostrarVacios || intentoEnvio) mostrarErrores(errores, enfocar);
  if (Object.keys(errores).length) {
    if (intentoEnvio) resultado.replaceChildren(crear("p", "resumen__vacio", "Revisa los campos señalados para actualizar tu cotización."));
    return false;
  }
  mostrarResumen(datos, calcularCotizacion(datos));
  return true;
}

function actualizarEnVivo(evento) {
  guardarPreferencias();
  const esTexto = ["nombre", "correo", "invitados"].includes(evento.target.id);
  clearTimeout(temporizadorVista);
  const actualizar = () => evaluarFormulario();
  if (esTexto) temporizadorVista = setTimeout(actualizar, 400);
  else actualizar();
}

formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();
  intentoEnvio = true;
  evaluarFormulario({ mostrarVacios: true, enfocar: true });
});
formulario.addEventListener("input", actualizarEnVivo);
formulario.addEventListener("change", actualizarEnVivo);

function generarExtras() {
  const fieldset = [...formulario.querySelectorAll("fieldset")].find(
    (grupo) => grupo.querySelector("legend")?.textContent.includes("adicionales")
  );
  if (!fieldset) return;
  const leyenda = fieldset.querySelector("legend");
  fieldset.replaceChildren(leyenda);
  for (const [clave, extra] of Object.entries(TARIFAS.extras)) {
    const etiqueta = crear("label", "opcion");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.name = "extras";
    check.value = clave;
    etiqueta.append(check, document.createTextNode(` ${extra.nombre} (${formatearSoles(extra.precio)})`));
    fieldset.append(etiqueta);
  }
}
generarExtras();

function fechaISO(fecha) {
  const dos = (n) => String(n).padStart(2, "0");
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`;
}
const hoy = new Date();
const minima = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + TARIFAS.diasAnticipacion);
const maxima = sumarMeses(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()), TARIFAS.mesesMaximos);
document.getElementById("fecha").min = fechaISO(minima);
document.getElementById("fecha").max = fechaISO(maxima);
document.getElementById("anio").textContent = hoy.getFullYear();

if (campoNotas && contadorNotas) {
  const contarNotas = () => { contadorNotas.textContent = `${campoNotas.value.length}/300`; };
  campoNotas.addEventListener("input", contarNotas);
  contarNotas();
}

// Guardado mínimo: nunca persiste nombre, correo, fecha ni notas.
function datosPermitidosParaGuardar() {
  const datos = leerFormulario();
  return {
    tipo: Object.hasOwn(TARIFAS.tipos, datos.tipo) ? datos.tipo : "",
    paquete: Object.hasOwn(TARIFAS.paquetes, datos.paquete) ? datos.paquete : "clasico",
    extras: datos.extras.filter((clave) => Object.hasOwn(TARIFAS.extras, clave)),
    invitados: /^\d+$/.test(String(datos.invitados).trim()) ? String(datos.invitados).trim() : "",
  };
}
function guardarPreferencias() {
  try { localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(datosPermitidosParaGuardar())); }
  catch (error) { console.warn("No fue posible guardar las preferencias en este navegador.", error); }
}
function restaurarPreferencias() {
  try {
    const texto = localStorage.getItem(CLAVE_GUARDADO);
    if (!texto) return;
    const guardado = JSON.parse(texto);
    if (!guardado || typeof guardado !== "object" || Array.isArray(guardado)) return;
    if (Object.hasOwn(TARIFAS.tipos, guardado.tipo)) document.getElementById("tipo").value = guardado.tipo;
    if (Object.hasOwn(TARIFAS.paquetes, guardado.paquete)) {
      const radio = formulario.querySelector(`input[name="paquete"][value="${guardado.paquete}"]`);
      if (radio) radio.checked = true;
    }
    const extrasValidos = Array.isArray(guardado.extras) ? guardado.extras : [];
    formulario.querySelectorAll('input[name="extras"]').forEach((check) => {
      check.checked = extrasValidos.includes(check.value) && Object.hasOwn(TARIFAS.extras, check.value);
    });
    const invitados = String(guardado.invitados ?? "");
    document.getElementById("invitados").value = /^\d+$/.test(invitados) ? invitados : "";
    evaluarFormulario();
  } catch (error) {
    console.warn("Los datos guardados no pudieron restaurarse.", error);
  }
}
document.getElementById("restaurar-datos")?.addEventListener("click", restaurarPreferencias);
document.getElementById("borrar-datos")?.addEventListener("click", () => {
  try { localStorage.removeItem(CLAVE_GUARDADO); }
  catch (error) { console.warn("No fue posible borrar los datos guardados.", error); }
  formulario.reset();
  contadorNotas.textContent = "0/300";
  intentoEnvio = false;
  mostrarErrores({});
  resultado.replaceChildren(crear("p", "resumen__vacio", "Completa el formulario para ver el detalle y el precio estimado."));
  ultimaCotizacion = null;
  ultimosDatos = null;
});

// Galería accesible: dialog nativo, foco y navegación circular.
const imagenesGaleria = [...document.querySelectorAll(".galeria figure img")];
const dialogo = document.getElementById("galeria-dialogo");
const imagenDialogo = document.getElementById("imagen-ampliada");
const tituloDialogo = document.getElementById("titulo-ampliado");
let indiceGaleria = 0;
let elementoAnterior = null;

function abrirImagen(indice) {
  indiceGaleria = (indice + imagenesGaleria.length) % imagenesGaleria.length;
  const origen = imagenesGaleria[indiceGaleria];
  imagenDialogo.src = origen.currentSrc || origen.src;
  imagenDialogo.alt = origen.alt;
  tituloDialogo.textContent = origen.closest("figure").querySelector("figcaption").textContent;
  if (!dialogo.open) {
    elementoAnterior = document.activeElement;
    dialogo.showModal();
  }
  document.getElementById("galeria-cerrar").focus();
}
imagenesGaleria.forEach((img, indice) => {
  const boton = crear("button", "galeria__abrir");
  boton.type = "button";
  boton.setAttribute("aria-label", `Ampliar imagen: ${img.alt}`);
  const picture = img.closest("picture");
  picture.replaceWith(boton);
  boton.append(picture);
  boton.addEventListener("click", () => abrirImagen(indice));
});
document.getElementById("galeria-anterior").addEventListener("click", () => abrirImagen(indiceGaleria - 1));
document.getElementById("galeria-siguiente").addEventListener("click", () => abrirImagen(indiceGaleria + 1));
document.getElementById("galeria-cerrar").addEventListener("click", () => dialogo.close());
dialogo.addEventListener("click", (evento) => {
  if (evento.target === dialogo) dialogo.close();
});
dialogo.addEventListener("close", () => elementoAnterior?.focus());
document.addEventListener("keydown", (evento) => {
  if (!dialogo.open) return;
  if (evento.key === "ArrowRight") abrirImagen(indiceGaleria + 1);
  if (evento.key === "ArrowLeft") abrirImagen(indiceGaleria - 1);
});
