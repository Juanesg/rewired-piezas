import { randomUUID } from "node:crypto";
import { chmod, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { esquemaMarca, type Marca } from "../motor/esquemas.ts";
import { validarImagen, type Imagen } from "../motor/imagenes.ts";

export type Almacen = {
  leerMarca(): Promise<Marca | null>;
  guardarMarca(marca: Marca): Promise<void>;
  leerLogo(): Promise<Imagen | null>;
  guardarLogo(logo: Imagen): Promise<void>;
  borrarLogo(): Promise<void>;
};

export const carpetaPorDefecto = () => process.env["PIEZAS_CARPETA"] || path.join(homedir(), ".rewired-piezas");

export function crearAlmacen(carpeta: string): Almacen {
  const rutaMarca = path.join(carpeta, "marca.json");
  const rutaLogo = path.join(carpeta, "logo.png");
  let turno: Promise<unknown> = Promise.resolve();

  // Los cambios van en fila para que el último pedido sea el que quede.
  const enFila = (tarea: () => Promise<void>): Promise<void> => {
    const resultado = turno.then(tarea);
    turno = resultado.catch(() => {});
    return resultado;
  };

  const escribir = (ruta: string, datos: string | Buffer) =>
    enFila(async () => {
      await mkdir(carpeta, { recursive: true, mode: 0o700 });
      await chmod(carpeta, 0o700);
      const temporal = `${ruta}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporal, datos, { mode: 0o600 });
        await rename(temporal, ruta);
      } finally {
        await rm(temporal, { force: true });
      }
    });

  const leer = async (ruta: string): Promise<Buffer | null> => {
    try {
      return await readFile(ruta);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  };

  return {
    async leerMarca() {
      const datos = await leer(rutaMarca);
      if (!datos) return null;
      try {
        return esquemaMarca.parse(JSON.parse(datos.toString("utf8")));
      } catch {
        await rename(rutaMarca, path.join(carpeta, "marca.danada.json"));
        return null;
      }
    },
    guardarMarca: (marca) => escribir(rutaMarca, JSON.stringify(marca, null, 2)),
    async leerLogo() {
      const datos = await leer(rutaLogo);
      if (!datos) return null;
      return validarImagen(datos).catch(() => null);
    },
    guardarLogo: (logo) => escribir(rutaLogo, logo.datos),
    borrarLogo: () => enFila(() => rm(rutaLogo, { force: true })),
  };
}
