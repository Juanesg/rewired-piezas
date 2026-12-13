import { anuncio } from "./anuncio.ts";
import type { Plantilla } from "./base.ts";
import { evento } from "./evento.ts";
import { producto } from "./producto.ts";

export const plantillas = { anuncio, producto, evento } satisfies Record<string, Plantilla>;
export type PlantillaId = keyof typeof plantillas;
