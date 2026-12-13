import { useEffect, useState, type MouseEvent } from "react";
import type { Contenido } from "../motor/esquemas.ts";
import type { PedidoPieza } from "../servidor/contrato.ts";
import { borrarFoto, subirFoto } from "./api.ts";
import { mensajeDeError } from "./errores.ts";
import type { Textos } from "./textos.ts";

type PlantillaId = PedidoPieza["plantilla"];
type Campo = keyof Contenido;
export type Foto = { id: string; url: string };
type Punto = { x: number; y: number };

export const campos: Record<PlantillaId, Campo[]> = {
  anuncio: ["antetitulo", "titulo", "bajada", "cta", "legal"],
  producto: ["antetitulo", "titulo", "bajada", "precio", "precioAntes", "cta", "legal"],
  evento: ["antetitulo", "titulo", "fecha", "lugar", "bajada", "cta", "legal"],
};
const maximos: Record<Campo, number> = {
  antetitulo: 40, titulo: 200, bajada: 400, cta: 40, precio: 30, precioAntes: 30, fecha: 60, lugar: 80, legal: 400,
};
const largos = new Set<Campo>(["titulo", "bajada", "legal"]);

type Props = {
  t: Textos;
  plantilla: PlantillaId;
  setPlantilla: (plantilla: PlantillaId) => void;
  contenido: Contenido;
  setContenido: (contenido: Contenido) => void;
  foto: Foto | null;
  setFoto: (foto: Foto | null) => void;
  encuadre: Punto | null;
  setEncuadre: (encuadre: Punto | null) => void;
};

export function PanelMensaje({ t, plantilla, setPlantilla, contenido, setContenido, foto, setFoto, encuadre, setEncuadre }: Props) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => () => { if (foto) URL.revokeObjectURL(foto.url); }, [foto]);

  const elegirFoto = async (archivo?: File) => {
    if (!archivo || subiendo) return;
    setError(null);
    setSubiendo(true);
    try {
      const { id } = await subirFoto(archivo);
      setEncuadre(null);
      setFoto({ id, url: URL.createObjectURL(archivo) });
    } catch (e) {
      setError(e);
    } finally {
      setSubiendo(false);
    }
  };
  const marcar = (e: MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const fraccion = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 100) / 100;
    setEncuadre({ x: fraccion((e.clientX - r.left) / r.width), y: fraccion((e.clientY - r.top) / r.height) });
  };
  const punto = encuadre ?? { x: 0.5, y: 0.5 };

  return (
    <section aria-labelledby="t-mensaje">
      <h2 id="t-mensaje">{t.mensaje}</h2>
      <fieldset>
        <legend>{t.plantilla}</legend>
        <div className="opciones">
          {(["anuncio", "producto", "evento"] as const).map((id) => (
            <label key={id}>
              <input type="radio" name="plantilla" checked={plantilla === id} onChange={() => setPlantilla(id)} />
              <span>{t[id]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {campos[plantilla].map((campo) => {
        const valor = contenido[campo] ?? "";
        const cambiar = (nuevo: string) => setContenido({ ...contenido, [campo]: nuevo });
        return (
          <label className="campo" key={campo}>
            <span className="fila-entre">
              {t[campo]}
              {(campo === "titulo" || campo === "bajada") && <small aria-hidden="true">{valor.length}/{maximos[campo]}</small>}
            </span>
            {largos.has(campo)
              ? <textarea rows={2} value={valor} maxLength={maximos[campo]} onChange={(e) => cambiar(e.target.value)} />
              : <input value={valor} maxLength={maximos[campo]} onChange={(e) => cambiar(e.target.value)} />}
          </label>
        );
      })}

      {plantilla !== "anuncio" && (
        <div
          className="campo foto"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void elegirFoto(e.dataTransfer.files[0]);
          }}
        >
          <span>{t.foto}</span>
          {foto && (
            <>
              <p className="ayuda">{t.encuadreAyuda}</p>
              <div className="encuadre" onClick={marcar} data-testid="encuadre">
                <img src={foto.url} alt={t.foto} />
                {encuadre && (
                  <svg aria-hidden="true">
                    <circle cx={`${encuadre.x * 100}%`} cy={`${encuadre.y * 100}%`} r="14" />
                  </svg>
                )}
              </div>
              {(["x", "y"] as const).map((eje) => (
                <label className="deslizante" key={eje}>
                  {eje === "x" ? t.horizontal : t.vertical}
                  <input
                    type="range" min="0" max="100" value={Math.round(punto[eje] * 100)}
                    onChange={(e) => setEncuadre({ ...punto, [eje]: Number(e.target.value) / 100 })}
                  />
                </label>
              ))}
              {encuadre && <button type="button" className="texto" onClick={() => setEncuadre(null)}>{t.automatico}</button>}
            </>
          )}
          <div className="fila">
            <label className="boton" aria-disabled={subiendo}>
              {subiendo ? t.cargando : foto ? t.cambiarFoto : t.subirFoto}
              <input
                type="file" className="oculto" accept="image/png,image/jpeg,image/webp" disabled={subiendo}
                onChange={(e) => {
                  const archivo = e.target.files?.[0];
                  e.target.value = "";
                  void elegirFoto(archivo);
                }}
              />
            </label>
            {foto && (
              <button
                type="button" className="texto"
                onClick={() => {
                  setFoto(null);
                  setEncuadre(null);
                  borrarFoto().catch(setError);
                }}
              >
                {t.quitarFoto}
              </button>
            )}
          </div>
          {!foto && <p className="ayuda">{t.fotoAyuda}</p>}
          {error !== null && <p className="error" role="alert">{mensajeDeError(error, t)}</p>}
        </div>
      )}
    </section>
  );
}
