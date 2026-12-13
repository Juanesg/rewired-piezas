# Piezas: diseño de la primera versión

- **Fecha:** 2026-12-13
- **Estado:** pendiente de revisión final
- **Nombre:** provisional

## 1. Qué es

Una aplicación abierta que convierte un mensaje en piezas gráficas para redes, con la marca de quien la usa. La IA propone los textos y las plantillas resuelven el diseño.

**Para quién:** pymes y equipos pequeños de marketing en Latinoamérica, sin diseñador de tiempo completo.

**Contexto:** es el primer módulo de una idea mayor. Leads y Seguimiento vendrán después, cada uno con su propio diseño. Este módulo debe servir por sí solo.

### La primera versión está lista cuando

1. Alguien que no conoce el proyecto la instala y descarga su primer ZIP en menos de 10 minutos, siguiendo solo el README y con Node ya instalado.
2. Un mensaje produce los 10 formatos sin textos cortados ni encimados.
3. Funciona completa sin clave de IA, escribiendo los textos a mano.
4. Las pruebas pasan en macOS, Windows y Linux.

### Fuera de esta versión

Publicar en redes, imágenes generadas con IA, video, cuentas de usuario, servicio en la nube, leads, tipografías subidas por el usuario, logos SVG y demo en vivo. La página en rewi.ai es un trabajo aparte.

## 2. Recorrido

1. **Marca.** Nombre, logo, colores, una de tres combinaciones tipográficas, sitio web y tono. Se guarda y se reutiliza.
2. **Mensaje.** Qué se quiere comunicar, plantilla y foto opcional.
3. **Textos.** La IA devuelve tres propuestas. La persona elige una y la edita, o escribe la suya.
4. **Vista previa.** Se ven todos los formatos. Los que tienen un problema muestran un aviso concreto.
5. **Descarga.** Un ZIP con un PNG por formato elegido.

La persona siempre ve el texto final antes de descargar. La aplicación no publica nada.

## 3. Arquitectura

Aplicación local: un servidor en Node que también entrega la interfaz web.

- **Lenguaje:** TypeScript, con Node 22 o superior.
- **Servidor:** Hono.
- **Interfaz:** React con Vite.
- **Imágenes:** satori, resvg y sharp, como en el motor actual.
- **Validación:** zod en todas las entradas.
- **Pruebas:** Vitest y Playwright.

| Unidad | Qué hace | Depende de |
|---|---|---|
| `motor` | Recibe plantilla, textos, marca, foto y formato; devuelve un PNG y sus avisos. No conoce la web ni la IA. | satori, resvg, sharp |
| `plantillas` | Tres funciones que devuelven el árbol visual de una pieza. | Nada |
| `textos` | Pide propuestas a un proveedor y valida la respuesta. | API de OpenAI o Anthropic |
| `almacen` | Guarda y lee la marca y la configuración. | Disco local |
| `servidor` | Expone las unidades anteriores a la interfaz y aplica la seguridad. | Todas las anteriores |
| `interfaz` | Muestra el recorrido. Nunca recibe la clave de IA. | `servidor` |

### Flujo

```
mensaje + tono ──> textos ──> 3 propuestas ──> la persona elige y edita
                                                       │
marca + foto ──────────────────────────────────────────┤
                                                       v
                                        motor ──> PNG + avisos ──> ZIP
```

## 4. Motor y plantillas

Se parte del motor existente, que ya recompone el diseño según la proporción.

### Lo que se conserva

- Los 10 formatos, con sus medidas y zonas seguras.
- La escala tipográfica según el lado menor.
- El recorte de fotos por zona de interés.

### Lo que se corrige

| Hoy | En esta versión |
|---|---|
| Las fuentes se leen de una carpeta personal | Vienen dentro del proyecto, con su licencia |
| Marca, web y colores de Rewired por defecto | Siempre salen de la marca configurada |
| Si el texto no cabe, no avisa | Mide el resultado y avisa |
| El botón queda pegado al pie en formatos verticales | Separación mínima entre bloques |
| En piezas con foto, el texto puede tapar a la persona | La vista previa permite mover el encuadre |
| No acepta logo | Logo PNG, JPG o WebP |
| Solo funciona como comando y no tiene pruebas | Función reutilizable con pruebas |

### Plantillas

- **Anuncio:** solo texto, para mensajes institucionales o de servicios.
- **Producto:** foto, precio opcional, precio anterior y legales.
- **Evento:** título, fecha, lugar y llamado a la acción.

Las tres son neutras. La marca de ejemplo es ficticia y sus fotos son propias o de uso libre.

### Avisos

