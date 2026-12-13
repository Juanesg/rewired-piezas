import sharp from "sharp";

export const MAX_BYTES = 15 * 1024 * 1024;
export const MAX_PIXELES = 40_000_000;
const PERMITIDOS = new Set(["png", "jpeg", "webp"]);

export class ErrorImagen extends Error {}

export type Encuadre = { x: number; y: number };
export type Imagen = { datos: Buffer; w: number; h: number };
export type ImagenLista = { uri: string; w: number; h: number };

// Comprueba el contenido real, no la extensión, y recodifica sin metadatos.
export async function validarImagen(entrada: Buffer): Promise<Imagen> {
  if (entrada.length > MAX_BYTES) throw new ErrorImagen("La imagen pesa más de 15 MB.");
  let meta;
  try {
    meta = await sharp(entrada, { limitInputPixels: false }).metadata();
  } catch {
    throw new ErrorImagen("El archivo no es una imagen PNG, JPG o WebP.");
  }
  if (!meta.format || !PERMITIDOS.has(meta.format)) {
    throw new ErrorImagen("El archivo no es una imagen PNG, JPG o WebP.");
  }
  if (meta.width * meta.height > MAX_PIXELES) {
    throw new ErrorImagen("La imagen tiene más de 40 megapíxeles.");
  }
  try {
    const { data, info } = await sharp(entrada, { limitInputPixels: MAX_PIXELES })
      .rotate() // aplica la orientación de la cámara antes de quitar los metadatos
      .png({ compressionLevel: 3 })
      .toBuffer({ resolveWithObject: true });
    return { datos: data, w: info.width, h: info.height };
  } catch {
    throw new ErrorImagen("La imagen está dañada y no se puede leer.");
  }
}

// Sin encuadre, sharp busca la zona de mayor interés. Con encuadre, manda la
// persona: marca el punto importante y el recorte lo deja lo más centrado posible.
// x e y van de 0 (izquierda, arriba) a 1 (derecha, abajo).
export async function recortar(
  imagen: Imagen,
  zona: { w: number; h: number },
  encuadre?: Encuadre,
): Promise<{ lista: ImagenLista; ampliada: boolean }> {
  const escala = Math.max(zona.w / imagen.w, zona.h / imagen.h);
  let tuberia = sharp(imagen.datos);
  if (encuadre) {
    const w = Math.max(zona.w, Math.round(imagen.w * escala));
    const h = Math.max(zona.h, Math.round(imagen.h * escala));
    const inicio = (punto: number, total: number, visible: number) =>
      Math.round(Math.min(total - visible, Math.max(0, punto * total - visible / 2)));
    tuberia = tuberia.resize(w, h, { fit: "fill" }).extract({
      left: inicio(encuadre.x, w, zona.w),
      top: inicio(encuadre.y, h, zona.h),
      width: zona.w,
      height: zona.h,
    });
  } else {
    tuberia = tuberia.resize(zona.w, zona.h, { fit: "cover", position: sharp.strategy.attention });
  }
  const datos = await tuberia.flatten({ background: "#ffffff" }).jpeg({ quality: 88 }).toBuffer();
  return {
    lista: { uri: `data:image/jpeg;base64,${datos.toString("base64")}`, w: zona.w, h: zona.h },
    ampliada: escala > 1,
  };
}

export async function prepararLogo(logo: Imagen): Promise<ImagenLista> {
  const { data, info } = await sharp(logo.datos)
    .resize(600, 200, { fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { uri: `data:image/png;base64,${data.toString("base64")}`, w: info.width, h: info.height };
}
