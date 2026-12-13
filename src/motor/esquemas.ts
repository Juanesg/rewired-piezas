import { z } from "zod";

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Usa un color como #1A2B3C");
const texto = (max: number) => z.string().trim().max(max);

export const esquemaMarca = z.object({
  nombre: texto(40).min(1),
  web: texto(60).default(""),
  tipografia: z.enum(["moderna", "clasica", "amigable"]),
  colores: z.object({ fondo: color, texto: color, acento: color, sobreAcento: color }),
});

export const esquemaContenido = z.object({
  antetitulo: texto(40).optional(),
  titulo: texto(200).min(1),
  bajada: texto(400).optional(),
  cta: texto(40).optional(),
  precio: texto(30).optional(),
  precioAntes: texto(30).optional(),
  fecha: texto(60).optional(),
  lugar: texto(80).optional(),
  legal: texto(400).optional(),
});

export type Marca = z.infer<typeof esquemaMarca>;
export type Contenido = z.infer<typeof esquemaContenido>;
