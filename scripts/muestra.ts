// Crea la imagen del README con tres marcas ficticias. Uso: npm run muestra
import sharp, { type OverlayOptions } from "sharp";
import { esquemaContenido, esquemaMarca } from "../src/motor/esquemas.ts";
import type { FormatoId } from "../src/motor/formatos.ts";
import { validarImagen } from "../src/motor/imagenes.ts";
import { renderizar, type Pedido } from "../src/motor/render.ts";

const dibujo = (svg: string) =>
  sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="2000">${svg}</svg>`)).png().toBuffer().then(validarImagen);

const taza = await dibujo(`<rect width="2000" height="2000" fill="#C98F5B"/><circle cx="1000" cy="1000" r="560" fill="#FFF8EF"/><circle cx="1000" cy="1000" r="460" fill="#3A2015"/><circle cx="1000" cy="1000" r="300" fill="none" stroke="#C98F5B" stroke-width="60"/>`);
const formas = await dibujo(`<rect width="2000" height="2000" fill="#1B3A6B"/><circle cx="700" cy="800" r="420" fill="#F4B740"/><rect x="900" y="900" width="720" height="720" fill="#E8EEF7"/><path d="M400 1600 900 900l500 700z" fill="#E4572E"/>`);

const cafe: Pedido = {
  plantilla: "producto",
  foto: taza,
  encuadre: { x: 0.5, y: 0.5 },
  marca: esquemaMarca.parse({ nombre: "Café Nube", web: "cafenube.example", tipografia: "moderna", colores: { fondo: "#FFF8EF", texto: "#2B1A12", acento: "#B5401F", sobreAcento: "#FFFFFF" } }),
  contenido: esquemaContenido.parse({ titulo: "Nuestra mezcla de la casa", bajada: "Notas de panela y cacao.", precio: "$38.000", precioAntes: "$45.000", cta: "Compra en línea" }),
};
const huerta: Pedido = {
  plantilla: "anuncio",
  marca: esquemaMarca.parse({ nombre: "Huerta Demo", web: "huerta.example", tipografia: "clasica", colores: { fondo: "#17372A", texto: "#F5F1E3", acento: "#E9C46A", sobreAcento: "#17372A" } }),
  contenido: esquemaContenido.parse({ antetitulo: "Cada martes", titulo: "Del campo a tu cocina, sin vueltas", bajada: "Verduras de temporada en la puerta de tu casa.", cta: "Arma tu canasta" }),
};
const academia: Pedido = {
  plantilla: "evento",
  foto: formas,
  marca: esquemaMarca.parse({ nombre: "Academia Demo", web: "academia.example", tipografia: "amigable", colores: { fondo: "#FFFFFF", texto: "#1B3A6B", acento: "#C2410C", sobreAcento: "#FFFFFF" } }),
  contenido: esquemaContenido.parse({ antetitulo: "Taller abierto", titulo: "Diseña tu primer cartel", fecha: "Sábado, 10:00 a. m.", lugar: "Sala principal", cta: "Reserva tu cupo" }),
};

const ALTO = 560;
const MARGEN = 40;
const filas: [Pedido, FormatoId][][] = [
  [[cafe, "ig_story"], [cafe, "ig_feed_cuadrado"], [cafe, "x_post"]],
  [[huerta, "x_post"], [huerta, "ig_feed_cuadrado"], [huerta, "ig_story"]],
  [[academia, "ig_feed_cuadrado"], [academia, "ig_story"], [academia, "x_post"]],
];

const capas: OverlayOptions[] = [];
let ancho = 0;
for (const [i, fila] of filas.entries()) {
  let x = MARGEN;
  for (const [pedido, formato] of fila) {
    const { png, avisos } = await renderizar(pedido, formato);
    if (avisos.length) throw new Error(`${pedido.plantilla}/${formato}: ${avisos.map((a) => a.tipo).join(", ")}`);
    const { data, info } = await sharp(png).resize({ height: ALTO }).png().toBuffer({ resolveWithObject: true });
    capas.push({ input: data, left: x, top: MARGEN + i * (ALTO + MARGEN) });
    x += info.width + MARGEN;
  }
  ancho = Math.max(ancho, x);
}
await sharp({ create: { width: ancho, height: MARGEN + filas.length * (ALTO + MARGEN), channels: 3, background: "#ECEAF1" } })
  .composite(capas)
  .png({ palette: true })
  .toFile("docs/imagenes/muestra.png");
