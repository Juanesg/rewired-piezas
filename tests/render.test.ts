import sharp from "sharp";
import { expect, test } from "vitest";
import { esquemaContenido, esquemaMarca } from "../src/motor/esquemas.ts";
import { formatoIds, formatos, type FormatoId } from "../src/motor/formatos.ts";
import { validarImagen } from "../src/motor/imagenes.ts";
import { renderizar, renderizarVarios, type Pedido } from "../src/motor/render.ts";
import { plantillas, type PlantillaId } from "../src/plantillas/indice.ts";

const marca = esquemaMarca.parse({
  nombre: "Café Nube",
  web: "cafenube.example",
  tipografia: "moderna",
  colores: { fondo: "#FFF8EF", texto: "#2B1A12", acento: "#B5401F", sobreAcento: "#FFFFFF" },
});
const contenido = esquemaContenido.parse({
  titulo: "¿Mañana hay café?",
  bajada: "Sí: año nuevo, tostión nueva.",
  cta: "Pídelo ya",
  precio: "$38.000",
  precioAntes: "$45.000",
  fecha: "Sábado 14 de marzo",
  lugar: "Tienda principal",
  legal: "Hasta agotar existencias.",
});
const lisa = (w: number, h: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: "#886644" } }).png().toBuffer();
const foto = await validarImagen(await lisa(2000, 2000));
const logo = await validarImagen(await lisa(400, 100));

for (const plantilla of Object.keys(plantillas) as PlantillaId[]) {
  test(`${plantilla}: texto normal en los diez formatos, sin avisos`, async () => {
    for (const r of await renderizarVarios({ plantilla, contenido, marca, foto, logo }, formatoIds)) {
      if ("error" in r) throw new Error(`${r.formato}: ${r.error}`);
      const meta = await sharp(r.png).metadata();
      expect([r.formato, meta.width, meta.height]).toEqual([r.formato, formatos[r.formato].w, formatos[r.formato].h]);
      expect([r.formato, r.avisos]).toEqual([r.formato, []]);
    }
  }, 60_000);
}

const largo = { ...contenido, titulo: "Palabra ".repeat(25).trim(), bajada: "Detalle ".repeat(50).trim() };

test("un texto largo reduce la letra y no avisa si así cabe", async () => {
  const pieza = await renderizar({ plantilla: "producto", contenido: largo, marca, foto }, "li_horizontal");
  expect(pieza.escala).toBeLessThan(1);
  expect(pieza.avisos).toEqual([]);
});

test("un texto enorme baja hasta 75 % y avisa", async () => {
  const enorme = { ...largo, titulo: "MMMMMMM ".repeat(25).trim(), legal: "Condición ".repeat(40).trim() };
  const pieza = await renderizar({ plantilla: "producto", contenido: enorme, marca, foto }, "li_horizontal");
  expect(pieza.escala).toBe(0.75);
  expect(pieza.avisos.map((a) => a.tipo)).toEqual(["texto_no_cabe"]);
});

test("avisa por contraste bajo y por foto pequeña", async () => {
  const palida = { ...marca, colores: { ...marca.colores, texto: "#F0E8DF" } };
  const chica = await validarImagen(await lisa(100, 100));
  const pieza = await renderizar({ plantilla: "producto", contenido, marca: palida, foto: chica }, "ig_feed_cuadrado");
  expect(pieza.avisos.map((a) => a.tipo)).toEqual(["contraste_bajo", "foto_pequena"]);
});

test("si un formato falla, los demás se entregan", async () => {
  const pedido: Pedido = { plantilla: "anuncio", contenido, marca };
  const [malo, bueno] = await renderizarVarios(pedido, ["no_existe" as FormatoId, "x_post"]);
  expect(malo !== undefined && "error" in malo).toBe(true);
  expect(bueno !== undefined && "png" in bueno).toBe(true);
});
