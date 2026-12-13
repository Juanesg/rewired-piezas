# Piezas, plan 1: motor y plantillas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un motor que convierte textos, marca y foto en 10 piezas PNG, con tres plantillas y avisos comprobados.

**Architecture:** Funciones puras de TypeScript, sin servidor, interfaz ni IA. Cada plantilla devuelve un árbol visual; el motor lo mide, reduce la letra si hace falta, lo dibuja y devuelve la imagen con sus avisos.

**Tech Stack:** Node, TypeScript, satori, resvg, sharp, zod, Fontsource y Vitest.

**Diseño aprobado:** `docs/superpowers/specs/2026-12-13-piezas-design.md`

## Alcance

Este plan cubre los pasos 1 y 2 del orden de construcción. Después vienen dos planes más:

- **Plan 2:** servidor local seguro, interfaz en español e inglés, y descarga en ZIP (pasos 3 y 4).
- **Plan 3:** textos con IA, documentación, licencia, revisión en los tres sistemas y preparación para publicar (pasos 5 y 6).

## Global Constraints

- Node 22.18 o superior: ejecuta TypeScript sin compilar.
- Licencia del proyecto: MIT. Dependencias y fuentes solo con licencias abiertas compatibles.
- Sin marcas reales, datos de clientes, claves ni rutas personales en ningún archivo.
- Imágenes: solo PNG, JPG o WebP; máximo 15 MB y 40 megapíxeles; se recodifican sin metadatos.
- El texto nunca se corta en silencio: la letra baja hasta 75 % y, si aun así no cabe, se avisa.
- Contraste mínimo: 4,5 a 1.
- Foto y texto no se superponen.
- Los avisos no impiden entregar la pieza.
- Todo ocurre en el equipo. Los commits son locales: no se crea repositorio en GitHub ni se hace push.

## Estado del código

El código de este plan se ensayó en una carpeta temporal: pasaron las 17 pruebas y la revisión de tipos, y se generaron 30 piezas de ejemplo. El ensayo tuvo dos límites que la ejecución debe cubrir:

- Usó un sustituto mínimo de Vitest, porque Vitest no estaba instalado.
- Usó Space Grotesk e Inter Tight en lugar de las seis fuentes definitivas.

Las versiones de satori, resvg y sharp son las que ya usa el motor original. Hay una versión más nueva de satori (0.65.0); actualizarla es un cambio aparte, con estas pruebas como red.

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `src/motor/formatos.ts` | Medidas y zonas seguras |
| `src/motor/esquemas.ts` | Validación de marca y contenido |
| `src/motor/contraste.ts` | Cálculo de contraste |
| `src/motor/fuentes.ts` | Carga de las tres combinaciones tipográficas |
| `src/motor/imagenes.ts` | Validar, recortar y preparar imágenes |
| `src/motor/render.ts` | Medir, dibujar y reunir avisos |
| `src/plantillas/base.ts` | Piezas comunes de las plantillas |
| `src/plantillas/{anuncio,producto,evento}.ts` | Una plantilla por archivo |
| `src/plantillas/indice.ts` | Lista de plantillas |
| `scripts/ejemplo.ts` | Genera 30 piezas con una marca ficticia |

---

