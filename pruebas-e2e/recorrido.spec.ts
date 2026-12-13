import { spawn, type ChildProcess } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { unzipSync } from "fflate";
import sharp from "sharp";

let servidor: ChildProcess;
let enlace = "";
let carpeta = "";

test.beforeAll(async () => {
  carpeta = await mkdtemp(path.join(tmpdir(), "piezas-e2e-"));
  servidor = spawn(process.execPath, ["src/servidor/iniciar.ts", "--sin-abrir"], {
    env: { ...process.env, PIEZAS_CARPETA: carpeta },
  });
  enlace = await new Promise<string>((listo, falla) => {
    let salida = "";
    servidor.stdout?.on("data", (d: Buffer) => {
      salida += d.toString();
      const encontrado = /http:\/\/127\.0\.0\.1:\d+\/#t=\S+/.exec(salida);
      if (encontrado) listo(encontrado[0]);
    });
    servidor.on("exit", () => falla(new Error("El servidor no inició")));
  });
});
test.afterAll(async () => {
  servidor.kill();
  await rm(carpeta, { recursive: true, force: true });
});

// Espera a que las diez piezas estén al día.
async function listas(page: Page) {
  await page.waitForTimeout(600);
  await expect(page.locator(".pieza[aria-busy=false]")).toHaveCount(10);
}
const imagen = (page: Page, id: string) => page.locator(`[data-formato=${id}] .lienzo img`).getAttribute("src");

test("del mensaje al ZIP, sin salir del computador", async ({ page }) => {
  const problemas: string[] = [];
  page.on("console", (m) => m.type() === "error" && problemas.push(m.text()));
  page.on("pageerror", (e) => problemas.push(e.message));
  const ajenas: string[] = [];
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.protocol !== "blob:" && url.hostname !== "127.0.0.1") ajenas.push(r.url());
  });

  await page.goto(enlace);
  await expect(page).not.toHaveURL(/#t=/);
  await listas(page);

  await page.getByLabel("Nombre").fill("Panadería Ñandú");
  await page.getByLabel("Fondo").fill("#ffffff");
  await expect(page.getByText("Guardado")).toBeVisible();

  const logo = await sharp({ create: { width: 300, height: 90, channels: 3, background: "#117755" } }).png().toBuffer();
  const sinLogo = await imagen(page, "x_post");
  await page.getByLabel("Subir logo").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: logo });
  await expect(page.getByRole("img", { name: "Logo" })).toBeVisible();
  await listas(page);
  expect(await imagen(page, "x_post")).not.toBe(sinLogo);

  await page.getByText("Producto", { exact: true }).click();
  await page.getByRole("textbox", { name: "Título", exact: true }).fill("¿Pan recién hecho?");
  await page.getByRole("textbox", { name: "Precio", exact: true }).fill("$12.000");
  const azul = await sharp({ create: { width: 1000, height: 2000, channels: 3, background: "#2244aa" } }).png().toBuffer();
  const foto = await sharp({ create: { width: 2000, height: 2000, channels: 3, background: "#cc8833" } })
    .composite([{ input: azul, left: 1000, top: 0 }]).jpeg().toBuffer();
  await page.getByLabel("Elegir foto").setInputFiles({ name: "foto.jpg", mimeType: "image/jpeg", buffer: foto });
  await expect(page.getByTestId("encuadre")).toBeVisible();
  await listas(page);

  const antes = await imagen(page, "ig_feed_cuadrado");
  await page.getByTestId("encuadre").click({ position: { x: 15, y: 40 } });
  await listas(page);
  expect(await imagen(page, "ig_feed_cuadrado")).not.toBe(antes);

  await page.getByRole("textbox", { name: "Bajada" }).fill("Detalle ".repeat(50).trim());
  await page.getByLabel("Legales").fill("Condición ".repeat(40).trim());
  await page.getByRole("textbox", { name: "Título", exact: true }).fill("MMMMMMM ".repeat(25).trim());
  await listas(page);
  await expect(page.locator("[data-formato=li_horizontal]").getByText("El texto no cabe")).toBeVisible();
  await page.getByRole("textbox", { name: "Bajada" }).fill("Horneado hoy.");
  await page.getByLabel("Legales").fill("");
  await page.getByRole("textbox", { name: "Título", exact: true }).fill("¿Pan recién hecho?");
  await listas(page);
  await expect(page.getByText("El texto no cabe")).toHaveCount(0);

  await page.getByRole("checkbox", { name: /Presentación/ }).uncheck();
  const descarga = page.waitForEvent("download");
  await page.getByRole("button", { name: /Descargar ZIP \(9\)/ }).click();
  const zip = unzipSync(new Uint8Array(await readFile(await (await descarga).path())));
  expect(Object.keys(zip)).toHaveLength(9);

  await page.reload();
  await expect(page.getByLabel("Nombre")).toHaveValue("Panadería Ñandú");
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.getByRole("heading", { name: "Your pieces" })).toBeVisible();

  expect(ajenas).toEqual([]);
  expect(problemas).toEqual([]);
});

test("un archivo que no es imagen se explica y no rompe nada", async ({ page }) => {
  await page.goto(enlace);
  await page.getByText("Evento", { exact: true }).click();
  await page.getByLabel("Elegir foto").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: Buffer.from("no soy una imagen") });
  await expect(page.getByText("No se pudo leer la imagen")).toBeVisible();
  await listas(page);
});

test("sin el enlace completo no se puede usar", async ({ page }) => {
  await page.goto(enlace.split("#")[0] ?? "");
  await expect(page.getByText("Abre Piezas con el enlace completo")).toBeVisible();
});

test("con teclado se puede recorrer y cada pantalla cabe a lo ancho", async ({ page }) => {
  await page.goto(enlace);
  await listas(page);
  await page.getByRole("radio", { name: "Anuncio" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: "Producto" })).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Antetítulo")).toBeFocused();
  for (const ancho of [375, 900, 1440]) {
    await page.setViewportSize({ width: ancho, height: 900 });
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect([ancho, sobra]).toEqual([ancho, 0]);
  }
});
