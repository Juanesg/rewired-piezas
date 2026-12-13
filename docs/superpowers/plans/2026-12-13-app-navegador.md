# Piezas, plan 2: app en el navegador

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una app local donde una persona configura su marca, escribe los textos, encuadra la foto, revisa los 10 formatos y descarga un ZIP.

**Architecture:** Un servidor Hono escucha solo en `127.0.0.1` y entrega una interfaz React. La interfaz pide las piezas una por una; el servidor valida, llama al motor del plan 1 y devuelve la imagen. Marca y logo se guardan en disco; la foto vive solo en memoria.

**Tech Stack:** Lo del plan 1, más Hono, React, Vite, fflate y Playwright.

**Diseño aprobado:** `docs/superpowers/specs/2026-12-13-piezas-design.md`

## Forma de este plan

Fija archivos, contratos, reglas y pruebas. Incluye código solo donde un error afectaría la seguridad. El resto se escribe al construir, siempre con la prueba primero. Nada de este plan se ha ejecutado todavía.

## Alcance

**Incluye:** marca, logo, textos a mano, foto con encuadre, vista previa, avisos, ZIP, español e inglés.

**No incluye:** textos con IA, tono de la marca (solo lo usa la IA), guardar la clave, licencia, README completo, paquete instalable, pruebas en Windows y Linux. Todo eso va en el plan 3.

## Global Constraints

- Se mantienen todas las restricciones del plan 1.
- El servidor escucha solo en `127.0.0.1`.
- Ninguna petición sale a internet: ni fuentes, ni analítica, ni telemetría.
- Toda entrada se valida con zod o con `validarImagen`.
- Los errores llegan a la interfaz como códigos, sin rutas ni detalles internos.
- Todos los textos visibles existen en español e inglés.
- Todo se puede usar con teclado y cada campo tiene etiqueta.
- Commits solo locales. No se crea repositorio en GitHub ni se hace push.

## Dependencias nuevas

| Librería | Versión | Licencia | Para qué |
|---|---|---|---|
| hono | 5.0.2 | MIT | Servidor |
| @hono/node-server | 2.1.11 | MIT | Ejecutar Hono en Node |
| react, react-dom | 19.3.1 | MIT | Interfaz |
| fflate | 0.8.4 | MIT | Crear el ZIP |
| vite | 8.4.2 | MIT | Empaquetar la interfaz (desarrollo) |
| @vitejs/plugin-react | 6.3.1 | MIT | React en Vite (desarrollo) |
| @playwright/test | 1.66.0 | Apache-2.0 | Prueba del recorrido (desarrollo) |
| @types/react, @types/react-dom | 19.3.3, 19.3.0 | MIT | Tipos (desarrollo) |

Playwright usa el Chrome ya instalado (`channel: "chrome"`), así que no descarga otro navegador. Después de instalar, `npm audit` debe seguir en cero.

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `src/servidor/seguridad.ts` | `Host`, `Origin`, token y cabeceras |
| `src/servidor/almacen.ts` | Guardar y leer marca y logo |
| `src/servidor/app.ts` | Rutas de la API; recibe sus dependencias y no abre puertos |
| `src/servidor/iniciar.ts` | Puerto, token, abrir el navegador |
| `src/interfaz/main.tsx`, `App.tsx`, `estilos.css` | Entrada, estado y estilo |
| `src/interfaz/api.ts` | Única pieza que habla con el servidor |
| `src/interfaz/textos.ts` | Español e inglés |
| `src/interfaz/PanelMarca.tsx` | Nombre, web, logo, colores y tipografía |
| `src/interfaz/PanelMensaje.tsx` | Plantilla, textos, foto y encuadre |
| `src/interfaz/VistaPrevia.tsx` | Formatos, avisos y descarga |
| `index.html`, `vite.config.ts` | Empaquetado |
| `pruebas-e2e/recorrido.spec.ts`, `playwright.config.ts` | Recorrido completo |