### Task 1: Base del proyecto, marca y formatos

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`
- Create: `src/motor/formatos.ts`
- Create: `src/motor/esquemas.ts`
- Create: `src/motor/contraste.ts`
- Create: `src/motor/fuentes.ts`
- Test: `tests/basicos.test.ts`

**Interfaces:**
- Consumes: nada.
- Produces: `formatos`, `formatoIds: FormatoId[]`, `Formato`; `esquemaMarca`, `esquemaContenido`, `Marca`, `Contenido`; `contraste(a: string, b: string): number`, `CONTRASTE_MINIMO`; `cargarFuentes(tipografia: Marca["tipografia"]): Fuente[]`.

- [ ] **Crear la configuración**

Trabajar en `~/rewired-piezas`.

**`package.json`**

```json
{
  "name": "rewired-piezas",
  "version": "0.1.0",
  "private": true,
  "description": "Convierte un mensaje en piezas para redes con tu marca.",
  "license": "MIT",
  "type": "module",
  "engines": { "node": ">=22.18" },
  "scripts": {
    "test": "vitest run",
    "tipos": "tsc --noEmit",
    "ejemplo": "node scripts/ejemplo.ts"
  }
}
```

**`tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2023",
    "lib": ["ES2023"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "types": ["node"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "erasableSyntaxOnly": true,
    "allowImportingTsExtensions": true,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src", "tests", "scripts"]
}
```

**`.gitignore`**

```gitignore
node_modules/
salidas/
.env*
.DS_Store
```

- [ ] **Instalar dependencias e iniciar git**

```bash
npm install --save-exact satori@0.41.0 @resvg/resvg-js@2.6.2 sharp@0.35.5 zod@3.25.76 @fontsource/space-grotesk@5.3.1 @fontsource/inter@5.3.2 @fontsource/playfair-display@5.3.1 @fontsource/source-sans-3@5.3.2 @fontsource/poppins@5.3.1 @fontsource/nunito-sans@5.3.1
npm install --save-dev --save-exact vitest@5.1.2 typescript@5.9.3 @types/node@26.6.12
git init -b main
```

Expected: se crea `package-lock.json` sin errores.

- [ ] **Escribir la prueba**

**`tests/basicos.test.ts`**

```ts
import { expect, test } from "vitest";
import { contraste } from "../src/motor/contraste.ts";
import { esquemaContenido, esquemaMarca } from "../src/motor/esquemas.ts";
import { formatoIds } from "../src/motor/formatos.ts";
import { cargarFuentes } from "../src/motor/fuentes.ts";

const marca = {
  nombre: "Café Nube",
  tipografia: "moderna",
  colores: { fondo: "#FFFFFF", texto: "#000000", acento: "#B5401F", sobreAcento: "#FFFFFF" },
};

test("hay diez formatos", () => {
  expect(formatoIds.length).toBe(10);
});

test("el contraste va de 1 a 21", () => {
  expect(Math.round(contraste("#000000", "#FFFFFF"))).toBe(21);
  expect(contraste("#B5401F", "#B5401F")).toBe(1);
});

test("la marca acepta datos válidos y rechaza colores inválidos", () => {
  expect(esquemaMarca.parse(marca).web).toBe("");
  const mala = { ...marca, colores: { ...marca.colores, fondo: "red;url(x)" } };
  expect(esquemaMarca.safeParse(mala).success).toBe(false);
});

test("el contenido exige título", () => {
  expect(esquemaContenido.safeParse({ titulo: "  " }).success).toBe(false);
});

test("cada combinación trae sus tres fuentes", () => {
  for (const tipografia of ["moderna", "clasica", "amigable"] as const) {
    expect(cargarFuentes(tipografia).length).toBe(3);
  }
});
```

- [ ] **Comprobar que falla**

Run: `npx vitest run tests/basicos.test.ts`
Expected: FAIL, no encuentra `src/motor/contraste.ts`.

- [ ] **Escribir el código**

**`src/motor/formatos.ts`**

```ts
export type Formato = {
  red: string;
  uso: string;
  w: number;
  h: number;
  // Franjas que cada red tapa con sus botones, en píxeles.
  seguro: { arriba: number; abajo: number; lados: number };
};

export const formatos = {
  ig_feed_cuadrado: { red: "Instagram", uso: "feed", w: 1080, h: 1080, seguro: { arriba: 0, abajo: 0, lados: 60 } },
  ig_feed_vertical: { red: "Instagram", uso: "feed 4:5", w: 1080, h: 1350, seguro: { arriba: 0, abajo: 0, lados: 60 } },
  ig_story: { red: "Instagram", uso: "story", w: 1080, h: 1920, seguro: { arriba: 250, abajo: 320, lados: 60 } },
  ig_reel_cover: { red: "Instagram", uso: "reel", w: 1080, h: 1920, seguro: { arriba: 250, abajo: 420, lados: 80 } },
  li_feed: { red: "LinkedIn", uso: "feed", w: 1200, h: 1200, seguro: { arriba: 0, abajo: 0, lados: 60 } },
  li_horizontal: { red: "LinkedIn", uso: "enlace", w: 1200, h: 627, seguro: { arriba: 0, abajo: 0, lados: 60 } },
  x_post: { red: "X", uso: "post", w: 1600, h: 900, seguro: { arriba: 0, abajo: 0, lados: 70 } },
  yt_thumb: { red: "YouTube", uso: "miniatura", w: 1280, h: 720, seguro: { arriba: 0, abajo: 90, lados: 60 } },
  wa_estado: { red: "WhatsApp", uso: "estado", w: 1080, h: 1920, seguro: { arriba: 220, abajo: 260, lados: 60 } },
  presentacion: { red: "Presentación", uso: "lámina", w: 1920, h: 1080, seguro: { arriba: 0, abajo: 0, lados: 90 } },
} satisfies Record<string, Formato>;

export type FormatoId = keyof typeof formatos;
export const formatoIds = Object.keys(formatos) as FormatoId[];
```

**`src/motor/esquemas.ts`**

```ts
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
```

**`src/motor/contraste.ts`**

```ts
export const CONTRASTE_MINIMO = 4.5;

function luminancia(hex: string): number {
  const canal = (inicio: number) => {
    const v = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

// Fórmula de contraste de WCAG 2: de 1 (iguales) a 21 (negro sobre blanco).
export function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
```

**`src/motor/fuentes.ts`**

```ts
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
```

- [ ] **Comprobar que pasa**

Run: `npx vitest run tests/basicos.test.ts && npm run tipos`
Expected: 5 pruebas pasan y no hay errores de tipos.

- [ ] **Commit local**

```bash
git add package.json package-lock.json tsconfig.json .gitignore docs src tests
git commit -m "feat: base del motor, marca y formatos"
```

### Task 2: Imágenes seguras y encuadre

**Files:**
- Create: `src/motor/imagenes.ts`
- Test: `tests/imagenes.test.ts`

**Interfaces:**
- Consumes: nada de otras tareas.
- Produces: `validarImagen(entrada: Buffer): Promise<Imagen>`; `recortar(imagen: Imagen, zona: { w: number; h: number }, encuadre?: Encuadre): Promise<{ lista: ImagenLista; ampliada: boolean }>`; `prepararLogo(logo: Imagen): Promise<ImagenLista>`; `ErrorImagen`, `MAX_BYTES`, `MAX_PIXELES`.

- [ ] **Escribir la prueba**

**`tests/imagenes.test.ts`**

```ts
import sharp from "sharp";
import { expect, test } from "vitest";
import { MAX_BYTES, recortar, validarImagen } from "../src/motor/imagenes.ts";

const lisa = (w: number, h: number, color = "#336699") =>
  sharp({ create: { width: w, height: h, channels: 3, background: color } });

// Mitad izquierda roja y mitad derecha azul.
const bicolor = async () =>
  sharp(await lisa(400, 200, "#ff0000").png().toBuffer())
    .composite([{ input: await lisa(200, 200, "#0000ff").png().toBuffer(), left: 200, top: 0 }])
    .png()
    .toBuffer();

const centro = async (uri: string) => {
  const datos = Buffer.from(uri.split(",")[1] ?? "", "base64");
  const { channels } = await sharp(datos).stats();
  return channels.map((c) => Math.round(c.mean));
};

test("acepta PNG, JPG y WebP, y quita los metadatos", async () => {
  const jpg = await lisa(50, 40).withExif({ IFD0: { Copyright: "privado" } }).jpeg().toBuffer();
  for (const entrada of [await lisa(50, 40).png().toBuffer(), jpg, await lisa(50, 40).webp().toBuffer()]) {
    const imagen = await validarImagen(entrada);
    expect(imagen.w).toBe(50);
    expect((await sharp(imagen.datos).metadata()).exif).toBe(undefined);
  }
});

test("rechaza SVG, GIF, texto disfrazado y archivos pesados", async () => {
  const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>');
  const gif = await lisa(9, 9).gif().toBuffer();
  for (const mala of [svg, gif, Buffer.from("hola"), Buffer.alloc(MAX_BYTES + 1)]) {
    await expect(validarImagen(mala)).rejects.toThrow();
  }
});

test("rechaza imágenes de más de 40 megapíxeles", async () => {
  const enorme = await lisa(8000, 5001).png().toBuffer();
  await expect(validarImagen(enorme)).rejects.toThrow("40 megapíxeles");
});

test("el encuadre decide qué parte se ve", async () => {
  const foto = await validarImagen(await bicolor());
  const izquierda = await recortar(foto, { w: 100, h: 100 }, { x: 0, y: 0 });
  const derecha = await recortar(foto, { w: 100, h: 100 }, { x: 1, y: 0 });
  const [rojoI = 0] = await centro(izquierda.lista.uri);
  const [rojoD = 0] = await centro(derecha.lista.uri);
  expect(rojoI).toBeGreaterThan(200);
  expect(rojoD).toBeLessThan(50);
});

test("avisa si hay que ampliar la foto", async () => {
  const foto = await validarImagen(await bicolor());
  expect((await recortar(foto, { w: 100, h: 100 })).ampliada).toBe(false);
  expect((await recortar(foto, { w: 900, h: 900 })).ampliada).toBe(true);
});
```

- [ ] **Comprobar que falla**

Run: `npx vitest run tests/imagenes.test.ts`
Expected: FAIL, no encuentra `src/motor/imagenes.ts`.

- [ ] **Escribir el código**

**`src/motor/imagenes.ts`**

```ts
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
// persona: x e y van de 0 (izquierda, arriba) a 1 (derecha, abajo).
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
    const limitar = (n: number) => Math.min(1, Math.max(0, n));
    tuberia = tuberia.resize(w, h, { fit: "fill" }).extract({
      left: Math.round((w - zona.w) * limitar(encuadre.x)),
      top: Math.round((h - zona.h) * limitar(encuadre.y)),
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
```

- [ ] **Comprobar que pasa**

Run: `npx vitest run tests/imagenes.test.ts && npm run tipos`
Expected: 5 pruebas pasan y no hay errores de tipos.

- [ ] **Commit local**

```bash
git add src/motor/imagenes.ts tests/imagenes.test.ts
git commit -m "feat: validar y encuadrar imágenes"
```

### Task 3: Plantillas, medición y dibujo

**Files:**
- Create: `src/plantillas/base.ts`
- Create: `src/plantillas/anuncio.ts`
- Create: `src/plantillas/producto.ts`
- Create: `src/plantillas/evento.ts`
- Create: `src/plantillas/indice.ts`
- Create: `src/motor/render.ts`
- Test: `tests/render.test.ts`

**Interfaces:**
- Consumes: todo lo que producen las tareas 1 y 2.
- Produces: `renderizar(pedido: Pedido, id: FormatoId): Promise<Pieza>`; `renderizarVarios(pedido: Pedido, ids: FormatoId[]): Promise<Resultado[]>`; `Pedido`, `Pieza`, `Resultado`, `Aviso`; `plantillas`, `PlantillaId`.

> En `base.ts`, `minHeight: 0` es indispensable. Sin él, la zona crece con el contenido y el aviso de texto largo nunca aparece. El ensayo encontró ese fallo.

- [ ] **Escribir la prueba**

**`tests/render.test.ts`**

```ts
import sharp from "sharp";
import { expect, test } from "vitest";
import { esquemaContenido, esquemaMarca } from "../src/motor/esquemas.ts";
import { formatoIds, formatos, type FormatoId } from "../src/motor/formatos.ts";
import { validarImagen } from "../src/motor/imagenes.ts";
import { renderizar, renderizarVarios, type Pedido } from "../src/motor/render.ts";
import { plantillas, type PlantillaId } from "../src/plantillas/indice.ts";

const marca = esquemaMarca.parse({
  nombre: "Café Nube",
  web: "cafenube.example",
  tipografia: "moderna",
  colores: { fondo: "#FFF8EF", texto: "#2B1A12", acento: "#B5401F", sobreAcento: "#FFFFFF" },
});
const contenido = esquemaContenido.parse({
  titulo: "¿Mañana hay café?",
  bajada: "Sí: año nuevo, tostión nueva.",
  cta: "Pídelo ya",
  precio: "$38.000",
  precioAntes: "$45.000",
  fecha: "Sábado 14 de marzo",
  lugar: "Tienda principal",
  legal: "Hasta agotar existencias.",
});
const lisa = (w: number, h: number) =>
  sharp({ create: { width: w, height: h, channels: 3, background: "#886644" } }).png().toBuffer();
const foto = await validarImagen(await lisa(2000, 2000));
const logo = await validarImagen(await lisa(400, 100));

for (const plantilla of Object.keys(plantillas) as PlantillaId[]) {
  test(`${plantilla}: texto normal en los diez formatos, sin avisos`, async () => {
    for (const r of await renderizarVarios({ plantilla, contenido, marca, foto, logo }, formatoIds)) {
      if ("error" in r) throw new Error(`${r.formato}: ${r.error}`);
      const meta = await sharp(r.png).metadata();
      expect([r.formato, meta.width, meta.height]).toEqual([r.formato, formatos[r.formato].w, formatos[r.formato].h]);
      expect([r.formato, r.avisos]).toEqual([r.formato, []]);
    }
  }, 60_000);
}

const largo = { ...contenido, titulo: "Palabra ".repeat(25).trim(), bajada: "Detalle ".repeat(50).trim() };

test("un texto largo reduce la letra y no avisa si así cabe", async () => {
  const pieza = await renderizar({ plantilla: "producto", contenido: largo, marca, foto }, "li_horizontal");
  expect(pieza.escala).toBeLessThan(1);
  expect(pieza.avisos).toEqual([]);
});

test("un texto enorme baja hasta 75 % y avisa", async () => {
  const enorme = { ...largo, titulo: "MMMMMMM ".repeat(25).trim(), legal: "Condición ".repeat(40).trim() };
  const pieza = await renderizar({ plantilla: "producto", contenido: enorme, marca, foto }, "li_horizontal");
  expect(pieza.escala).toBe(0.75);
  expect(pieza.avisos.map((a) => a.tipo)).toEqual(["texto_no_cabe"]);
});

test("avisa por contraste bajo y por foto pequeña", async () => {
  const palida = { ...marca, colores: { ...marca.colores, texto: "#F0E8DF" } };
  const chica = await validarImagen(await lisa(100, 100));
  const pieza = await renderizar({ plantilla: "producto", contenido, marca: palida, foto: chica }, "ig_feed_cuadrado");
  expect(pieza.avisos.map((a) => a.tipo)).toEqual(["contraste_bajo", "foto_pequena"]);
});

test("si un formato falla, los demás se entregan", async () => {
  const pedido: Pedido = { plantilla: "anuncio", contenido, marca };
  const [malo, bueno] = await renderizarVarios(pedido, ["no_existe" as FormatoId, "x_post"]);
  expect(malo !== undefined && "error" in malo).toBe(true);
  expect(bueno !== undefined && "png" in bueno).toBe(true);
});
```

- [ ] **Comprobar que falla**

Run: `npx vitest run tests/render.test.ts`
Expected: FAIL, no encuentra `src/motor/render.ts`.

- [ ] **Escribir el código**

**`src/plantillas/base.ts`**

```ts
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
    props: { style: { display: "flex", ...estilo }, children: hijos.filter((h) => h !== null) },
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
```

**`src/plantillas/anuncio.ts`**

```ts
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
```

**`src/plantillas/producto.ts`**

```ts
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
```

**`src/plantillas/evento.ts`**

```ts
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
```

**`src/plantillas/indice.ts`**

```ts
import { anuncio } from "./anuncio.ts";
import type { Plantilla } from "./base.ts";
import { evento } from "./evento.ts";
import { producto } from "./producto.ts";

export const plantillas = { anuncio, producto, evento } satisfies Record<string, Plantilla>;
export type PlantillaId = keyof typeof plantillas;
```

**`src/motor/render.ts`**

```ts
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
  const arbol = plantilla.arbol(contexto) as unknown as Parameters<typeof satori>[0];
  const svg = await satori(arbol, {
    width: contexto.formato.w,
    height: contexto.formato.h,
    fonts: cargarFuentes(contexto.marca.tipografia),
    onNodeDetected: (nodo) => {
      if (nodo.key === ZONA || nodo.key === CONTENIDO) altos.set(String(nodo.key), nodo.height);
    },
  });
  const zona = altos.get(ZONA);
  const contenido = altos.get(CONTENIDO);
  if (zona === undefined || contenido === undefined) throw new Error("La plantilla no tiene bloques medibles.");
  return { svg, cabe: contenido <= zona + 1 };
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

  const crudo = new Resvg(intento.svg, { fitTo: { mode: "width", value: formato.w } }).render().asPng();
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
```

- [ ] **Comprobar que pasa**

Run: `npx vitest run tests/render.test.ts && npm run tipos`
Expected: 7 pruebas pasan y no hay errores de tipos.

- [ ] **Commit local**

```bash
git add src tests/render.test.ts
git commit -m "feat: tres plantillas con medición y avisos"
```

### Task 4: Ejemplos y revisión visual

**Files:**
- Create: `scripts/ejemplo.ts`

**Interfaces:**
- Consumes: `renderizarVarios`, `validarImagen`, `esquemaMarca`, `esquemaContenido`, `formatoIds`.
- Produces: `npm run ejemplo`, que escribe `salidas/<plantilla>/<formato>.png`.

- [ ] **Escribir el generador de ejemplos**

**`scripts/ejemplo.ts`**

```ts
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { esquemaContenido, esquemaMarca } from "../src/motor/esquemas.ts";
import { formatoIds } from "../src/motor/formatos.ts";
import { validarImagen } from "../src/motor/imagenes.ts";
import { renderizarVarios, type Pedido } from "../src/motor/render.ts";

// Marca y foto ficticias: la foto es un degradado hecho aquí mismo.
const marca = esquemaMarca.parse({
  nombre: "Café Nube",
  web: "cafenube.example",
  tipografia: "moderna",
  colores: { fondo: "#FFF8EF", texto: "#2B1A12", acento: "#B5401F", sobreAcento: "#FFFFFF" },
});
const foto = await validarImagen(
  await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="2000">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#E9B98A"/><stop offset="1" stop-color="#6B3A22"/></linearGradient></defs>
    <rect width="2000" height="2000" fill="url(#g)"/><circle cx="1000" cy="1000" r="480" fill="#FFF8EF"/><circle cx="1000" cy="1000" r="400" fill="#3A2015"/></svg>`)).png().toBuffer(),
);

const pedidos: Pedido[] = [
  { plantilla: "anuncio", marca, contenido: esquemaContenido.parse({ antetitulo: "Para oficinas", titulo: "Café fresco para tu equipo, cada semana", bajada: "Elige el grano, nosotros lo llevamos recién tostado.", cta: "Pide una muestra" }) },
  { plantilla: "producto", marca, foto, contenido: esquemaContenido.parse({ titulo: "Nuestra mezcla de la casa", bajada: "Notas de panela y cacao.", precio: "$38.000", precioAntes: "$45.000", cta: "Compra en línea", legal: "Precio de ejemplo. Válido hasta agotar existencias." }) },
  { plantilla: "evento", marca, foto, contenido: esquemaContenido.parse({ antetitulo: "Taller abierto", titulo: "¿Cómo catar café en casa?", fecha: "Sábado 14 de marzo, 10:00 a. m.", lugar: "Tienda principal", cta: "Reserva tu cupo" }) },
];

for (const pedido of pedidos) {
  const carpeta = path.join("salidas", pedido.plantilla);
  await mkdir(carpeta, { recursive: true });
  for (const r of await renderizarVarios(pedido, formatoIds)) {
    if ("error" in r) {
      console.error(`falla  ${pedido.plantilla}/${r.formato}: ${r.error}`);
      process.exitCode = 1;
      continue;
    }
    await writeFile(path.join(carpeta, `${r.formato}.png`), r.png);
    console.log(`ok  ${pedido.plantilla}/${r.formato}  escala ${r.escala}  ${r.avisos.map((a) => a.tipo).join(", ")}`);
  }
}
```

- [ ] **Generar las piezas**

Run: `npm run ejemplo`
Expected: 30 líneas que comienzan con `ok`, escala 1 y sin avisos.

- [ ] **Revisar las 30 imágenes a ojo**

Abrir cada PNG de `salidas/` y confirmar:

- ningún texto está cortado ni encima de otro;
- tildes, eñes y signos de apertura se ven bien;
- el botón está separado de la firma;
- en story, reel y estado, el texto queda dentro de la zona segura.

Cambiar `tipografia` a `clasica` y luego a `amigable`, generar y revisar otra vez. Devolverla a `moderna`.

- [ ] **Correr todo**

Run: `npm test && npm run tipos && npm audit --omit=dev`
Expected: 17 pruebas pasan, sin errores de tipos ni vulnerabilidades conocidas. Si `npm audit` reporta alguna, anotarla y decidir antes de seguir.

- [ ] **Commit local**

```bash
git add scripts/ejemplo.ts
git commit -m "feat: piezas de ejemplo con marca ficticia"
```

## Terminado cuando

- Las 17 pruebas y los tipos pasan con las dependencias reales.
- Las 30 piezas se revisaron con las tres combinaciones tipográficas.
- La persona vio los ejemplos y los aprobó antes de comenzar el plan 2.

## Cambios durante la ejecución

- **Versiones:** `npm audit` reportó fallas conocidas en `zod` 3.25.76 y en `fflate`, que llega con `satori` 0.41.0. Se usan `zod` 4.6.7 y `satori` 0.65.0.
- **Márgenes:** satori 0.65.0 suma los márgenes al ancho de cada caja y las piezas se salían del lienzo. `caja()` fija ahora `boxSizing: "border-box"`.
- **Detección:** `render.ts` comprueba que ningún bloque salga del lienzo. Sin la corrección anterior, 5 de las 17 pruebas fallan.

El código de referencia es el del repositorio; los bloques de este plan muestran la versión inicial.
