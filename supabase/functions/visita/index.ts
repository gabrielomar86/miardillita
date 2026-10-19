/* ===========================================================
   Edge Function: visita

   Registra una fila por cada carga de página. Es la única pieza
   que puede ver la IP de quien entra, porque el navegador no
   tiene forma de saber su propia IP pública.

   Inserta con la llave de servicio (SUPABASE_SERVICE_ROLE_KEY),
   que Supabase inyecta sola y nunca sale de aquí. Por eso la
   tabla puede quedar cerrada con RLS: ningún navegador escribe
   en ella directamente.
   =========================================================== */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

/* Cuántos registros se aceptan por minuto desde la misma IP.
   No cierra la función —tiene que estar abierta para que cualquiera
   pueda registrar su visita— pero impide inflar el contador. */
const LIMITE_POR_MINUTO = 10;

/* De dónde aceptamos llamadas. Ojo: la cabecera Origin la pone el
   navegador y cualquiera con una terminal la puede falsificar, así
   que esto no es una barrera de seguridad: solo evita que otra
   página web llame desde el navegador de un visitante, y se quita
   de encima a los bots perezosos. Lo que de verdad protege el
   contador es el límite por IP de arriba. */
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

/* cf-connecting-ip trae la IP limpia. x-forwarded-for queda de
   respaldo, pero ahí el primero es el cliente y lo que sigue son
   los saltos que fue agregando cada proxy. */
function ipDelCliente(req: Request): string | null {
  const directa = req.headers.get('cf-connecting-ip');
  if (directa) return directa.trim();

  const cadena = req.headers.get('x-forwarded-for');
  if (cadena) {
    const primera = cadena.split(',')[0].trim();
    if (primera) return primera;
  }
  return req.headers.get('x-real-ip');
}

/* Supabase no manda ninguna cabecera de país, así que la ubicación
   hay que preguntarla. Es un lujo, no el dato principal: si falla o
   se demora, la visita se guarda igual, sin ubicación. */
type Donde = { pais?: string | null; region?: string | null; ciudad?: string | null };

async function ubicacion(ip: string | null): Promise<Donde> {
  if (!ip || ip.startsWith('127.') || ip.startsWith('192.168.') || ip.startsWith('10.')) {
    return {};
  }
  try {
    const corte = AbortSignal.timeout(1500);
    const r = await fetch('https://ipwho.is/' + encodeURIComponent(ip), { signal: corte });
    if (!r.ok) return {};
    const d = await r.json();
    if (!d || d.success === false) return {};
    return {
      pais:    typeof d.country === 'string' ? d.country : null,
      region:  typeof d.region === 'string' ? d.region : null,
      ciudad:  typeof d.city === 'string' ? d.city : null,
    };
  } catch (_) {
    return {};
  }
}

const recortar = (v: unknown, max: number): string | null => {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t ? t.slice(0, max) : null;
};

Deno.serve(async (req: Request) => {
  const origen = req.headers.get('origin');
  const cabeceras = cors(origen);

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cabeceras });
  if (req.method !== 'POST') {
    return new Response('Método no permitido', { status: 405, headers: cabeceras });
  }
  /* Sin Origin tampoco se pasa: un navegador siempre lo manda en
     una petición entre dominios como esta. */
  if (!origen || !ORIGENES.includes(origen)) {
    return new Response('Origen no permitido', { status: 403, headers: cabeceras });
  }

  /* El cuerpo llega como texto plano a propósito: así el navegador
     no necesita hacer la petición previa de CORS. */
  let cuerpo: Record<string, unknown> = {};
  try { cuerpo = JSON.parse(await req.text() || '{}'); } catch (_) { /* da igual */ }

  const ip = ipDelCliente(req);

  const sb = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    { auth: { persistSession: false } },
  );

  /* Freno por IP. Va antes de buscar la ubicación, para no gastar
     la consulta externa en una visita que igual se va a descartar. */
  if (ip) {
    const desde = new Date(Date.now() - 60_000).toISOString();
    const { count: recientes } = await sb
      .from('visitas')
      .select('*', { count: 'exact', head: true })
      .eq('ip', ip)
      .gte('creada_en', desde);

    if ((recientes ?? 0) >= LIMITE_POR_MINUTO) {
      return new Response(JSON.stringify({ ok: false, motivo: 'demasiadas' }), {
        status: 429,
        headers: { ...cabeceras, 'Content-Type': 'application/json', 'Retry-After': '60' },
      });
    }
  }

  const donde = await ubicacion(ip);

  const fila = {
    ip,
    pais:     recortar(donde.pais, 80),
    region:   recortar(donde.region, 80),
    ciudad:   recortar(donde.ciudad, 80),
    ruta:     recortar(cuerpo.ruta, 300),
    referido: recortar(cuerpo.referido, 300),
    agente:   recortar(req.headers.get('user-agent'), 400),
    idioma:   recortar(cuerpo.idioma, 40),
    pantalla: recortar(cuerpo.pantalla, 24),
    sesion:   recortar(cuerpo.sesion, 64),
  };

  const { error } = await sb.from('visitas').insert(fila);
  if (error) {
    console.error('no se pudo registrar la visita:', error.message);
    return new Response(JSON.stringify({ ok: false }), {
      status: 500,
      headers: { ...cabeceras, 'Content-Type': 'application/json' },
    });
  }

  const { count } = await sb
    .from('visitas')
    .select('*', { count: 'exact', head: true });

  return new Response(JSON.stringify({ ok: true, total: count ?? null }), {
    headers: { ...cabeceras, 'Content-Type': 'application/json' },
  });
});
