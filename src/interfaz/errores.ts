import { ErrorApi } from "./api.ts";
import type { Textos } from "./textos.ts";

export function mensajeDeError(error: unknown, t: Textos): string {
  if (!(error instanceof ErrorApi)) return t.error_no_se_pudo_generar;
  return error.codigo === "sin_servidor" ? t.sinServidor : t[`error_${error.codigo}`];
}
