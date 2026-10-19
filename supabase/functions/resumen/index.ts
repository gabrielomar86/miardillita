/* ===========================================================
   Edge Function: resumen

   Devuelve cuántas veces entró cada IP. Es lo que alimenta la
   página /dashboard.

   La página es pública, así que el acceso lo guarda una clave que
   vive como secreto de la función (CLAVE_PANEL) y nunca está en
   el repo. Sin la clave, esto no devuelve nada.

   Importante: la función devuelve el resumen ya agregado, nunca
   las filas sueltas. Así ni siquiera con la clave se expone el
   detalle de cada visita.
   =========================================================== */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const ORIGENES = [
  'https://miardillita.org',
  'https://www.miardillita.org',
  'http://localhost:8765',
  'http://127.0.0.1:8765',
];

const cors = (origen: string | null) => ({
  'Access-Control-Allow-Origin': origen && ORIGENES.includes(origen) ? origen : ORIGENES[0],
  'Access-Control-Allow-Headers': 'content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Vary': 'Origin',
});

const json = (datos: unknown, estado: number, cabeceras: Record<string, string>) =>
  new Response(JSON.stringify(datos), {
    status: estado,
    headers: { ...cabeceras, 'Content-Type': 'application/json' },
  });

/* Comparar los resúmenes y no los textos: así el tiempo que tarda
   no delata cuántas letras acertó quien esté probando claves. */
async function igual(a: string, b: string): Promise<boolean> {
  const digerir = async (t: string) => {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return new Uint8Array(d);
  };
  const [x, y] = await Promise.all([digerir(a), digerir(b)]);
  let dif = 0;
  for (let i = 0; i < x.length; i++) dif |= x[i] ^ y[i];
  return dif === 0;
}

Deno.serve(async (req: Request) => {
  const origen = req.headers.get('origin');
  const cabeceras = cors(origen);

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cabeceras });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405, cabeceras);
  /* Sin Origin tampoco se pasa: un navegador siempre lo manda en
     una petición entre dominios como esta. Aun así, lo que de
     verdad cierra esta función es la clave: la cabecera Origin se
     puede falsificar desde una terminal. */
  if (!origen || !ORIGENES.includes(origen)) {
    return json({ error: 'Origen no permitido' }, 403, cabeceras);
  }

  const esperada = Deno.env.get('CLAVE_PANEL');
  if (!esperada) {
    console.error('falta el secreto CLAVE_PANEL');
    return json({ error: 'El panel no está configurado.' }, 500, cabeceras);
  }

  let cuerpo: Record<string, unknown> = {};
  try { cuerpo = JSON.parse(await req.text() || '{}'); } catch (_) { /* da igual */ }

  const clave = typeof cuerpo.clave === 'string' ? cuerpo.clave : '';
  if (!clave || !(await igual(clave, esperada))) {
    /* Un respiro antes de contestar, para que probar claves a lo
       bruto sea lento. */
    await new Promise((r) => setTimeout(r, 700));
    return json({ error: 'Clave incorrecta.' }, 401, cabeceras);
  }

  const sb = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );

  const { data, error } = await sb
    .from('visitas_por_ip')
    .select('ip, visitas')
    .order('visitas', { ascending: false })
    .limit(200);

  if (error) {
    console.error('no se pudo leer el resumen:', error.message);
    return json({ error: 'No se pudo leer el resumen.' }, 500, cabeceras);
  }

  const filas = (data ?? []).map((f) => ({ ip: f.ip, visitas: f.visitas }));
  const total = filas.reduce((s, f) => s + Number(f.visitas || 0), 0);

  return json({ ok: true, total, personas: filas.length, filas }, 200, cabeceras);
});
