import { Resvg } from "@resvg/resvg-js";
import satori from "satori";
import sharp from "sharp";
import { CONTENIDO, ZONA, type Contexto, type Plantilla } from "../plantillas/base.ts";
import { plantillas, type PlantillaId } from "../plantillas/indice.ts";
import { CONTRASTE_MINIMO, contraste } from "./contraste.ts";
import type { Contenido, Marca } from "./esquemas.ts";
import { formatos, type FormatoId } from "./formatos.ts";
import { cargarFuentes } from "./fuentes.ts";
import { prepararLogo, recortar, type Encuadre, type Imagen } from "./imagenes.ts";

export type Aviso = { tipo: "texto_no_cabe" | "contraste_bajo" | "foto_pequena"; mensaje: string };
export type Pedido = {
  plantilla: PlantillaId;
  contenido: Contenido;
  marca: Marca;
  foto?: Imagen;
  logo?: Imagen;
  encuadre?: Encuadre;
};
export type Pieza = { formato: FormatoId; png: Buffer; avisos: Aviso[]; escala: number };
export type Resultado = Pieza | { formato: FormatoId; error: string };

const ESCALAS = [1, 0.95, 0.9, 0.85, 0.8, 0.75];

async function dibujar(plantilla: Plantilla, contexto: Contexto) {
  const altos = new Map<string, number>();
  const { w, h } = contexto.formato;
  let dentro = true; // ningún bloque puede salirse del lienzo
  const arbol = plantilla.arbol(contexto) as unknown as Parameters<typeof satori>[0];
  const svg = await satori(arbol, {
    width: w,
    height: h,
    fonts: cargarFuentes(contexto.marca.tipografia),
    onNodeDetected: (nodo) => {
      if (nodo.key === ZONA || nodo.key === CONTENIDO) altos.set(String(nodo.key), nodo.height);
      if (nodo.left < -1 || nodo.top < -1 || nodo.left + nodo.width > w + 1 || nodo.top + nodo.height > h + 1) dentro = false;
    },
  });
  const zona = altos.get(ZONA);
  const contenido = altos.get(CONTENIDO);
  if (zona === undefined || contenido === undefined) throw new Error("La plantilla no tiene bloques medibles.");
  return { svg, cabe: dentro && contenido <= zona + 1 };
}

function avisosDeColor({ colores }: Marca, contenido: Contenido): Aviso[] {
  const avisos: Aviso[] = [];
  if (contraste(colores.texto, colores.fondo) < CONTRASTE_MINIMO) {
    avisos.push({ tipo: "contraste_bajo", mensaje: "El texto se lee poco sobre el fondo. Prueba colores más opuestos." });
  }
  if (contenido.cta && contraste(colores.sobreAcento, colores.acento) < CONTRASTE_MINIMO) {
    avisos.push({ tipo: "contraste_bajo", mensaje: "El texto del botón se lee poco. Prueba colores más opuestos." });
  }
  return avisos;
}

export async function renderizar(pedido: Pedido, id: FormatoId): Promise<Pieza> {
  const formato = formatos[id];
  const plantilla: Plantilla = plantillas[pedido.plantilla];
  const avisos = avisosDeColor(pedido.marca, pedido.contenido);

  const zona = plantilla.zonaFoto(formato);
  const recorte = pedido.foto && zona ? await recortar(pedido.foto, zona, pedido.encuadre) : undefined;
  if (recorte?.ampliada) {
    avisos.push({ tipo: "foto_pequena", mensaje: "La foto es pequeña para este formato y puede verse borrosa." });
  }
  const logo = pedido.logo ? await prepararLogo(pedido.logo) : undefined;

  let intento = { svg: "", cabe: false };
  let escala = 1;
  for (escala of ESCALAS) {
    intento = await dibujar(plantilla, {
      contenido: pedido.contenido, marca: pedido.marca, formato, escala, foto: recorte?.lista, logo,
    });
    if (intento.cabe) break;
  }
  if (!intento.cabe) {
    avisos.push({ tipo: "texto_no_cabe", mensaje: "El texto no cabe en este formato. Acórtalo un poco." });
  }

  // El texto ya viene convertido en trazos: buscar las fuentes del sistema solo demora.
  const crudo = new Resvg(intento.svg, { fitTo: { mode: "width", value: formato.w }, font: { loadSystemFonts: false } }).render().asPng();
  // La paleta reduce peso, pero daña las fotos: solo se usa en piezas sin foto.
  const png = await sharp(crudo).png({ compressionLevel: 9, palette: !recorte }).toBuffer();
  return { formato: id, png, avisos, escala };
}

// Si un formato falla, los demás se entregan igual.
export async function renderizarVarios(pedido: Pedido, ids: FormatoId[]): Promise<Resultado[]> {
  const resultados: Resultado[] = [];
  for (const id of ids) {
    try {
      resultados.push(await renderizar(pedido, id));
    } catch (error) {
      resultados.push({ formato: id, error: error instanceof Error ? error.message : "Error desconocido" });
    }
  }
  return resultados;
}
