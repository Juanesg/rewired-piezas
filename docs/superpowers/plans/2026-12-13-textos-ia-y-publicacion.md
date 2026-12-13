# Piezas, plan 3: textos con IA y preparación para publicar

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La IA propone tres textos que la persona edita, y el proyecto queda instalable, documentado y listo para publicarse.

**Architecture:** Un módulo `textos` recibe el mensaje y devuelve tres propuestas validadas, sin importar el proveedor. Solo el servidor local conoce la clave. El código se compila a JavaScript para que el paquete funcione una vez instalado.

**Tech Stack:** Lo de los planes 1 y 2, más los SDK oficiales de OpenAI y Anthropic.

**Diseño aprobado:** `docs/superpowers/specs/2026-12-13-piezas-design.md`

## Forma de este plan

Fija archivos, contratos, reglas y pruebas. El código se escribe al construir, siempre con la prueba primero. Nada de este plan se ha ejecutado todavía.

## Estado: 2026-12-13

Los textos con IA (tareas 1 a 3) y el paquete de npm (tarea 4) quedan para una versión futura. La primera versión pública no usa IA, no pide claves y no genera costos. Se hacen ahora las tareas 5 y 6, sin las partes de IA; la instalación es desde el repositorio.

## Alcance

**Incluye:** textos con IA, tono, clave de IA, paquete instalable, licencia, README en dos idiomas, guías para la comunidad y pruebas en tres sistemas.

**No incluye:** la página en rewi.ai, los módulos Leads y Seguimiento.

## Global Constraints

- Se mantienen las restricciones de los planes 1 y 2, con una excepción: al pedir textos, el servidor se conecta al proveedor elegido. Es la única salida a internet.
- La app funciona completa sin clave.
- Las pruebas automáticas nunca llaman a un proveedor real ni cuestan dinero.
- La clave no aparece en respuestas de la API, registros, errores, commits ni capturas.
- Versiones exactas y `npm audit` en cero.
- Las tareas 1 a 5 son locales. La tarea 6 tiene dos permisos propios.

## Dependencias nuevas

| Librería | Versión | Licencia |
|---|---|---|
| @anthropic-ai/sdk | 1.20.0 | Apache-2.0 |
| openai | 7.74.0 | Apache-2.0 |

`react` y `react-dom` pasan a desarrollo, porque Vite ya los incluye en la interfaz compilada.

## Modelos

| Proveedor | Por defecto | Precio por millón de tokens, entrada y salida |
|---|---|---|
| Anthropic | `claude-opus-5-5` | US$4 y US$20 |
| OpenAI | `gpt-6.2-sol` | US$2 y US$10 |

La persona puede escribir otro modelo. Una petición con 1.000 tokens de entrada y 2.000 de salida costaría unos US$0,044 con Anthropic y US$0,022 con OpenAI. Es una estimación: se medirá con el uso real. Paga la cuenta de quien usa la app.

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `src/textos/proponer.ts` | Instrucciones, validación y reintento |
| `src/textos/openai.ts`, `src/textos/anthropic.ts` | Una llamada a cada proveedor y traducción de sus errores |
| `src/servidor/configuracion.ts` | Proveedor, modelo y claves |
| `src/servidor/app.ts`, `contrato.ts` | Rutas nuevas |
| `src/interfaz/PanelTextos.tsx`, `PanelIA.tsx` | Propuestas y configuración |
| `tsconfig.servidor.json` | Compilación del servidor |
| `tests/textos-ia.test.ts`, `tests/configuracion.test.ts` | Pruebas |
| `LICENSE`, `README.md`, `README.en.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`, `AVISOS.md` | Documentos |
| `.github/` | Pruebas automáticas, revisión de dependencias y plantillas de reportes |

---

### Task 1: Proponer textos

**Contrato:**

```ts
type PedidoTextos = { mensaje: string; tono: string; plantilla: PlantillaId; idioma: "es" | "en" };
type Propuesta = { titulo: string; bajada: string; cta: string };
type Proveedor = (instrucciones: string, pedido: string, signal: AbortSignal) => Promise<unknown>;
proponer(pedido: PedidoTextos, proveedor: Proveedor): Promise<[Propuesta, Propuesta, Propuesta]>;
class ErrorTextos extends Error { codigo: "clave_invalida" | "sin_saldo" | "limite" | "modelo_no_disponible" | "sin_conexion" | "tardo_mucho" | "rechazado" | "respuesta_invalida" }
```

