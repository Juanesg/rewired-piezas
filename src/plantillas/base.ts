import type { Contenido, Marca } from "../motor/esquemas.ts";
import type { Formato } from "../motor/formatos.ts";
import type { ImagenLista } from "../motor/imagenes.ts";

export type Estilo = Record<string, string | number>;
export type Nodo = { type: string; key?: string; props: Record<string, unknown> };
export type Contexto = {
  contenido: Contenido;
  marca: Marca;
  formato: Formato;
  escala: number; // 1 = tamaño normal; el motor la baja si el texto no cabe
  foto?: ImagenLista;
  logo?: ImagenLista;
};
export type Plantilla = {
  zonaFoto(formato: Formato): { w: number; h: number } | null;
  arbol(contexto: Contexto): Nodo;
};

// El motor mide estos dos bloques: si CONTENIDO es más alto que ZONA, no cabe.
export const ZONA = "zona";
export const CONTENIDO = "contenido";

export function caja(estilo: Estilo, hijos: (Nodo | null)[] = [], key?: string): Nodo {
  return {
    type: "div",
    key,
    props: { style: { display: "flex", boxSizing: "border-box", ...estilo }, children: hijos.filter((h) => h !== null) },
  };
}

export function texto(valor: string | undefined, estilo: Estilo): Nodo | null {
  if (!valor) return null;
  return {
    type: "div",
    props: {
      style: { display: "block", flexShrink: 0, maxWidth: "100%", wordBreak: "break-word", ...estilo },
      children: valor,
    },
  };
}

export function imagen(lista: ImagenLista, w: number, h: number): Nodo {
  return { type: "img", props: { src: lista.uri, width: w, height: h, style: { width: w, height: h, flexShrink: 0 } } };
}

// Las medidas se piensan para un lado menor de 1080 y se adaptan a cada formato.
export function medidas(formato: Formato, escala: number) {
  const base = Math.min(formato.w, formato.h) / 1080;
  return {
    px: (n: number) => Math.round(n * base),
    letra: (n: number) => Math.round(n * base * escala),
  };
}

export function estilos({ marca, formato, escala }: Contexto) {
  const { px, letra } = medidas(formato, escala);
  const { colores } = marca;
  return {
    antetitulo: { fontFamily: "Cuerpo", fontWeight: 700, fontSize: letra(28), color: colores.texto },
    titulo: { fontFamily: "Titulo", fontWeight: 700, fontSize: letra(84), lineHeight: 1.08, color: colores.texto },
    bajada: { fontFamily: "Cuerpo", fontSize: letra(34), lineHeight: 1.35, color: colores.texto },
    legal: { fontFamily: "Cuerpo", fontSize: letra(20), lineHeight: 1.3, color: colores.texto },
    cta: {
      alignSelf: "flex-start",
      fontFamily: "Cuerpo",
      fontWeight: 700,
      fontSize: letra(30),
      color: colores.sobreAcento,
      backgroundColor: colores.acento,
      padding: `${px(18)}px ${px(34)}px`,
      borderRadius: px(12),
    },
  } satisfies Record<string, Estilo>;
}

// Zona medible arriba y pie con la marca abajo, siempre separados.
export function panel(
  contexto: Contexto,
  hijos: (Nodo | null)[],
  estilo: Estilo,
  alinear: "center" | "flex-end" = "center",
): Nodo {
  const { marca, formato, logo } = contexto;
  const { px } = medidas(formato, 1);
  const alto = px(56);
  const ancho = logo ? Math.min(px(280), Math.round((logo.w / logo.h) * alto)) : 0;
  const firma = logo
    ? imagen(logo, ancho, Math.round((ancho * logo.h) / logo.w))
    : texto(marca.nombre, { fontFamily: "Titulo", fontWeight: 700, fontSize: px(30), color: marca.colores.texto });
  return caja({ flexDirection: "column", backgroundColor: marca.colores.fondo, ...estilo }, [
    caja({ flexDirection: "column", flexGrow: 1, flexShrink: 1, flexBasis: 0, minHeight: 0, justifyContent: alinear }, [
      caja({ flexDirection: "column", flexShrink: 0, gap: px(24) }, hijos, CONTENIDO),
    ], ZONA),
    caja(
      { flexShrink: 0, flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: px(12), marginTop: px(36) },
      [firma, texto(marca.web, { fontFamily: "Cuerpo", fontSize: px(24), color: marca.colores.texto })],
    ),
  ]);
}

export function margenes(formato: Formato) {
  const { px } = medidas(formato, 1);
  return {
    paddingTop: px(70) + formato.seguro.arriba,
    paddingBottom: px(70) + formato.seguro.abajo,
    paddingLeft: Math.max(px(70), formato.seguro.lados),
    paddingRight: Math.max(px(70), formato.seguro.lados),
  };
}

// Foto y texto nunca se superponen: arriba y abajo en vertical, lado a lado en el resto.
export function zonaFoto(formato: Formato) {
  return formato.w / formato.h < 0.95
    ? { w: formato.w, h: Math.round(formato.h * 0.45) }
    : { w: Math.round(formato.w * 0.48), h: formato.h };
}

export function conFoto(contexto: Contexto, hijos: (Nodo | null)[]): Nodo {
  const { formato, foto } = contexto;
  const vertical = formato.w / formato.h < 0.95;
  const bordes = margenes(formato);
  const raiz = { width: formato.w, height: formato.h, flexDirection: vertical ? "column" : "row" };
  if (!foto) {
    return caja(raiz, [panel(contexto, hijos, { width: formato.w, height: formato.h, ...bordes })]);
  }
  const tamano = vertical
    ? { width: formato.w, height: formato.h - foto.h, ...bordes, paddingTop: medidas(formato, 1).px(50) }
    : { width: formato.w - foto.w, height: formato.h, ...bordes };
  return caja(raiz, [imagen(foto, foto.w, foto.h), panel(contexto, hijos, tamano)]);
}
