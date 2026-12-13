import { useEffect, useMemo, useRef, useState } from "react";
import { esquemaMarca, type Contenido, type Marca } from "../motor/esquemas.ts";
import type { PedidoPieza } from "../servidor/contrato.ts";
import { guardarMarca, hayToken, leerMarca } from "./api.ts";
import { mensajeDeError } from "./errores.ts";
import { PanelMarca } from "./PanelMarca.tsx";
import { campos, PanelMensaje, type Foto } from "./PanelMensaje.tsx";
import { en, es, type Idioma } from "./textos.ts";
import { VistaPrevia } from "./VistaPrevia.tsx";

const MARCA_EJEMPLO: Marca = {
  nombre: "Café Nube",
  web: "cafenube.example",
  tipografia: "moderna",
  colores: { fondo: "#FFF8EF", texto: "#2B1A12", acento: "#B5401F", sobreAcento: "#FFFFFF" },
};
const CONTENIDO_EJEMPLO: Record<Idioma, Contenido> = {
  es: { titulo: "Café fresco para tu equipo, cada semana", bajada: "Elige el grano, nosotros lo llevamos recién tostado.", cta: "Pide una muestra" },
  en: { titulo: "Fresh coffee for your team, every week", bajada: "Pick the beans, we deliver them freshly roasted.", cta: "Get a sample" },
};

const idiomaInicial = (): Idioma => {
  const guardado = localStorage.getItem("piezas-idioma");
  if (guardado === "es" || guardado === "en") return guardado;
  return navigator.language.toLowerCase().startsWith("es") ? "es" : "en";
};

export function App() {
  const [idioma, setIdioma] = useState<Idioma>(idiomaInicial);
  const t = idioma === "es" ? es : en;
  const [marca, setMarca] = useState<Marca | null>(null);
  const [logo, setLogo] = useState({ hay: false, version: 0 });
  const [estadoMarca, setEstadoMarca] = useState<"" | "guardado" | { error: unknown }>("");
  const [plantilla, setPlantilla] = useState<PedidoPieza["plantilla"]>("anuncio");
  const [contenido, setContenido] = useState<Contenido>(() => CONTENIDO_EJEMPLO[idiomaInicial()]);
  const [foto, setFoto] = useState<Foto | null>(null);
  const [encuadre, setEncuadre] = useState<{ x: number; y: number } | null>(null);
  const [errorInicial, setErrorInicial] = useState<unknown>(null);
  const editada = useRef(false);

  useEffect(() => {
    document.documentElement.lang = idioma;
    localStorage.setItem("piezas-idioma", idioma);
  }, [idioma]);

  useEffect(() => {
    if (!hayToken) return;
    leerMarca().then(
      (r) => {
        setMarca(r.marca ?? MARCA_EJEMPLO);
        setLogo({ hay: r.hayLogo, version: 0 });
      },
      setErrorInicial,
    );
  }, []);

  // Solo se guarda lo que la persona cambió, y cuando deja de escribir.
  useEffect(() => {
    if (!marca || !editada.current || !esquemaMarca.safeParse(marca).success) return;
    const espera = setTimeout(() => {
      guardarMarca(marca).then(() => setEstadoMarca("guardado"), (error: unknown) => setEstadoMarca({ error }));
    }, 500);
    return () => clearTimeout(espera);
  }, [marca]);

  const pedido = useMemo<PedidoPieza | null>(() => {
    if (!marca || !esquemaMarca.safeParse(marca).success || !contenido.titulo.trim()) return null;
    const usados = Object.fromEntries(campos[plantilla].map((c) => [c, contenido[c]]).filter(([, v]) => v));
    const usaFoto = foto && plantilla !== "anuncio";
    return {
      plantilla,
      marca,
      contenido: { titulo: contenido.titulo, ...usados },
      ...(usaFoto ? { fotoId: foto.id } : {}),
      ...(usaFoto && encuadre ? { encuadre } : {}),
    };
  }, [marca, plantilla, contenido, foto, encuadre]);

  if (!hayToken || errorInicial) {
    return <main className="solo"><h1>Piezas</h1><p role="alert">{hayToken ? mensajeDeError(errorInicial, t) : t.sinToken}</p></main>;
  }
  if (!marca) return <main className="solo"><p>{t.cargando}</p></main>;

  return (
    <>
      <header>
        <img src="/icono.svg" alt="" width="36" height="36" />
        <div>
          <h1>Piezas</h1>
          <p>{t.lema}</p>
        </div>
        <div className="idiomas" role="group" aria-label={t.idioma}>
          {(["es", "en"] as const).map((i) => (
            <button key={i} type="button" lang={i} aria-pressed={idioma === i} onClick={() => setIdioma(i)}>
              {i === "es" ? "Español" : "English"}
            </button>
          ))}
        </div>
      </header>
      <main className="trabajo">
        <div className="paneles">
          <PanelMensaje
            t={t} plantilla={plantilla} setPlantilla={setPlantilla} contenido={contenido} setContenido={setContenido}
            foto={foto} setFoto={setFoto} encuadre={encuadre} setEncuadre={setEncuadre}
          />
          <PanelMarca
            t={t} marca={marca} logo={logo} setLogo={setLogo}
            estado={estadoMarca === "guardado" ? t.guardado : estadoMarca ? mensajeDeError(estadoMarca.error, t) : ""}
            fallo={typeof estadoMarca === "object"}
            cambiar={(nueva) => {
              editada.current = true;
              setEstadoMarca("");
              setMarca(nueva);
            }}
          />
        </div>
        <VistaPrevia t={t} pedido={pedido} logoVersion={logo.version} faltaNombre={!marca.nombre.trim()} />
      </main>
      <footer>
        <p>{t.privacidad}</p>
        <a href="https://rewi.ai" target="_blank" rel="noreferrer">by rewi.ai</a>
      </footer>
    </>
  );
}