## Contrato de la API

Todas las rutas `/api/*` exigen el token en la cabecera `X-Piezas-Token`.

| Ruta | Recibe | Devuelve |
|---|---|---|
| `GET /api/marca` | nada | `{ marca: Marca \| null, hayLogo: boolean }` |
| `PUT /api/marca` | `Marca` en JSON | `204` |
| `PUT /api/logo` | bytes de la imagen | `204` |
| `GET /api/logo` | nada | PNG o `404` |
| `DELETE /api/logo` | nada | `204` |
| `PUT /api/foto` | bytes de la imagen | `{ id: string, w: number, h: number }` |
| `DELETE /api/foto` | nada | `204` |
| `POST /api/pieza` | `PedidoPieza & { formato }` | PNG; avisos en `X-Piezas-Avisos`, separados por comas |
| `POST /api/zip` | `PedidoPieza & { formatos }` | ZIP; formatos fallidos en `X-Piezas-Fallidos` |

```ts
type PedidoPieza = {
  plantilla: PlantillaId;
  contenido: Contenido;
  marca: Marca;
  fotoId?: string;
  encuadre?: { x: number; y: number }; // de 0 a 1
};
type CodigoError =
  | "no_autorizado" | "datos_invalidos" | "imagen_invalida" | "muy_grande"
  | "foto_no_disponible" | "no_se_pudo_guardar" | "no_se_pudo_generar";
// Todo error responde { codigo: CodigoError }
```

Reglas:

- JSON de máximo 64 KB; imágenes de máximo 15 MB. El límite se aplica mientras llegan los datos, no después.
- Solo hay una foto en memoria. Una nueva reemplaza a la anterior, y al cerrar la app desaparece.
- Las piezas se generan de a una para no agotar la memoria.
- El ZIP se entrega si al menos un formato salió bien. Si fallan todos, responde `no_se_pudo_generar`.
- Dentro del ZIP, los nombres son `<plantilla>-<formato>.png`: nunca usan texto de la persona.

---

### Task 1: Seguridad del servidor

**Files:** Create `src/servidor/seguridad.ts`; Test `tests/seguridad.test.ts`.

**Interfaces:** Produces `crearToken(): string`; `proteger(opciones: { token: string; puerto: () => number }): MiddlewareHandler`.

- [ ] Instalar las dependencias de la tabla con `--save-exact` y correr `npm audit`.
- [ ] Escribir las pruebas y verlas fallar:
  - `Host` distinto de `127.0.0.1:<puerto>` y `localhost:<puerto>` responde 403, también para archivos estáticos.
  - `Origin` ajeno responde 403, aunque el token sea correcto.
  - Sin token, o con uno de otra longitud, `/api/*` responde 401 sin lanzar una excepción.
  - Una petición válida pasa y trae las cabeceras de seguridad.
- [ ] Implementar:

