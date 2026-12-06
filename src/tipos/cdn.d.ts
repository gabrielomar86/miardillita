/* Declaraciones mínimas de las librerías que se cargan por CDN.
   Solo cubren lo que el código realmente usa; no se instalan los
   paquetes de jsPDF ni de supabase-js. */

/* ---------- jsPDF (UMD 2.5.1) ---------- */

interface OpcionesJsPdf {
  orientation?: 'portrait' | 'landscape';
  unit?: 'mm' | 'pt' | 'cm' | 'in' | 'px';
  format?: string;
}

interface OpcionesTextoJsPdf {
  align?: 'left' | 'center' | 'right' | 'justify';
}

interface JsPdfDoc {
  setFont(nombre: string, estilo?: string): JsPdfDoc;
  setFontSize(tam: number): JsPdfDoc;
  setTextColor(r: number, g: number, b: number): JsPdfDoc;
  setFillColor(r: number, g: number, b: number): JsPdfDoc;
  rect(x: number, y: number, ancho: number, alto: number, estilo?: string): JsPdfDoc;
  text(texto: string | string[], x: number, y: number, opciones?: OpcionesTextoJsPdf): JsPdfDoc;
  addImage(
    imagen: string,
    formato: string,
    x: number,
    y: number,
    ancho: number,
    alto: number,
  ): JsPdfDoc;
  addPage(): JsPdfDoc;
  splitTextToSize(texto: string, anchoMax: number): string[];
  save(nombreArchivo: string): JsPdfDoc;
}

interface JsPdfUmd {
  jsPDF: new (opciones?: OpcionesJsPdf) => JsPdfDoc;
}

/* ---------- supabase-js (UMD, @2) ---------- */

type EstadoCanalSupabase = 'SUBSCRIBED' | 'TIMED_OUT' | 'CLOSED' | 'CHANNEL_ERROR';

interface OpcionesClienteSupabase {
  auth?: { persistSession?: boolean };
}

interface OpcionesCanalSupabase {
  config?: {
    broadcast?: { self?: boolean };
    presence?: { key?: string };
  };
}

interface CanalSupabase {
  on<T>(
    tipo: 'broadcast',
    filtro: { event: string },
    callback: (mensaje: { payload: T }) => void,
  ): CanalSupabase;
  on(tipo: 'presence', filtro: { event: 'sync' | 'join' | 'leave' }, callback: () => void): CanalSupabase;
  subscribe(callback?: (estado: EstadoCanalSupabase) => void): CanalSupabase;
  track(carga: object): Promise<unknown>;
  send(mensaje: { type: 'broadcast'; event: string; payload?: object }): Promise<unknown>;
  presenceState<T>(): Record<string, T[]>;
  unsubscribe(): Promise<unknown>;
}

interface ClienteSupabase {
  channel(nombre: string, opciones?: OpcionesCanalSupabase): CanalSupabase;
  removeAllChannels(): Promise<unknown>;
}

interface SupabaseUmd {
  createClient(url: string, llave: string, opciones?: OpcionesClienteSupabase): ClienteSupabase;
}
