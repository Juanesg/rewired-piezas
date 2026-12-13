# Piezas

[English](README.en.md)

**De un mensaje a todas tus redes.** Escribes una vez, pones tu marca y descargas piezas listas en 10 formatos. Gratis, abierto y en tu propio computador.

![Piezas para tres marcas ficticias en varios formatos](docs/imagenes/muestra.png)

## Qué hace

- Adapta un mismo mensaje a Instagram, LinkedIn, X, YouTube, WhatsApp y presentaciones. No estira la imagen: recompone el diseño.
- Trae tres plantillas: anuncio, producto y evento.
- Usa tu logo, tus colores y una de tres combinaciones tipográficas.
- Te deja elegir lo más importante de la foto para que no se corte.
- Avisa si un texto no cabe, si se lee poco o si la foto es muy pequeña.
- Descarga todo en un ZIP.
- Funciona en español y en inglés.

![La aplicación con una marca ficticia](docs/imagenes/app-es.png)

## Instalación

Necesitas [Node.js](https://nodejs.org) 22.18 o superior.

1. Descarga el proyecto con el botón **Code → Download ZIP** y descomprímelo. O clónalo:

   ```bash
   git clone https://github.com/Juanesg/rewired-piezas.git
   ```

2. Abre una terminal en esa carpeta e instala:

   ```bash
   npm ci
   ```

3. Abre la aplicación:

   ```bash
   npm start
   ```

Se abre en tu navegador. Para cerrarla, presiona `Ctrl+C` en la terminal.

## Privacidad

- Tus textos, tu logo y tus fotos no salen de tu computador.
- No hay cuentas, claves, analítica ni inteligencia artificial.
- La marca se guarda en la carpeta `.rewired-piezas` de tu usuario. Las fotos no se guardan.
- La aplicación solo acepta conexiones de tu propio equipo.

Los detalles están en la [política de seguridad](SECURITY.md).

## Formatos

| Red | Uso | Tamaño |
|---|---|---|
| Instagram | Publicación | 1080 × 1080 |
| Instagram | Publicación vertical | 1080 × 1350 |
| Instagram | Historia y portada de reel | 1080 × 1920 |
| LinkedIn | Publicación | 1200 × 1200 |
| LinkedIn | Enlace | 1200 × 627 |
| X | Publicación | 1600 × 900 |
| YouTube | Miniatura | 1280 × 720 |
| WhatsApp | Estado | 1080 × 1920 |
| Presentación | Lámina | 1920 × 1080 |

## Límites de esta versión

- No publica en redes: tú descargas y publicas.
- No admite logos SVG ni tipografías propias.
- Las tipografías incluidas cubren el alfabeto latino. No cubren emojis ni otros alfabetos.

## Lo que sigue

- Más plantillas.
- Textos sugeridos por IA, opcionales y con la clave de cada persona.
- Módulos para calificar clientes potenciales y hacerles seguimiento.

## Participa

Las ideas, los reportes y las plantillas nuevas son bienvenidos. Comienza por la [guía para contribuir](CONTRIBUTING.md).

## Licencia

[MIT](LICENSE). Las librerías y tipografías tienen sus propias licencias: consulta los [avisos de terceros](AVISOS.md).

Hecho por [rewi.ai](https://rewi.ai).