```ts
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import type { MiddlewareHandler } from "hono";

const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'",
  "img-src 'self' blob:", "connect-src 'self'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join("; ");

export const crearToken = () => randomBytes(32).toString("base64url");

// Se comparan resúmenes para que la longitud no importe ni se filtre.
const resumen = (valor: string) => createHash("sha256").update(valor).digest();

export function proteger({ token, puerto }: { token: string; puerto: () => number }): MiddlewareHandler {
  const esperado = resumen(token);
  return async (c, next) => {
    c.header("Content-Security-Policy", CSP);
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "no-referrer");
    c.header("Cross-Origin-Resource-Policy", "same-origin");
    c.header("Cache-Control", "no-store");
    const anfitriones = [`127.0.0.1:${puerto()}`, `localhost:${puerto()}`];
    if (!anfitriones.includes(c.req.header("host") ?? "")) return c.json({ codigo: "no_autorizado" }, 403);
    const origen = c.req.header("origin");
    if (origen && !anfitriones.some((a) => origen === `http://${a}`)) return c.json({ codigo: "no_autorizado" }, 403);
    if (c.req.path.startsWith("/api/") && !timingSafeEqual(esperado, resumen(c.req.header("x-piezas-token") ?? ""))) {
      return c.json({ codigo: "no_autorizado" }, 401);
    }
    await next();
  };
}
```

- [ ] Ver pasar las pruebas y hacer commit: `feat: proteger el servidor local`.

### Task 2: Guardar la marca

**Files:** Create `src/servidor/almacen.ts`; Test `tests/almacen.test.ts`.

**Interfaces:** Produces `crearAlmacen(carpeta: string): Almacen`, con `leerMarca(): Promise<Marca | null>`, `guardarMarca(marca: Marca): Promise<void>`, `leerLogo(): Promise<Imagen | null>`, `guardarLogo(logo: Imagen): Promise<void>` y `borrarLogo(): Promise<void>`.

- [ ] Escribir las pruebas en una carpeta temporal y verlas fallar:
  - Lo guardado se lee igual.
  - Sin archivos, devuelve `null`.
  - En macOS y Linux, la carpeta queda en `0700` y los archivos en `0600`.
  - Un `marca.json` dañado no rompe la app: se conserva como `marca.danada.json` y devuelve `null`.
  - Dos guardados seguidos dejan el último, sin archivos a medias.
- [ ] Implementar. Carpeta por defecto: `~/.rewired-piezas`; la variable `PIEZAS_CARPETA` la cambia. Cada archivo se escribe con un nombre temporal y luego se renombra.
- [ ] Ver pasar las pruebas y hacer commit: `feat: guardar marca y logo en el equipo`.

### Task 3: API y arranque

**Files:** Create `src/servidor/app.ts`, `src/servidor/iniciar.ts`; Test `tests/app.test.ts`.

**Interfaces:**
- Consumes: `proteger`, `crearToken`, `crearAlmacen`, `validarImagen`, `renderizar`, `renderizarVarios`.
- Produces: `crearApp(opciones: { token: string; puerto: () => number; almacen: Almacen; estaticos?: string }): Hono`.

- [ ] Escribir las pruebas con `app.request()` y verlas fallar:
  - Cada ruta del contrato funciona con datos válidos.
  - JSON inválido, color inválido, formato inexistente y encuadre fuera de rango responden `datos_invalidos`.
  - Un SVG responde `imagen_invalida`; un cuerpo de más de 15 MB responde `muy_grande`, incluso sin `Content-Length`.
  - Un `fotoId` viejo responde `foto_no_disponible`.
  - Los avisos llegan en la cabecera.
  - El ZIP contiene los PNG pedidos, con sus medidas correctas.
  - Un error interno no revela rutas ni mensajes del sistema.
- [ ] Implementar `app.ts`.
- [ ] Implementar `iniciar.ts`: usa el puerto 4310 y, si está ocupado, uno libre. Abre `http://127.0.0.1:<puerto>/#t=<token>` y también muestra el enlace. Con `--sin-abrir`, solo lo muestra. El token va después de `#` para que no llegue a registros ni a cabeceras.
- [ ] Agregar scripts: `construir` (`vite build`) y `start` (construye e inicia).
- [ ] Ver pasar las pruebas y hacer commit: `feat: API local y arranque`.

### Task 4: Interfaz

**Files:** Create todos los archivos de `src/interfaz/`, `index.html`, `vite.config.ts`; Modify `tsconfig.json` (JSX y tipos del navegador); Test `tests/textos.test.ts`.

**Interfaces:** Consumes el contrato de la API, `formatos`, `contraste`, `esquemaMarca` y `esquemaContenido`. No importa `render.ts`, `fuentes.ts` ni `imagenes.ts`, que son de Node.

**Pantalla:** a la izquierda, Marca y Mensaje; a la derecha, la vista previa. En pantallas de menos de 900 px, una columna.

