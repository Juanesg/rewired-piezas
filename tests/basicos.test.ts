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
