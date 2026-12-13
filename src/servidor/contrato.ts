import { z } from "zod";
import { esquemaContenido, esquemaMarca } from "../motor/esquemas.ts";
import { formatoIds, type FormatoId } from "../motor/formatos.ts";

// Lo comparten el servidor y la interfaz: no debe importar nada de Node.
const formato = z.enum(formatoIds as [FormatoId, ...FormatoId[]]);
const fraccion = z.number().min(0).max(1);

const base = z.object({
  plantilla: z.enum(["anuncio", "producto", "evento"]),
  contenido: esquemaContenido,
  marca: esquemaMarca,
  fotoId: z.string().max(64).optional(),
  encuadre: z.object({ x: fraccion, y: fraccion }).optional(),
});

export const esquemaPieza = base.extend({ formato });
export const esquemaZip = base.extend({
  formatos: z.array(formato).min(1).max(formatoIds.length).refine((lista) => new Set(lista).size === lista.length),
});

export type PedidoPieza = z.input<typeof base>;
export type CodigoError =
  | "no_autorizado"
  | "datos_invalidos"
  | "imagen_invalida"
  | "muy_grande"
  | "foto_no_disponible"
  | "no_encontrado"
  | "no_se_pudo_guardar"
  | "no_se_pudo_generar";
