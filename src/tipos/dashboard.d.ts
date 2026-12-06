/* Tipos del panel (dashboard.ts): respuesta de la Edge Function resumen. */

/* Respuesta correcta (200) de la función: siempre trae el resumen ya agregado */
interface Resumen {
  ok: true;
  total: number;
  personas: number;
  filas: { ip: string | null; visitas: number | string }[];
}

/* Respuesta de error (401, 403, 405, 500): dashboard.ts la convierte en excepción */
interface ErrorResumen {
  error: string;
}
