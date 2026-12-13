# Seguridad · Security

## Reportar una falla

Usa **Security → Report a vulnerability** en este repositorio. El reporte es privado. No abras un reporte público ni incluyas datos personales reales.

*To report a vulnerability, use **Security → Report a vulnerability** in this repository. Please do not open a public issue.*

Solo la versión más reciente recibe correcciones.

## Cómo se protege la aplicación

- El servidor escucha solo en `127.0.0.1`.
- Comprueba el origen de cada petición y exige una clave aleatoria que cambia en cada inicio. Así otra página web no puede usar la aplicación.
- Una política de contenido impide cargar código o recursos externos.
- Las imágenes se verifican por su contenido, con límite de 15 MB y 40 megapíxeles, y se vuelven a codificar sin metadatos.
- En macOS y Linux, solo tu usuario puede leer la marca guardada. No está cifrada.
- Los errores no muestran rutas ni detalles internos.

## Lo que no cubre

La aplicación no protege contra otros programas que ya se ejecuten con tu usuario.
