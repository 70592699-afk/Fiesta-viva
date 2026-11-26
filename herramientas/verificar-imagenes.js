/**
 * Comprueba que las 26 imágenes del laboratorio estén en img/ y muestra su tamaño.
 * También revisa que los anchos declarados en srcset (800w, 1600w) sean los reales.
 * Ejecutar:  node herramientas/verificar-imagenes.js
 * No modifica ningún archivo.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const raiz = path.join(__dirname, '..');
const ilustraciones = [
  'hero-fiesta', 'hero-fiesta-800',
  'servicio-cumpleanos', 'servicio-bodas', 'servicio-quinceanero',
  'servicio-baby-shower', 'servicio-corporativo', 'servicio-infantil',
  'galeria-mesa-postres', 'galeria-arco-globos', 'galeria-pista-baile', 'galeria-brindis'
];
const esperadas = [
  'favicon.png', 'logo-fiesta-viva.png',
  ...ilustraciones.flatMap((nombre) => [`${nombre}.jpg`, `${nombre}.webp`])
];

/** Lee ancho y alto desde la cabecera de un PNG, JPG o WebP. */
function medir(b) {
  if (b.length > 24 && b.toString('hex', 0, 4) === '89504e47') {
    return [b.readUInt32BE(16), b.readUInt32BE(20)];
  }
  if (b.length > 30 && b.toString('ascii', 8, 12) === 'WEBP') {
    const tipo = b.toString('ascii', 12, 16);
    if (tipo === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (tipo === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (tipo === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      const marcador = b[i + 1];
      // Los marcadores SOF contienen las dimensiones.
      if (marcador >= 0xc0 && marcador <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marcador)) {
        return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      }
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

const medidas = new Map();
let problemas = 0;

for (const nombre of esperadas) {
  const ruta = path.join(raiz, 'img', nombre);
  // Compara el nombre exacto: en GitHub Pages las mayúsculas importan.
  const existe = fs.existsSync(ruta) && fs.readdirSync(path.dirname(ruta)).includes(nombre);
  if (!existe) {
    console.log(`  FALTA    img/${nombre}`);
    problemas += 1;
    continue;
  }
  const archivo = fs.readFileSync(ruta);
  const tamano = medir(archivo);
  if (!tamano) {
    console.log(`  ILEGIBLE img/${nombre}`);
    problemas += 1;
    continue;
  }
  medidas.set(nombre, tamano);
  console.log(`  OK       img/${nombre}  ${tamano[0]}×${tamano[1]} px  ${(archivo.length / 1024).toFixed(0)} KB`);
}

// Los descriptores "w" de index.html deben coincidir con el ancho real.
const html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
for (const [, nombre, declarado] of html.matchAll(/img\/([\w-]+\.(?:jpg|webp)) (\d+)w/g)) {
  const real = medidas.get(nombre);
  if (real && real[0] !== Number(declarado)) {
    console.log(`  AJUSTAR  en index.html: img/${nombre} dice ${declarado}w y mide ${real[0]}w`);
    problemas += 1;
  }
}

console.log(`\n${medidas.size} de ${esperadas.length} imágenes correctas. Problemas: ${problemas}.`);
process.exitCode = problemas === 0 ? 0 : 1;
