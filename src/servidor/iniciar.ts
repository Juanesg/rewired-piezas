import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { createAdaptorServer } from "@hono/node-server";
import { carpetaPorDefecto, crearAlmacen } from "./almacen.ts";
import { crearApp } from "./app.ts";
import { crearToken } from "./seguridad.ts";

const PUERTO = 4310;
const estaticos = path.resolve(import.meta.dirname, "../../dist");
if (!existsSync(path.join(estaticos, "index.html"))) {
  console.error("Falta construir la interfaz. Corre: npm start");
  process.exit(1);
}

let puerto = PUERTO;
const token = crearToken();
const app = crearApp({ token, puerto: () => puerto, almacen: crearAlmacen(carpetaPorDefecto()), estaticos });
const servidor = createAdaptorServer({ fetch: app.fetch });

const escuchar = (deseado: number) =>
  new Promise<number>((listo, falla) => {
    servidor.once("error", falla);
    servidor.listen(deseado, "127.0.0.1", () => {
      servidor.off("error", falla);
      listo((servidor.address() as AddressInfo).port);
    });
  });

try {
  puerto = await escuchar(PUERTO);
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "EADDRINUSE") throw error;
  puerto = await escuchar(0); // ocupado: el sistema elige uno libre
}

// El token va después de # para que el navegador no lo envíe en la dirección.
const enlace = `http://127.0.0.1:${puerto}/#t=${token}`;
console.log(`\nPiezas está lista. Ábrela aquí:\n\n  ${enlace}\n\nPara cerrarla, presiona Ctrl+C.\n`);

if (!process.argv.includes("--sin-abrir")) {
  const [comando, argumentos]: [string, string[]] =
    process.platform === "darwin" ? ["open", [enlace]]
    : process.platform === "win32" ? ["rundll32", ["url.dll,FileProtocolHandler", enlace]]
    : ["xdg-open", [enlace]];
  // Si no se puede abrir, queda el enlace en pantalla.
  spawn(comando, argumentos, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}
