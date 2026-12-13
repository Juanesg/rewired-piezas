import { useEffect, useRef, useState } from "react";
import { formatoIds, formatos, type Formato, type FormatoId } from "../motor/formatos.ts";
import type { PedidoPieza } from "../servidor/contrato.ts";
import { generarPieza, generarZip } from "./api.ts";
import { mensajeDeError } from "./errores.ts";
import type { Textos } from "./textos.ts";

const usos: Record<string, keyof Textos> = {
  feed: "uso_feed", "feed 4:5": "uso_feed45", story: "uso_story", reel: "uso_reel", enlace: "uso_enlace",
  post: "uso_post", miniatura: "uso_miniatura", estado: "uso_estado", lámina: "uso_lamina",
};
const avisosConocidos: Record<string, keyof Textos> = {
  texto_no_cabe: "aviso_texto_no_cabe", contraste_bajo: "aviso_contraste_bajo", foto_pequena: "aviso_foto_pequena",
};
const titulo = (id: FormatoId, t: Textos) => {
  const formato: Formato = formatos[id];
  const uso = usos[formato.uso];
  return `${id === "presentacion" ? t.presentacion : formato.red} · ${uso ? t[uso] : formato.uso}`;
};

type PropsPieza = {
  t: Textos;
  id: FormatoId;
  pedido: PedidoPieza;
  logoVersion: number;
  elegida: boolean;
  elegir: (elegida: boolean) => void;
  ampliar: (url: string) => void;
};

function Pieza({ t, id, pedido, logoVersion, elegida, elegir, ampliar }: PropsPieza) {
  const [resultado, setResultado] = useState<{ url: string; avisos: string[] } | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [intento, setIntento] = useState(0);
  const formato: Formato = formatos[id];

  useEffect(() => {
    const control = new AbortController();
    setCargando(true);
    const espera = setTimeout(() => {
      generarPieza(pedido, id, control.signal).then(
        ({ imagen, avisos }) => {
          if (control.signal.aborted) return;
          setResultado({ url: URL.createObjectURL(imagen), avisos });
          setError(null);
          setCargando(false);
        },
        (e: unknown) => {
          if (control.signal.aborted) return;
          setResultado(null);
          setError(e);
          setCargando(false);
        },
      );
    }, 400);
    return () => {
      clearTimeout(espera);
      control.abort();
    };
  }, [pedido, id, logoVersion, intento]);
  useEffect(() => () => { if (resultado) URL.revokeObjectURL(resultado.url); }, [resultado]);

  const nombre = titulo(id, t);
  return (
    <li className={elegida ? "pieza" : "pieza apagada"} aria-busy={cargando} data-formato={id}>
      <div className="lienzo">
        {resultado && (
          <button type="button" onClick={() => ampliar(resultado.url)} aria-label={`${t.ampliar}: ${nombre}`}>
            <img src={resultado.url} alt={nombre} width={formato.w} height={formato.h} />
          </button>
        )}
        {cargando && <span className="cargando">{t.generando}</span>}
        {!cargando && error !== null && (
          <div className="fallo">
            <p className="error" role="alert">{mensajeDeError(error, t)}</p>
            <button type="button" className="boton" onClick={() => setIntento(intento + 1)}>{t.reintentar}</button>
          </div>
        )}
      </div>
      <label>
        <input type="checkbox" checked={elegida} onChange={(e) => elegir(e.target.checked)} aria-label={`${t.incluir}: ${nombre}`} />
        <span>{nombre}<small>{formato.w} × {formato.h}</small></span>
      </label>
      {!cargando && resultado?.avisos.map((aviso) => {
        const clave = avisosConocidos[aviso];
        return clave ? <p className="aviso" key={aviso}>{t[clave]}</p> : null;
      })}
    </li>
  );
}

type Props = { t: Textos; pedido: PedidoPieza | null; logoVersion: number; faltaNombre: boolean };

export function VistaPrevia({ t, pedido, logoVersion, faltaNombre }: Props) {
  const [elegidas, setElegidas] = useState<ReadonlySet<FormatoId>>(new Set(formatoIds));
  const [descargando, setDescargando] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [fallidos, setFallidos] = useState<string[]>([]);
  const [grande, setGrande] = useState("");
  const dialogo = useRef<HTMLDialogElement>(null);

  const descargar = async () => {
    if (!pedido) return;
    setError(null);
    setFallidos([]);
    setDescargando(true);
    try {
      const r = await generarZip(pedido, formatoIds.filter((id) => elegidas.has(id)));
      const url = URL.createObjectURL(r.zip);
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = `piezas-${pedido.plantilla}.zip`;
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setFallidos(r.fallidos);
    } catch (e) {
      setError(e);
    } finally {
      setDescargando(false);
    }
  };

  return (
    <section className="vista" aria-labelledby="t-piezas">
      <div className="barra">
        <div>
          <h2 id="t-piezas">{t.piezas}</h2>
          <p className="ayuda">{t.piezasAyuda}</p>
        </div>
        <button type="button" className="principal" disabled={!pedido || descargando || elegidas.size === 0} onClick={() => void descargar()}>
          {descargando ? t.descargando : `${t.descargar} (${elegidas.size})`}
        </button>
      </div>
      {error !== null && <p className="error" role="alert">{mensajeDeError(error, t)}</p>}
      {fallidos.length > 0 && <p className="aviso" role="alert">{t.fallidos} {fallidos.map((id) => titulo(id as FormatoId, t)).join(", ")}</p>}
      {!pedido && <p className="vacio">{faltaNombre ? t.nombreVacio : t.tituloVacio}</p>}
      {pedido && (
        <ul className="piezas">
          {formatoIds.map((id) => (
            <Pieza
              key={id} t={t} id={id} pedido={pedido} logoVersion={logoVersion} elegida={elegidas.has(id)}
              elegir={(si) => {
                const nuevas = new Set(elegidas);
                if (si) nuevas.add(id);
                else nuevas.delete(id);
                setElegidas(nuevas);
              }}
              ampliar={(url) => {
                setGrande(url);
                dialogo.current?.showModal();
              }}
            />
          ))}
        </ul>
      )}
      <dialog ref={dialogo} aria-label={t.ampliar} onClose={() => setGrande("")}>
        <button type="button" className="boton" onClick={() => dialogo.current?.close()}>{t.cerrar}</button>
        {grande && <img src={grande} alt="" />}
      </dialog>
    </section>
  );
}
