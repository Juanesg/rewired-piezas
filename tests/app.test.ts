import { unzipSync } from "fflate";
import sharp from "sharp";
import { beforeEach, expect, test } from "vitest";
import { formatoIds } from "../src/motor/formatos.ts";
import type { Marca } from "../src/motor/esquemas.ts";
import { MAX_BYTES, type Imagen } from "../src/motor/imagenes.ts";
import type { Almacen } from "../src/servidor/almacen.ts";
import { crearApp } from "../src/servidor/app.ts";

const marca: Marca = {
  nombre: "Café Nube",
  web: "cafenube.example",
  tipografia: "moderna",
  colores: { fondo: "#FFF8EF", texto: "#2B1A12", acento: "#B5401F", sobreAcento: "#FFFFFF" },
};
const base = { plantilla: "producto", marca, contenido: { titulo: "¿Café?", cta: "Pídelo" } };
const lisa = (w: number, h: number, color = "#886644") =>
  sharp({ create: { width: w, height: h, channels: 3, background: color } });

function almacenEnMemoria(): Almacen {
  let m: Marca | null = null;
  let l: Imagen | null = null;
  return {
    leerMarca: async () => m,
    guardarMarca: async (x) => void (m = x),
    leerLogo: async () => l,
    guardarLogo: async (x) => void (l = x),
    borrarLogo: async () => void (l = null),
  };
}

let app: ReturnType<typeof crearApp>;
beforeEach(() => {
  app = crearApp({ token: "t", puerto: () => 4310, almacen: almacenEnMemoria() });
});
const pedir = (metodo: string, ruta: string, cuerpo?: unknown) => {
  const crudo = Buffer.isBuffer(cuerpo) || cuerpo instanceof ReadableStream || typeof cuerpo === "string";
  const init: RequestInit & { duplex?: "half" } = {
    method: metodo,
    headers: { host: "127.0.0.1:4310", "x-piezas-token": "t" },
    duplex: "half",
  };
  if (cuerpo !== undefined) init.body = (crudo ? cuerpo : JSON.stringify(cuerpo)) as BodyInit;
  return app.request(`http://127.0.0.1:4310${ruta}`, init);
};
const error = async (r: Response) => [r.status, ((await r.json()) as { codigo: string }).codigo];

test("guarda y devuelve marca y logo", async () => {
  expect(await (await pedir("GET", "/api/marca")).json()).toEqual({ marca: null, hayLogo: false });
  expect((await pedir("PUT", "/api/marca", marca)).status).toBe(204);
  expect((await pedir("PUT", "/api/logo", await lisa(80, 20).png().toBuffer())).status).toBe(204);
  expect(await (await pedir("GET", "/api/marca")).json()).toEqual({ marca, hayLogo: true });
  expect((await pedir("GET", "/api/logo")).headers.get("content-type")).toBe("image/png");
  expect((await pedir("DELETE", "/api/logo")).status).toBe(204);
  expect((await pedir("GET", "/api/logo")).status).toBe(404);
});

test("genera una pieza con sus avisos", async () => {
  const buena = await pedir("POST", "/api/pieza", { ...base, formato: "x_post" });
  expect(buena.status).toBe(200);
  expect(buena.headers.get("x-piezas-avisos")).toBe("");
  expect((await sharp(Buffer.from(await buena.arrayBuffer())).metadata()).width).toBe(1600);
  const palida = { ...marca, colores: { ...marca.colores, texto: "#F0E8DF" } };
  const r = await pedir("POST", "/api/pieza", { ...base, marca: palida, formato: "x_post" });
  expect(r.headers.get("x-piezas-avisos")).toBe("contraste_bajo");
});

test("el encuadre cambia la pieza y la foto vieja deja de servir", async () => {
  const azul = await lisa(400, 800, "#0000ff").png().toBuffer();
  const foto = await lisa(800, 800, "#ff0000").composite([{ input: azul, left: 400, top: 0 }]).png().toBuffer();
  const { id } = (await (await pedir("PUT", "/api/foto", foto)).json()) as { id: string };
  const pieza = async (x: number) => {
    const r = await pedir("POST", "/api/pieza", { ...base, fotoId: id, encuadre: { x, y: 0 }, formato: "ig_feed_cuadrado" });
    return Buffer.from(await r.arrayBuffer());
  };
  expect((await pieza(0)).equals(await pieza(1))).toBe(false);
  await pedir("DELETE", "/api/foto");
  expect(await error(await pedir("POST", "/api/pieza", { ...base, fotoId: id, formato: "x_post" }))).toEqual([409, "foto_no_disponible"]);
});

test("rechaza datos inválidos", async () => {
  const malos: [string, string, unknown][] = [
    ["PUT", "/api/marca", "{mal"],
    ["PUT", "/api/marca", { ...marca, colores: { ...marca.colores, fondo: "red" } }],
    ["POST", "/api/pieza", { ...base, formato: "../x" }],
    ["POST", "/api/pieza", { ...base, formato: "x_post", encuadre: { x: 2, y: 0 } }],
    ["POST", "/api/zip", { ...base, formatos: [] }],
    ["POST", "/api/zip", { ...base, formatos: ["x_post", "x_post"] }],
  ];
  for (const [metodo, ruta, cuerpo] of malos) {
    expect(await error(await pedir(metodo, ruta, cuerpo))).toEqual([400, "datos_invalidos"]);
  }
});

test("rechaza imágenes que no lo son y cuerpos muy grandes", async () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
  expect(await error(await pedir("PUT", "/api/foto", svg))).toEqual([400, "imagen_invalida"]);
  expect(await error(await pedir("PUT", "/api/logo", svg))).toEqual([400, "imagen_invalida"]);
  expect(await error(await pedir("PUT", "/api/marca", "x".repeat(65 * 1024)))).toEqual([413, "muy_grande"]);
  // Sin Content-Length: debe cortar mientras llegan los datos.
  let enviados = 0;
  const infinito = new ReadableStream({
    pull(control) {
      enviados += 1024 * 1024;
      control.enqueue(new Uint8Array(1024 * 1024));
    },
  });
  expect(await error(await pedir("PUT", "/api/foto", infinito))).toEqual([413, "muy_grande"]);
  expect(enviados).toBeLessThan(MAX_BYTES + 4 * 1024 * 1024);
});

test("el ZIP trae los formatos pedidos", async () => {
  const r = await pedir("POST", "/api/zip", { ...base, formatos: formatoIds });
  expect(r.headers.get("content-type")).toBe("application/zip");
  expect(r.headers.get("x-piezas-fallidos")).toBe("");
  const archivos = unzipSync(new Uint8Array(await r.arrayBuffer()));
  expect(Object.keys(archivos)).toEqual(formatoIds.map((id) => `producto-${id}.png`));
  const historia = archivos["producto-ig_story.png"];
  expect((await sharp(Buffer.from(historia ?? [])).metadata()).height).toBe(1920);
}, 60_000);

test("un error interno no revela detalles", async () => {
  const roto = { ...almacenEnMemoria(), guardarMarca: async () => Promise.reject(new Error("EACCES /carpeta/privada")) };
  app = crearApp({ token: "t", puerto: () => 4310, almacen: roto });
  const r = await pedir("PUT", "/api/marca", marca);
  expect(await error(r)).toEqual([500, "no_se_pudo_guardar"]);
});

test("una ruta desconocida responde 404", async () => {
  expect(await error(await pedir("GET", "/api/nada"))).toEqual([404, "no_encontrado"]);
});