- **Texto que no cabe:** se comparan las medidas de cada bloque con la zona disponible. Primero se reduce la letra hasta un mínimo del 75 %; si aun así no cabe, se avisa. Nunca se corta en silencio.
- **Contraste bajo:** se avisa si el texto y el fondo no llegan a una relación de 4,5 a 1.
- **Foto pequeña:** se avisa si habría que ampliarla para llenar el formato.

Un aviso no impide descargar. La decisión es de la persona.

## 5. Textos con IA

- Proveedores: OpenAI y Anthropic, detrás de una misma función. El modelo se elige en la configuración.
- **Se envía:** el mensaje, el tono, la plantilla elegida, el idioma y los límites de longitud.
- **No se envía:** la foto, el logo, el nombre del archivo ni el resto de la marca.
- La interfaz lo explica junto al botón y nombra al proveedor, antes del primer envío.
- La respuesta debe cumplir una estructura fija: tres propuestas con título, bajada y llamado a la acción. Si no cumple, se reintenta una vez y luego se ofrece escribir a mano.
- La IA no debe inventar precios, fechas, descuentos ni condiciones. Esos campos, y los legales, solo los escribe la persona.
- La respuesta se trata siempre como texto, nunca como código ni como HTML.

## 6. Seguridad y privacidad

### Riesgos y controles

| Riesgo | Control |
|---|---|
| Otro equipo de la red abre la app | El servidor escucha solo en `127.0.0.1` |
| Una página web maliciosa le habla al servidor local | Se validan `Host` y `Origin`, y cada sesión usa un token aleatorio |
| Se filtra la clave de IA | No llega a la interfaz, a los registros ni a los mensajes de error |
| Un archivo subido es peligroso | Solo PNG, JPG y WebP, verificados por contenido; máximo 15 MB y 40 megapíxeles; se recodifican sin metadatos |
| Un nombre de archivo escapa de la carpeta | Los nombres internos los genera la app |
| Una dependencia está comprometida | Versiones fijadas, pocas dependencias y revisión automática |

### Clave de IA

Se lee de una variable de entorno o de un archivo de configuración en la carpeta del usuario, fuera del proyecto. En macOS y Linux, solo su dueño puede leer ese archivo. No está cifrado: el README lo dirá con claridad y recomendará la variable de entorno en equipos compartidos. La interfaz permite guardarla o borrarla, pero nunca la vuelve a mostrar.

### Datos

- Marca y configuración se guardan solo en el equipo.
- Las fotos se procesan en memoria y no se conservan.
- No hay telemetría.
- El repositorio no incluye claves, datos de clientes ni marcas de terceros.

## 7. Errores

| Situación | Qué ve la persona |
|---|---|
| No hay clave | Los campos para escribir a mano y un enlace para configurar la IA |
| Clave inválida o sin saldo | El motivo en lenguaje simple; su mensaje no se pierde |
| Sin conexión o el proveedor tarda más de 30 segundos | Opción de reintentar o escribir a mano |
| Falla un formato | Los demás se generan; el fallido muestra la causa |
| Archivo no válido | Qué formatos y tamaños se aceptan |
| Puerto ocupado | La app usa otro puerto libre y muestra la dirección |

## 8. Pruebas

- **Motor:** las tres plantillas en los 10 formatos, con textos cortos, largos y con tildes, eñes y signos de apertura.
- **Avisos:** casos que deben avisar y casos que no.
- **Textos:** respuestas simuladas correctas, incompletas y fallidas. Las pruebas automáticas no llaman a servicios reales ni cuestan dinero.
- **Seguridad:** origen ajeno, token ausente, archivo disfrazado, imagen gigante y búsqueda de la clave en respuestas y registros.
- **Recorrido completo:** del mensaje al ZIP, sin clave de IA.

Se ejecutan en macOS, Windows y Linux con cada cambio propuesto.

## 9. Proyecto abierto

- Licencia MIT. Antes de publicar se revisan las licencias de dependencias, fuentes y fotos.
- README en español e inglés, con capturas e instalación paso a paso.
- Guía para contribuir, política para reportar fallas de seguridad y plantillas para reportes.
- Interfaz en español e inglés.
- Versiones numeradas, con lista de cambios.

El repositorio será público solo con una aprobación explícita, después de buscar claves y datos privados en todos los archivos y en el historial.

## 10. Orden de construcción

1. Motor con fuentes incluidas, marca configurable y avisos.
2. Las tres plantillas y sus pruebas.
3. Servidor local con sus controles de seguridad.
4. Interfaz y descarga, escribiendo los textos a mano.
5. Textos con IA.
6. Documentación y prueba de instalación desde cero.

Al terminar el paso 4 ya existe una versión útil, aunque todavía sin IA.
