/* ===========================================================
   visitas.js — avisa al servidor que alguien abrió la página.

   No dibuja nada ni cambia nada de lo que se ve: solo manda el
   aviso y se calla. Si falla (sin internet, proyecto pausado,
   bloqueador), la página sigue funcionando igual que siempre.

   La IP no se manda desde aquí, porque el navegador no puede
   saberla: la lee la Edge Function de la cabecera de la petición.
   =========================================================== */
(function () {
    'use strict';
    const FUNCION = 'https://qxdcprntxaohkwmfhfpo.supabase.co/functions/v1/visita';
    /* Una marca por pestaña, para distinguir una visita nueva de
       una recarga. Se pierde al cerrar la pestaña, a propósito. */
    function sesion() {
        try {
            let s = sessionStorage.getItem('visita-sesion');
            if (!s) {
                s = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
                sessionStorage.setItem('visita-sesion', s);
            }
            return s;
        }
        catch (e) {
            return null;
        }
    }
    const datos = {
        ruta: location.pathname + location.search,
        referido: document.referrer || null,
        idioma: navigator.language || null,
        pantalla: (screen.width || 0) + 'x' + (screen.height || 0),
        sesion: sesion(),
    };
    /* Texto plano a propósito: así el navegador manda la petición
       directa, sin la consulta previa de CORS. */
    try {
        fetch(FUNCION, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify(datos),
            keepalive: true,
            mode: 'cors',
            credentials: 'omit',
        }).catch(function () { });
    }
    catch (e) { /* en silencio */ }
})();
