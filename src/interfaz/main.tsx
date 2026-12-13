import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";
import "@fontsource/space-grotesk/latin-700.css";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./estilos.css";

const raiz = document.getElementById("raiz");
if (raiz) createRoot(raiz).render(<App />);