**Reglas:**

- `mensaje`: 1 a 1.000 caracteres. `tono`: hasta 200.
- Límites por propuesta: título 60, bajada 140, botón 24. Se comprueban en la app, porque los esquemas de los proveedores no garantizan longitudes.
- Las instrucciones prohíben inventar precios, fechas, descuentos, cifras y condiciones.
- Además, el código rechaza una propuesta con algún número que no esté en el mensaje. Los números escritos con letras no se detectan: por eso la persona siempre revisa.
- El mensaje va separado de las instrucciones y se trata como contenido.
- Si la respuesta no cumple, se reintenta una sola vez. El límite total es de 30 segundos, con `maxRetries: 0` en los SDK.
- Anthropic: `messages.parse` con `zodOutputFormat`, esfuerzo `low`, respaldo ante rechazos activado, y control de `stop_reason` antes de leer.
- OpenAI: `responses.parse` con `zodTextFormat`, `store: false`, y control de rechazo y respuesta incompleta.
- Cada cliente recibe la clave y la dirección del proveedor de forma explícita, con sus registros apagados. Así una variable del entorno no puede desviar la clave a otro servidor.

- [ ] Prueba que falla: tres propuestas correctas; una incompleta se reintenta; dos fallos dan `respuesta_invalida`; un texto muy largo y un precio inventado se rechazan; un número presente en el mensaje se acepta.
- [ ] Prueba que falla: cada adaptador, con un `fetch` simulado, envía solo lo permitido y traduce 401, 402, 404, 429, rechazo, corte de red y espera agotada.
- [ ] Implementar, ver pasar y hacer commit: `feat: proponer textos con IA`.

### Task 2: Configuración y clave

**Contrato:**

```ts
crearConfiguracion(carpeta: string, entorno: NodeJS.ProcessEnv): {
  leer(): Promise<{ proveedor: "openai" | "anthropic"; modelo: string; clave: "entorno" | "archivo" | null }>;
  guardar(c: { proveedor: "openai" | "anthropic"; modelo: string }): Promise<void>;
  guardarClave(proveedor, clave: string): Promise<void>;
  borrarClave(proveedor): Promise<void>;
  claveDe(proveedor): Promise<string | null>; // solo para uso interno del servidor
}
```

**Rutas:** `GET` y `PUT /api/ia`, `PUT` y `DELETE /api/ia/clave`, `POST /api/textos`.

**Reglas:**

- La variable de entorno (`OPENAI_API_KEY` o `ANTHROPIC_API_KEY`) manda sobre el archivo.
- `claves.json` usa los mismos permisos y la misma escritura segura que la marca. No está cifrado, y la interfaz y el README lo dicen.
- `GET /api/ia` informa de dónde viene la clave, nunca su valor ni un fragmento.
- El tono se agrega a la marca como campo opcional. Las marcas ya guardadas siguen funcionando.
- Una sola petición de textos a la vez.

- [ ] Prueba que falla: prioridad del entorno, permisos, borrar, marca vieja sin tono.
- [ ] Prueba que falla: se guarda una clave ficticia reconocible y no aparece en ninguna respuesta, error ni salida del servidor.
- [ ] Implementar, ver pasar y hacer commit: `feat: configurar la IA sin exponer la clave`.

### Task 3: Interfaz

- El panel **Tu mensaje** comienza con «¿Qué quieres comunicar?» y el botón **Proponer textos**.
- Junto al botón, antes del primer envío: qué se envía, qué no se envía y a qué proveedor. Por ejemplo: «Se envían tu mensaje, el tono, la plantilla y el idioma a OpenAI. Tu foto, tu logo y el resto de tu marca no salen de tu computador».
- Aparecen tres propuestas. **Usar esta** llena título, bajada y botón. No toca precio, fecha, lugar ni legales.
- Si la persona ya había escrito textos, **Deshacer** los recupera.
- Sin clave: se puede escribir a mano y hay un enlace para configurar la IA.
- Configuración: proveedor, modelo, clave en un campo de contraseña, **Guardar clave** y **Borrar clave**.
- Cada error tiene un mensaje claro en los dos idiomas. El mensaje escrito nunca se pierde.
- Cambiar la frase del pie: hoy dice que nada se envía, y con la IA ya no sería cierto siempre.

