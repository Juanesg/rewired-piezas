import { useEffect, useState } from "react";
import { CONTRASTE_MINIMO, contraste } from "../motor/contraste.ts";
import type { Marca } from "../motor/esquemas.ts";
import { borrarLogo, guardarLogo, leerLogo } from "./api.ts";
import { mensajeDeError } from "./errores.ts";
import type { Textos } from "./textos.ts";

type Props = {
  t: Textos;
  marca: Marca;
  cambiar: (marca: Marca) => void;
  logo: { hay: boolean; version: number };
  setLogo: (logo: { hay: boolean; version: number }) => void;
  estado: string;
  fallo: boolean;
};

export function PanelMarca({ t, marca, cambiar, logo, setLogo, estado, fallo }: Props) {
  const [urlLogo, setUrlLogo] = useState("");
  const [error, setError] = useState<unknown>(null);
  const { colores } = marca;

  useEffect(() => {
    if (!logo.hay) return setUrlLogo("");
    let url = "";
    let vigente = true;
    leerLogo().then((blob) => {
      if (!vigente) return;
      url = URL.createObjectURL(blob);
      setUrlLogo(url);
    }, setError);
    return () => {
      vigente = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [logo]);

  const cambiarLogo = async (archivo?: File) => {
    setError(null);
    try {
      await (archivo ? guardarLogo(archivo) : borrarLogo());
      setLogo({ hay: archivo !== undefined, version: logo.version + 1 });
    } catch (e) {
      setError(e);
    }
  };

  return (
    <section aria-labelledby="t-marca">
      <div className="encabezado">
        <h2 id="t-marca">{t.marca}</h2>
        <span role="status" className={fallo ? "error" : "estado"}>{estado}</span>
      </div>
      <p className="ayuda">{t.marcaAyuda}</p>

      <label className="campo">
        {t.nombre}
        <input value={marca.nombre} maxLength={40} aria-invalid={!marca.nombre.trim()} onChange={(e) => cambiar({ ...marca, nombre: e.target.value })} />
      </label>
      {!marca.nombre.trim() && <p className="error">{t.nombreVacio}</p>}
      <label className="campo">
        {t.web}
        <input value={marca.web} maxLength={60} onChange={(e) => cambiar({ ...marca, web: e.target.value })} />
      </label>

      <div className="campo">
        <span>{t.logo}</span>
        {urlLogo && <img className="logo" src={urlLogo} alt={t.logo} />}
        <div className="fila">
          <label className="boton">
            {t.subirLogo}
            <input
              type="file" className="oculto" accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const archivo = e.target.files?.[0];
                e.target.value = "";
                if (archivo) void cambiarLogo(archivo);
              }}
            />
          </label>
          {logo.hay && <button type="button" className="texto" onClick={() => void cambiarLogo()}>{t.quitarLogo}</button>}
        </div>
        <p className="ayuda">{t.logoAyuda}</p>
        {error !== null && <p className="error" role="alert">{mensajeDeError(error, t)}</p>}
      </div>

      <fieldset>
        <legend>{t.tipografia}</legend>
        <div className="opciones">
          {(["moderna", "clasica", "amigable"] as const).map((tipografia) => (
            <label key={tipografia}>
              <input type="radio" name="tipografia" checked={marca.tipografia === tipografia} onChange={() => cambiar({ ...marca, tipografia })} />
              <span>{t[tipografia]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>{t.colores}</legend>
        <div className="colores">
          {(["fondo", "texto", "acento", "sobreAcento"] as const).map((clave) => (
            <label key={clave}>
              <input type="color" value={colores[clave]} onChange={(e) => cambiar({ ...marca, colores: { ...colores, [clave]: e.target.value } })} />
              {t[clave]}
            </label>
          ))}
        </div>
        {contraste(colores.texto, colores.fondo) < CONTRASTE_MINIMO && <p className="aviso">{t.contrasteTexto}</p>}
        {contraste(colores.sobreAcento, colores.acento) < CONTRASTE_MINIMO && <p className="aviso">{t.contrasteBoton}</p>}
      </fieldset>
    </section>
  );
}
