import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Marca } from "./esquemas.ts";

const require = createRequire(import.meta.url);

const combinaciones: Record<Marca["tipografia"], { titulo: string; cuerpo: string }> = {
  moderna: { titulo: "space-grotesk", cuerpo: "inter" },
  clasica: { titulo: "playfair-display", cuerpo: "source-sans-3" },
  amigable: { titulo: "poppins", cuerpo: "nunito-sans" },
};

export type Fuente = { name: string; data: Buffer; weight: 400 | 700; style: "normal" };

const memoria = new Map<string, Fuente[]>();

const leer = (paquete: string, peso: 400 | 700) =>
  readFileSync(require.resolve(`@fontsource/${paquete}/files/${paquete}-latin-${peso}-normal.woff`));

// Las plantillas solo conocen dos nombres: "Titulo" y "Cuerpo".
export function cargarFuentes(tipografia: Marca["tipografia"]): Fuente[] {
  const guardadas = memoria.get(tipografia);
  if (guardadas) return guardadas;
  const { titulo, cuerpo } = combinaciones[tipografia];
  const fuentes: Fuente[] = [
    { name: "Titulo", data: leer(titulo, 700), weight: 700, style: "normal" },
    { name: "Cuerpo", data: leer(cuerpo, 400), weight: 400, style: "normal" },
    { name: "Cuerpo", data: leer(cuerpo, 700), weight: 700, style: "normal" },
  ];
  memoria.set(tipografia, fuentes);
  return fuentes;
}
