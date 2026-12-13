export const CONTRASTE_MINIMO = 4.5;

function luminancia(hex: string): number {
  const canal = (inicio: number) => {
    const v = parseInt(hex.slice(inicio, inicio + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

// Fórmula de contraste de WCAG 2: de 1 (iguales) a 21 (negro sobre blanco).
export function contraste(a: string, b: string): number {
  const la = luminancia(a);
  const lb = luminancia(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}
