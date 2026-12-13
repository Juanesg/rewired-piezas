import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { esquemaContenido, esquemaMarca } from "../src/motor/esquemas.ts";
import { formatoIds } from "../src/motor/formatos.ts";
import { validarImagen } from "../src/motor/imagenes.ts";
import { renderizarVarios, type Pedido } from "../src/motor/render.ts";

// Marca y foto ficticias: la foto es un degradado hecho aquí mismo.
const marca = esquemaMarca.parse({
  nombre: "Café Nube",
  web: "cafenube.example",
  tipografia: "moderna",
  colores: { fondo: "#FFF8EF", texto: "#2B1A12", acento: "#B5401F", sobreAcento: "#FFFFFF" },
});
const foto = await validarImagen(
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="2000">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#E9B98A"/><stop offset="1" stop-color="#6B3A22"/></linearGradient></defs>
    <rect width="2000" height="2000" fill="url(#g)"/><circle cx="1000" cy="1000" r="480" fill="#FFF8EF"/><circle cx="1000" cy="1000" r="400" fill="#3A2015"/></svg>`)).png().toBuffer(),
);

const pedidos: Pedido[] = [
  { plantilla: "anuncio", marca, contenido: esquemaContenido.parse({ antetitulo: "Para oficinas", titulo: "Café fresco para tu equipo, cada semana", bajada: "Elige el grano, nosotros lo llevamos recién tostado.", cta: "Pide una muestra" }) },
  { plantilla: "producto", marca, foto, contenido: esquemaContenido.parse({ titulo: "Nuestra mezcla de la casa", bajada: "Notas de panela y cacao.", precio: "$38.000", precioAntes: "$45.000", cta: "Compra en línea", legal: "Precio de ejemplo. Válido hasta agotar existencias." }) },
  { plantilla: "evento", marca, foto, contenido: esquemaContenido.parse({ antetitulo: "Taller abierto", titulo: "¿Cómo catar café en casa?", fecha: "Sábado 14 de marzo, 10:00 a. m.", lugar: "Tienda principal", cta: "Reserva tu cupo" }) },
];

for (const pedido of pedidos) {
  const carpeta = path.join("salidas", pedido.plantilla);
  await mkdir(carpeta, { recursive: true });
  for (const r of await renderizarVarios(pedido, formatoIds)) {
    if ("error" in r) {
      console.error(`falla  ${pedido.plantilla}/${r.formato}: ${r.error}`);
      process.exitCode = 1;
      continue;
    }
    await writeFile(path.join(carpeta, `${r.formato}.png`), r.png);
    console.log(`ok  ${pedido.plantilla}/${r.formato}  escala ${r.escala}  ${r.avisos.map((a) => a.tipo).join(", ")}`);
  }
}
