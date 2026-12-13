import { caja, conFoto, estilos, medidas, texto, zonaFoto, type Plantilla } from "./base.ts";

// Título, fecha, lugar y llamado a la acción. La foto es opcional.
export const evento: Plantilla = {
  zonaFoto,
  arbol(contexto) {
    const { contenido, formato, marca, escala } = contexto;
    const e = estilos(contexto);
    const { px, letra } = medidas(formato, escala);
    const dato = { ...e.bajada, fontWeight: 700, fontSize: letra(34) };
    const cuando = contenido.fecha || contenido.lugar
      ? caja(
          { flexDirection: "column", gap: px(6), flexShrink: 0, paddingLeft: px(22), borderLeft: `${px(6)}px solid ${marca.colores.acento}` },
          [texto(contenido.fecha, dato), texto(contenido.lugar, { ...e.bajada, fontSize: letra(30) })],
        )
      : null;
    return conFoto(contexto, [
      texto(contenido.antetitulo, e.antetitulo),
      texto(contenido.titulo, { ...e.titulo, fontSize: letra(68) }),
      cuando,
      texto(contenido.bajada, { ...e.bajada, fontSize: letra(30) }),
      texto(contenido.cta, e.cta),
      texto(contenido.legal, e.legal),
    ]);
  },
};
