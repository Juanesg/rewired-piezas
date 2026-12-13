import type { Marca } from "../motor/esquemas.ts";
import type { FormatoId } from "../motor/formatos.ts";
import type { CodigoError, PedidoPieza } from "../servidor/contrato.ts";

export class ErrorApi extends Error {
  readonly codigo: CodigoError | "sin_servidor";
  constructor(codigo: CodigoError | "sin_servidor") {
    super(codigo);
    this.codigo = codigo;
  }
}

const CLAVE = "piezas-token";

// El token llega una vez en la dirección; se guarda para esta pestaña y se borra de la barra.
function tomarToken(): string | null {
  const recibido = new URLSearchParams(location.hash.slice(1)).get("t");
  if (recibido) {
    sessionStorage.setItem(CLAVE, recibido);
    history.replaceState(null, "", location.pathname);
  }
  return sessionStorage.getItem(CLAVE);
}
const token = tomarToken();
export const hayToken = token !== null;

async function pedir(metodo: string, ruta: string, cuerpo?: BodyInit, signal?: AbortSignal): Promise<Response> {
  let respuesta: Response;
  try {
    respuesta = await fetch(ruta, {
      method: metodo,
      headers: { "X-Piezas-Token": token ?? "" },
      ...(cuerpo === undefined ? {} : { body: cuerpo }),
      ...(signal ? { signal } : {}),
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ErrorApi("sin_servidor");
  }
  if (respuesta.ok) return respuesta;
  const datos = (await respuesta.json().catch(() => null)) as { codigo?: CodigoError } | null;
  throw new ErrorApi(datos?.codigo ?? "no_se_pudo_generar");
}

const lista = (respuesta: Response, cabecera: string) =>
  (respuesta.headers.get(cabecera) ?? "").split(",").filter(Boolean);

export const leerMarca = async () =>
  (await pedir("GET", "/api/marca")).json() as Promise<{ marca: Marca | null; hayLogo: boolean }>;
export const guardarMarca = (marca: Marca) => pedir("PUT", "/api/marca", JSON.stringify(marca));
export const leerLogo = async () => (await pedir("GET", "/api/logo")).blob();
export const guardarLogo = (archivo: File) => pedir("PUT", "/api/logo", archivo);
export const borrarLogo = () => pedir("DELETE", "/api/logo");
export const subirFoto = async (archivo: File) =>
  (await pedir("PUT", "/api/foto", archivo)).json() as Promise<{ id: string; w: number; h: number }>;
export const borrarFoto = () => pedir("DELETE", "/api/foto");

export async function generarPieza(pedido: PedidoPieza, formato: FormatoId, signal: AbortSignal) {
  const r = await pedir("POST", "/api/pieza", JSON.stringify({ ...pedido, formato }), signal);
  return { imagen: await r.blob(), avisos: lista(r, "X-Piezas-Avisos") };
}

export async function generarZip(pedido: PedidoPieza, formatos: FormatoId[]) {
  const r = await pedir("POST", "/api/zip", JSON.stringify({ ...pedido, formatos }));
  return { zip: await r.blob(), fallidos: lista(r, "X-Piezas-Fallidos") };
}
