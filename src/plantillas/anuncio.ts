import { caja, estilos, margenes, medidas, panel, texto, type Plantilla } from "./base.ts";

// Solo texto: mensajes institucionales o de servicios.
export const anuncio: Plantilla = {
  zonaFoto: () => null,
  arbol(contexto) {
    const { contenido, formato, marca } = contexto;
    const e = estilos(contexto);
    const { px } = medidas(formato, 1);
    const vertical = formato.w / formato.h < 0.95;
    return panel(
      contexto,
      [
        caja({ width: px(120), height: px(8), backgroundColor: marca.colores.acento }),
        texto(contenido.antetitulo, e.antetitulo),
        texto(contenido.titulo, e.titulo),
        texto(contenido.bajada, e.bajada),
        texto(contenido.cta, e.cta),
        texto(contenido.legal, e.legal),
      ],
      { width: formato.w, height: formato.h, ...margenes(formato) },
      vertical ? "flex-end" : "center",
    );
  },
};
