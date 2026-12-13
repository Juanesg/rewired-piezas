import { expect, test } from "vitest";
import { en, es } from "../src/interfaz/textos.ts";

test("español e inglés tienen las mismas claves y ninguna vacía", () => {
  expect(Object.keys(en)).toEqual(Object.keys(es));
  for (const valor of [...Object.values(es), ...Object.values(en)]) expect(valor.trim()).not.toBe("");
});