- [ ] Recorrido en Chrome con un proveedor simulado local: pedir, elegir, editar, deshacer y descargar.
- [ ] Recorrido sin clave, igual al del plan 2.
- [ ] Revisión visual en 375, 900 y 1440 píxeles, y con teclado.
- [ ] Commit: `feat: textos con IA en la interfaz`.

### Task 4: Paquete instalable

- `npm run construir` compila la interfaz y el servidor en `dist/`. El comando del paquete es `rewired-piezas`.
- El paquete incluye solo `dist/`, la licencia, los avisos y los README, mediante la lista `files`.
- El nombre `rewired-piezas` está libre en npm al 2026-12-13; `piezas` está ocupado.
- `private: true` se queda hasta la tarea 6, para impedir una publicación accidental.

- [ ] `npm pack`, instalar el archivo en una carpeta vacía y abrir la app desde ahí.
- [ ] Generar un ZIP con esa instalación, sin acceso al código original.
- [ ] Revisar la lista de archivos del paquete: sin pruebas, capturas personales ni rutas locales.
- [ ] Commit: `feat: paquete instalable`.

### Task 5: Documentos y pruebas en tres sistemas

- `LICENSE`: MIT. Titular propuesto: «Rewired». Se confirma antes de publicar.
- README en español e inglés: qué hace, captura, instalación paso a paso, IA opcional y su costo, qué datos salen y cuáles no, y límites conocidos.
- `AVISOS.md`: licencias de terceros. Las fuentes usan OFL; satori y resvg, MPL-2.0; libvips, que instala sharp, LGPL-3.0. Se usan sin modificar y npm las descarga por separado. Es una lectura técnica, no un concepto legal.
- `SECURITY.md`: reporte privado desde GitHub, sin correos personales.
- `CONTRIBUTING.md`, `CHANGELOG.md` y plantillas de reportes.
- GitHub Actions: pruebas, tipos, recorrido y auditoría en macOS, Windows y Linux con Node 22.18 y 26. Acciones fijadas por su identificador completo y permisos de solo lectura.
- Revisión automática de dependencias con Dependabot.

- [ ] Seguir el README desde cero en una carpeta nueva y medir el tiempo: menos de 10 minutos con Node instalado.
- [ ] Buscar claves, datos privados y marcas reales en archivos e historial.
- [ ] Commit: `docs: licencia, guías y pruebas automáticas`.

### Task 6: Publicación, con dos permisos separados

**Permiso 1: repositorio privado.** Crear `Juanesg/rewired-piezas` en privado y subir el proyecto.

- Antes de subir, cambiar el autor de los commits locales por la identidad pública de GitHub, para no mostrar el usuario ni el nombre del Mac. Se hace con una copia de respaldo, y solo porque nadie más tiene ese historial.
- Corregir lo que falle en Windows y Linux, que no se pueden probar en este equipo.

**Permiso 2: hacerlo público.** Solo con las pruebas en verde, la licencia confirmada y una última búsqueda de datos privados.

- Activar reporte privado de fallas, búsqueda de claves y protección de la rama principal.
- Publicar en npm es opcional y requiere que la persona responsable inicie sesión.

## Lo que decide la persona responsable

| Cuándo | Qué |
|---|---|
| Al terminar la tarea 3 | Escribir su clave en la app y probar los textos reales. Nadie más ve la clave. |
| Antes de la tarea 6 | Confirmar nombre y titular de la licencia |
| Tarea 6 | Los dos permisos |

## Cobertura del diseño

| Diseño | Tarea |
|---|---|
| Textos con IA y sus límites | 1 y 3 |
| Clave y privacidad | 2 y 3 |
| Errores de clave, saldo, red y espera | 1 y 3 |
| Instalación en menos de 10 minutos | 4 y 5 |
| macOS, Windows y Linux | 5 y 6 |
| Proyecto abierto | 5 y 6 |
