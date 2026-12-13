import { caja, conFoto, estilos, medidas, texto, zonaFoto, type Plantilla } from "./base.ts";

// Foto, precio y condiciones.
export const producto: Plantilla = {
  zonaFoto,
  arbol(contexto) {
    const { contenido, formato, marca, escala } = contexto;
    const e = estilos(contexto);
    const { px, letra } = medidas(formato, escala);
    const precio = contenido.precio
      ? caja({ flexWrap: "wrap", alignItems: "center", gap: px(16), flexShrink: 0 }, [
          texto(contenido.precio, { ...e.titulo, fontSize: letra(64) }),
          texto(contenido.precioAntes, {
            fontFamily: "Cuerpo",
            fontSize: letra(32),
            color: marca.colores.texto,
            textDecoration: "line-through",
          }),
        ])
      : null;
    return conFoto(contexto, [
      texto(contenido.antetitulo, e.antetitulo),
      texto(contenido.titulo, { ...e.titulo, fontSize: letra(64) }),
      texto(contenido.bajada, { ...e.bajada, fontSize: letra(30) }),
      precio,
      texto(contenido.cta, e.cta),
      texto(contenido.legal, e.legal),
    ]);
  },
};
