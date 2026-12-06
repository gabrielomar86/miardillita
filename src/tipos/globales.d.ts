/* Tipos globales compartidos por los scripts del navegador.
   Son scripts .d.ts sin import ni export: lo que se declara aquí
   queda visible en todos los archivos, igual que los globals reales. */

/* Las escenas que dibuja art.ts (scenes.<nombre>) */
type NombreEscena =
  | 'desconocidos'
  | 'chispa'
  | 'termales'
  | 'carretera'
  | 'cartas'
  | 'zoo'
  | 'quito'
  | 'tormenta'
  | 'volver'
  | 'ardillita'
  | 'calendario'
  | 'pastel'
  | 'hero'
  | 'candado'
  | 'sorpresa';

/* Opciones que acepta squirrel(o), he(o) y she(o) */
interface OpcionesArdilla {
  x?: number;
  y?: number;
  s?: number;
  flip?: boolean;
  outfit?: 'tee' | 'dress' | 'towel' | 'none';
  eyes?: 'open' | 'happy' | 'closed' | 'sad' | 'wink';
  arms?: 'down' | 'up' | 'hug' | 'side' | 'point';
  flower?: boolean;
  bow?: boolean;
  pelo?: 'none' | 'mono';
  extra?: string;
  tail?: boolean;
  fur?: string;
  furD?: string;
  furL?: string;
  belly?: string;
  tears?: boolean;
}

/* Un capítulo de CAPITULOS (datos.ts) */
interface Capitulo {
  escena: NombreEscena;
  titulo: string;
  texto: string;
  oscuro?: boolean;
}

/* La configuración de datos.ts (CONFIG) */
interface Configuracion {
  /* Cómo la llamas */
  nombre: string;
  /* Fecha y hora en que se abre la página (ISO, sin zona) */
  apertura: string;
  /* El día que se ven (ISO, sin zona) */
  reencuentro: string;
  /* Desde cuándo están juntos (AAAA-MM-DD) */
  aniversario: string;
  /* Opcional: AAAA-MM-DD para mostrar la edad; vacío si no se usa */
  nacimiento: string;
  /* El número que forman los pétalos al abrirse la página */
  edad: number;
  /* Foto de la pantalla del contador */
  fotoCandado: string;
  /* Prueba: segundos para que el candado se abra; 0 usa la fecha real */
  demoSegundos: number;
  /* Rutas de las fotos: la primera sale grande, el resto va a la galería */
  fotos: string[];
}

/* Lo que los scripts de CDN cuelgan en window */
interface Window {
  jspdf?: JsPdfUmd;
  supabase?: SupabaseUmd;
  webkitAudioContext?: typeof AudioContext;
}