- [ ] Probar que español e inglés tienen exactamente las mismas claves y ninguna vacía.
- [ ] Construir `api.ts`: lee el token de la dirección, lo pasa a `sessionStorage`, lo borra de la barra y lo envía en cada petición. Sin token, la pantalla pide abrir el enlace de la terminal.
- [ ] Construir `PanelMarca`: guarda cuando los datos son válidos y muestra «Guardado». Avisa del contraste mientras se eligen los colores. En el primer uso carga la marca ficticia «Café Nube» como ejemplo.
- [ ] Construir `PanelMensaje`:
  - Tres plantillas, y solo los campos que cada una usa.
  - Contador de caracteres en título y bajada.
  - Foto por botón o arrastrándola.
  - Encuadre: se hace clic en el punto importante de la foto, o se ajusta con dos controles deslizantes. «Automático» vuelve al recorte del motor. Un solo encuadre vale para todos los formatos.
- [ ] Construir `VistaPrevia`:
  - Los 10 formatos, cada uno con su red, uso y medidas, y una casilla para incluirlo.
  - Espera 400 ms después del último cambio y cancela lo que quedó viejo.
  - Cada aviso explica qué pasa y qué hacer.
  - Si un formato falla, ofrece reintentar y los demás siguen.
  - Un botón descarga el ZIP de los formatos elegidos.
- [ ] Aplicar el estilo de Rewired 2.2 a la app, no a las piezas:
  - Fondo blanco, superficies `#F7F6F9`, texto y botón principal `#230054`.
  - Coral `#FF553E` solo en líneas, puntos y el paso actual; nunca en formas grandes ni textos pequeños.
  - Títulos en Space Grotesk y cuerpo en Inter, desde las fuentes ya instaladas.
  - Esquinas redondeadas y líneas finas. Respeta `prefers-reduced-motion`.
  - Al pie, «by rewi.ai» en texto, con enlace. No se incluye el archivo del logo.
- [ ] Correr `npm run tipos && npm run construir` y hacer commit: `feat: interfaz en español e inglés`.

### Task 5: Recorrido completo y revisión

**Files:** Create `playwright.config.ts`, `pruebas-e2e/recorrido.spec.ts`.

- [ ] Escribir el recorrido con una carpeta de datos temporal:
  1. Abrir la app y cambiar nombre y colores de la marca.
  2. Elegir Producto, escribir los textos y subir una foto.
  3. Mover el encuadre y comprobar que la imagen cambia.
  4. Escribir un texto enorme y ver el aviso; acortarlo y ver que desaparece.
  5. Quitar un formato, descargar el ZIP y comprobar que trae 9 piezas.
  6. Recargar y comprobar que la marca sigue ahí.
  7. Cambiar a inglés.
- [ ] Comprobar en la misma prueba que ninguna petición salió de `127.0.0.1` y que la consola no tiene errores.
- [ ] Recorrer la app solo con teclado y revisarla en 375, 900 y 1440 px de ancho.
- [ ] Medir el tiempo de los 10 formatos con una foto de 12 megapíxeles. Si pasa de 10 segundos, optimizar antes de cerrar.
- [ ] Correr `npm test && npm run tipos && npm run e2e && npm audit`.
- [ ] Buscar claves, rutas personales y marcas reales en los archivos.
- [ ] Hacer commit: `test: recorrido completo de la app`.

## Terminado cuando

- `npm start` abre la app y una persona llega del mensaje al ZIP sin usar más la terminal.
- Todas las pruebas pasan y la auditoría sigue en cero.
- La persona usó la app y la aprobó antes de comenzar el plan 3.

## Cambios durante la ejecución

- El encuadre ahora centra el punto elegido. Antes lo trataba como una proporción del espacio sobrante y el objeto podía quedar a un lado.
- El contrato de la API vive en `src/servidor/contrato.ts`, compartido con la interfaz.
- `mensajeDeError` vive en `src/interfaz/errores.ts`.
- Las pruebas de extremo a extremo usan el Chrome instalado, en una sesión aislada.
