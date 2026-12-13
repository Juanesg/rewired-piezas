import { randomUUID } from "node:crypto";
import { serveStatic } from "@hono/node-server/serve-static";
import { zipSync } from "fflate";
import { Hono, type Context } from "hono";
import type { z } from "zod";
import { esquemaMarca } from "../motor/esquemas.ts";
import { ErrorImagen, MAX_BYTES, validarImagen, type Imagen } from "../motor/imagenes.ts";
import { renderizar, renderizarVarios, type Pedido } from "../motor/render.ts";
import type { Almacen } from "./almacen.ts";
import { esquemaPieza, esquemaZip, type CodigoError } from "./contrato.ts";
import { proteger } from "./seguridad.ts";

const MAX_JSON = 64 * 1024;

class Falla extends Error {
  readonly codigo: CodigoError;
  readonly estado: 400 | 404 | 409 | 413 | 500;
  constructor(codigo: CodigoError, estado: 400 | 404 | 409 | 413 | 500) {
    super(codigo);
    this.codigo = codigo;
    this.estado = estado;
  }
}

// Corta apenas se pasa el límite, aunque la petición no diga cuánto pesa.
async function leerCuerpo(c: Context, maximo: number): Promise<Buffer> {
  const partes: Uint8Array[] = [];
  let total = 0;
  const lector = c.req.raw.body?.getReader();
  while (lector) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.length;
    if (total > maximo) {
      void lector.cancel().catch(() => {});
      throw new Falla("muy_grande", 413);
    }
    partes.push(value);
  }
  return Buffer.concat(partes);
}

async function leerJson<E extends z.ZodType>(c: Context, esquema: E): Promise<z.output<E>> {
  const cuerpo = await leerCuerpo(c, MAX_JSON);
  try {
    return esquema.parse(JSON.parse(cuerpo.toString("utf8")));
  } catch {
    throw new Falla("datos_invalidos", 400);
  }
}

async function leerImagen(c: Context): Promise<Imagen> {
  const cuerpo = await leerCuerpo(c, MAX_BYTES);
  try {
    return await validarImagen(cuerpo);
  } catch (error) {
    throw error instanceof ErrorImagen ? new Falla("imagen_invalida", 400) : error;
  }
}

const intentar = async <T>(codigo: CodigoError, tarea: () => Promise<T>): Promise<T> => {
  try {
    return await tarea();
  } catch {
    throw new Falla(codigo, 500);
  }
};

export function crearApp(opciones: { token: string; puerto: () => number; almacen: Almacen; estaticos?: string }) {
  const { almacen } = opciones;
  const app = new Hono();
  let foto: { id: string; imagen: Imagen } | null = null;

  // Una pieza a la vez, para no agotar la memoria.
  let turno: Promise<unknown> = Promise.resolve();
  const enFila = <T>(tarea: () => Promise<T>): Promise<T> => {
    const resultado = turno.then(tarea);
    turno = resultado.catch(() => {});
    return resultado;
  };

  const preparar = async (datos: Omit<z.output<typeof esquemaPieza>, "formato">): Promise<Pedido> => {
    if (datos.fotoId && datos.fotoId !== foto?.id) throw new Falla("foto_no_disponible", 409);
    const logo = await almacen.leerLogo();
    return {
      plantilla: datos.plantilla,
      contenido: datos.contenido,
      marca: datos.marca,
      ...(datos.fotoId && foto ? { foto: foto.imagen } : {}),
      ...(datos.encuadre ? { encuadre: datos.encuadre } : {}),
      ...(logo ? { logo } : {}),
    };
  };

  app.use("*", proteger(opciones));
  app.onError((error, c) => {
    const falla = error instanceof Falla ? error : new Falla("no_se_pudo_generar", 500);
    return c.json({ codigo: falla.codigo }, falla.estado);
  });

  app.get("/api/marca", async (c) =>
    c.json({ marca: await almacen.leerMarca(), hayLogo: (await almacen.leerLogo()) !== null }));
  app.put("/api/marca", async (c) => {
    const marca = await leerJson(c, esquemaMarca);
    await intentar("no_se_pudo_guardar", () => almacen.guardarMarca(marca));
    return c.body(null, 204);
  });

  app.get("/api/logo", async (c) => {
    const logo = await almacen.leerLogo();
    if (!logo) throw new Falla("no_encontrado", 404);
    return c.body(new Uint8Array(logo.datos), 200, { "Content-Type": "image/png" });
  });
  app.put("/api/logo", async (c) => {
    const logo = await leerImagen(c);
    await intentar("no_se_pudo_guardar", () => almacen.guardarLogo(logo));
    return c.body(null, 204);
  });
  app.delete("/api/logo", async (c) => {
    await intentar("no_se_pudo_guardar", () => almacen.borrarLogo());
    return c.body(null, 204);
  });

  app.put("/api/foto", async (c) => {
    const imagen = await leerImagen(c);
    foto = { id: randomUUID(), imagen };
    return c.json({ id: foto.id, w: imagen.w, h: imagen.h });
  });
  app.delete("/api/foto", (c) => {
    foto = null;
    return c.body(null, 204);
  });

  app.post("/api/pieza", async (c) => {
    const datos = await leerJson(c, esquemaPieza);
    const pieza = await enFila(async () => {
      if (c.req.raw.signal.aborted) return null; // la interfaz ya pidió algo más nuevo
      return renderizar(await preparar(datos), datos.formato);
    });
    if (!pieza) return c.body(null, 204);
    const avisos = [...new Set(pieza.avisos.map((a) => a.tipo))].join(",");
    return c.body(new Uint8Array(pieza.png), 200, { "Content-Type": "image/png", "X-Piezas-Avisos": avisos });
  });

  app.post("/api/zip", async (c) => {
    const datos = await leerJson(c, esquemaZip);
    const resultados = await enFila(async () => renderizarVarios(await preparar(datos), datos.formatos));
    const archivos: Record<string, Uint8Array> = {};
    const fallidos: string[] = [];
    for (const r of resultados) {
      if ("png" in r) archivos[`${datos.plantilla}-${r.formato}.png`] = new Uint8Array(r.png);
      else fallidos.push(r.formato);
    }
    if (Object.keys(archivos).length === 0) throw new Falla("no_se_pudo_generar", 500);
    return c.body(zipSync(archivos, { level: 0 }), 200, {
      "Content-Type": "application/zip",
      "X-Piezas-Fallidos": fallidos.join(","),
    });
  });

  app.all("/api/*", () => {
    throw new Falla("no_encontrado", 404);
  });
  if (opciones.estaticos) app.use("*", serveStatic({ root: opciones.estaticos }));
  app.notFound((c) => c.json({ codigo: "no_encontrado" }, 404));
  return app;
}
