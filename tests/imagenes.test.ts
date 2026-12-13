import sharp from "sharp";
import { expect, test } from "vitest";
import { MAX_BYTES, recortar, validarImagen } from "../src/motor/imagenes.ts";

const lisa = (w: number, h: number, color = "#336699") =>
  sharp({ create: { width: w, height: h, channels: 3, background: color } });

// Mitad izquierda roja y mitad derecha azul.
const bicolor = async () =>
  sharp(await lisa(400, 200, "#ff0000").png().toBuffer())
    .composite([{ input: await lisa(200, 200, "#0000ff").png().toBuffer(), left: 200, top: 0 }])
    .png()
    .toBuffer();

const centro = async (uri: string) => {
  const datos = Buffer.from(uri.split(",")[1] ?? "", "base64");
  const { channels } = await sharp(datos).stats();
  return channels.map((c) => Math.round(c.mean));
};

test("acepta PNG, JPG y WebP, y quita los metadatos", async () => {
  const jpg = await lisa(50, 40).withExif({ IFD0: { Copyright: "privado" } }).jpeg().toBuffer();
  for (const entrada of [await lisa(50, 40).png().toBuffer(), jpg, await lisa(50, 40).webp().toBuffer()]) {
    const imagen = await validarImagen(entrada);
    expect(imagen.w).toBe(50);
    expect((await sharp(imagen.datos).metadata()).exif).toBe(undefined);
  }
});

test("rechaza SVG, GIF, texto disfrazado y archivos pesados", async () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
  const gif = await lisa(9, 9).gif().toBuffer();
  for (const mala of [svg, gif, Buffer.from("hola"), Buffer.alloc(MAX_BYTES + 1)]) {
    await expect(validarImagen(mala)).rejects.toThrow();
  }
});

test("rechaza imágenes de más de 40 megapíxeles", async () => {
  const enorme = await lisa(8000, 5001).png().toBuffer();
  await expect(validarImagen(enorme)).rejects.toThrow("40 megapíxeles");
});

test("el encuadre decide qué parte se ve", async () => {
  const foto = await validarImagen(await bicolor());
  const izquierda = await recortar(foto, { w: 100, h: 100 }, { x: 0, y: 0 });
  const derecha = await recortar(foto, { w: 100, h: 100 }, { x: 1, y: 0 });
  const [rojoI = 0] = await centro(izquierda.lista.uri);
  const [rojoD = 0] = await centro(derecha.lista.uri);
  expect(rojoI).toBeGreaterThan(200);
  expect(rojoD).toBeLessThan(50);
});

test("el punto elegido queda centrado cuando hay espacio", async () => {
  // Punto blanco en x = 300 de una foto negra de 400 x 100.
  const negra = await lisa(400, 100, "#000000").png().toBuffer();
  const punto = await lisa(20, 100, "#ffffff").png().toBuffer();
  const foto = await validarImagen(await sharp(negra).composite([{ input: punto, left: 290, top: 0 }]).png().toBuffer());
  const { lista } = await recortar(foto, { w: 100, h: 100 }, { x: 0.75, y: 0.5 });
  const medio = await sharp(Buffer.from(lista.uri.split(",")[1] ?? "", "base64")).extract({ left: 45, top: 0, width: 10, height: 100 }).toBuffer();
  expect((await sharp(medio).stats()).channels[0]?.mean).toBeGreaterThan(240);
});

test("avisa si hay que ampliar la foto", async () => {
  const foto = await validarImagen(await bicolor());
  expect((await recortar(foto, { w: 100, h: 100 })).ampliada).toBe(false);
  expect((await recortar(foto, { w: 900, h: 900 })).ampliada).toBe(true);
});
