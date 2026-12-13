# Cómo contribuir

Gracias por ayudar. Puedes escribir en español o en inglés.

## Antes de comenzar

- Para un error, abre un reporte con los pasos para repetirlo.
- Para un cambio grande, cuéntalo primero en un reporte. Así evitamos trabajo perdido.
- Para una falla de seguridad, no abras un reporte público: sigue la [política de seguridad](SECURITY.md).
- No subas marcas, fotos ni datos de otras personas sin su permiso. Los ejemplos usan marcas ficticias.

## Preparar el proyecto

```bash
npm ci
npm test
npm run tipos
npm run e2e
```

`npm run e2e` necesita Google Chrome instalado.

## Dónde está cada cosa

| Carpeta | Qué contiene |
|---|---|
| `src/motor` | Formatos, imágenes, fuentes y generación de piezas |
| `src/plantillas` | Las plantillas |
| `src/servidor` | Servidor local y seguridad |
| `src/interfaz` | Pantallas y textos en dos idiomas |
| `tests`, `pruebas-e2e` | Pruebas |

## Una plantilla nueva

1. Crea el archivo en `src/plantillas` a partir de una existente.
2. Agrégala en `src/plantillas/indice.ts`, en `src/servidor/contrato.ts` y en la interfaz, con sus textos en los dos idiomas.
3. Corre `npm run ejemplo` y revisa los 10 formatos.

## Al enviar un cambio

- Incluye una prueba que falle sin tu cambio.
- Escribe los textos visibles en español e inglés.
- Evita dependencias nuevas si no son necesarias.

---

## In English

Issues and pull requests are welcome in Spanish or English. Run the four commands above before opening a pull request, add a test that fails without your change, and keep visible text in both languages. Report security problems privately, as described in [SECURITY.md](SECURITY.md).
