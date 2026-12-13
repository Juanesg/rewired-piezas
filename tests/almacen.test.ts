import { mkdtemp, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { beforeEach, expect, test } from "vitest";
import { esquemaMarca } from "../src/motor/esquemas.ts";
import { validarImagen } from "../src/motor/imagenes.ts";
import { crearAlmacen } from "../src/servidor/almacen.ts";

const marca = esquemaMarca.parse({
  nombre: "Café Nube",
  tipografia: "clasica",
  colores: { fondo: "#FFFFFF", texto: "#000000", acento: "#B5401F", sobreAcento: "#FFFFFF" },
});
const logo = await validarImagen(
  await sharp({ create: { width: 40, height: 20, channels: 3, background: "#123456" } }).png().toBuffer(),
);
let carpeta = "";
beforeEach(async () => {
  carpeta = path.join(await mkdtemp(path.join(tmpdir(), "piezas-")), "datos");
});

test("sin archivos devuelve null", async () => {
  const almacen = crearAlmacen(carpeta);
  expect(await almacen.leerMarca()).toBe(null);
  expect(await almacen.leerLogo()).toBe(null);
  await almacen.borrarLogo();
});

test("guarda, lee y borra", async () => {
  const almacen = crearAlmacen(carpeta);
  await almacen.guardarMarca(marca);
  await almacen.guardarLogo(logo);
  expect(await almacen.leerMarca()).toEqual(marca);
  expect((await almacen.leerLogo())?.w).toBe(40);
  await almacen.borrarLogo();
  expect(await almacen.leerLogo()).toBe(null);
});

test.skipIf(process.platform === "win32")("solo el dueño puede leer los datos", async () => {
  const almacen = crearAlmacen(carpeta);
  await almacen.guardarMarca(marca);
  expect((await stat(carpeta)).mode & 0o777).toBe(0o700);
  expect((await stat(path.join(carpeta, "marca.json"))).mode & 0o777).toBe(0o600);
});

test("una marca dañada se conserva aparte y no rompe la app", async () => {
  const almacen = crearAlmacen(carpeta);
  await almacen.guardarMarca(marca);
  await writeFile(path.join(carpeta, "marca.json"), "{mal");
  expect(await almacen.leerMarca()).toBe(null);
  expect(await readFile(path.join(carpeta, "marca.danada.json"), "utf8")).toBe("{mal");
});

test("varios guardados seguidos dejan el último y nada a medias", async () => {
  const almacen = crearAlmacen(carpeta);
  await Promise.all(["A", "B", "C"].map((nombre) => almacen.guardarMarca({ ...marca, nombre })));
  expect((await almacen.leerMarca())?.nombre).toBe("C");
  expect(await readdir(carpeta)).toEqual(["marca.json"]);
});
