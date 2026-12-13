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
