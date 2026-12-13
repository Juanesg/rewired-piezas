import { Hono } from "hono";
import { expect, test } from "vitest";
import { crearToken, proteger } from "../src/servidor/seguridad.ts";

const token = crearToken();
const app = new Hono();
app.use("*", proteger({ token, puerto: () => 4310 }));
app.get("/", (c) => c.text("inicio"));
app.get("/api/x", (c) => c.text("bien"));

const pedir = (ruta: string, cabeceras: Record<string, string> = {}) =>
  app.request(`http://127.0.0.1:4310${ruta}`, { headers: { host: "127.0.0.1:4310", ...cabeceras } });

test("una petición válida pasa con cabeceras de seguridad", async () => {
  const r = await pedir("/api/x", { "x-piezas-token": token, origin: "http://127.0.0.1:4310" });
  expect(r.status).toBe(200);
  expect(r.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
  expect(r.headers.get("x-content-type-options")).toBe("nosniff");
});

test("rechaza otro Host, también en la página", async () => {
  expect((await pedir("/", { host: "malo.example:4310" })).status).toBe(403);
  expect((await pedir("/", { host: "127.0.0.1:9999" })).status).toBe(403);
  expect((await pedir("/", { host: "localhost:4310" })).status).toBe(200);
});

test("rechaza otro Origin aunque el token sea correcto", async () => {
  for (const origin of ["https://malo.example", "null", "http://127.0.0.1:9999"]) {
    expect((await pedir("/api/x", { origin, "x-piezas-token": token })).status).toBe(403);
  }
});

test("exige el token exacto sin lanzar excepciones", async () => {
  expect((await pedir("/api/x")).status).toBe(401);
  for (const malo of ["", "corto", `${token}x`]) {
    expect((await pedir("/api/x", { "x-piezas-token": malo })).status).toBe(401);
  }
});

test("cada token es distinto", () => {
  expect(crearToken()).not.toBe(crearToken());
});
