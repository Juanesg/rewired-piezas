export type Formato = {
  red: string;
  uso: string;
  w: number;
  h: number;
  // Franjas que cada red tapa con sus botones, en píxeles.
  seguro: { arriba: number; abajo: number; lados: number };
};

export const formatos = {
  ig_feed_cuadrado: { red: "Instagram", uso: "feed", w: 1080, h: 1080, seguro: { arriba: 0, abajo: 0, lados: 60 } },
  ig_feed_vertical: { red: "Instagram", uso: "feed 4:5", w: 1080, h: 1350, seguro: { arriba: 0, abajo: 0, lados: 60 } },
  ig_story: { red: "Instagram", uso: "story", w: 1080, h: 1920, seguro: { arriba: 250, abajo: 320, lados: 60 } },
  ig_reel_cover: { red: "Instagram", uso: "reel", w: 1080, h: 1920, seguro: { arriba: 250, abajo: 420, lados: 80 } },
  li_feed: { red: "LinkedIn", uso: "feed", w: 1200, h: 1200, seguro: { arriba: 0, abajo: 0, lados: 60 } },
  li_horizontal: { red: "LinkedIn", uso: "enlace", w: 1200, h: 627, seguro: { arriba: 0, abajo: 0, lados: 60 } },
  x_post: { red: "X", uso: "post", w: 1600, h: 900, seguro: { arriba: 0, abajo: 0, lados: 70 } },
  yt_thumb: { red: "YouTube", uso: "miniatura", w: 1280, h: 720, seguro: { arriba: 0, abajo: 90, lados: 60 } },
  wa_estado: { red: "WhatsApp", uso: "estado", w: 1080, h: 1920, seguro: { arriba: 220, abajo: 260, lados: 60 } },
  presentacion: { red: "Presentación", uso: "lámina", w: 1920, h: 1080, seguro: { arriba: 0, abajo: 0, lados: 90 } },
} satisfies Record<string, Formato>;

export type FormatoId = keyof typeof formatos;
export const formatoIds = Object.keys(formatos) as FormatoId[];
