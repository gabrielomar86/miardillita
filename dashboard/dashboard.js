/* ===========================================================
   dashboard.js — pide la clave y pinta la tabla.

   La clave se queda solo en memoria: al recargar vuelve a
   pedirla. No se guarda en el navegador a propósito, porque
   esta página es pública y lo único que protege los datos es
   justamente esa clave.
   =========================================================== */
(function () {
    'use strict';
    const $ = (s) => document.querySelector(s);
    const FUNCION = 'https://qxdcprntxaohkwmfhfpo.supabase.co/functions/v1/resumen';
    let clave = null;
    async function consultar(c) {
        const r = await fetch(FUNCION, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify({ clave: c }),
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok)
            throw new Error(d.error || 'No se pudo consultar.');
        return d;
    }
    function pintar(d) {
        const cuerpo = $('#filas');
        cuerpo.innerHTML = '';
        (d.filas || []).forEach((f) => {
            const tr = document.createElement('tr');
            const ip = document.createElement('td');
            ip.className = 'ip';
            ip.textContent = f.ip || '—';
            const n = document.createElement('td');
            n.className = 'n';
            // Se asigna el valor tal cual, sin convertirlo, para conservar el comportamiento original.
            n.textContent = f.visitas;
            tr.appendChild(ip);
            tr.appendChild(n);
            cuerpo.appendChild(tr);
        });
        const hay = (d.filas || []).length > 0;
        $('#vacio').hidden = hay;
        $('#resumen').textContent = hay
            ? d.total + (d.total === 1 ? ' visita' : ' visitas') + ' · '
                + d.personas + (d.personas === 1 ? ' IP' : ' IPs')
            : '';
    }
    $('#forma-clave').addEventListener('submit', async (e) => {
        e.preventDefault();
        const c = $('#campo-clave').value;
        if (!c)
            return;
        $('#btn-ver').disabled = true;
        $('#btn-ver').textContent = 'Consultando…';
        $('#error').textContent = '';
        try {
            const d = await consultar(c);
            clave = c;
            $('#campo-clave').value = '';
            $('#puerta').hidden = true;
            $('#panel').hidden = false;
            pintar(d);
        }
        catch (err) {
            $('#error').textContent = err.message;
        }
        finally {
            $('#btn-ver').disabled = false;
            $('#btn-ver').textContent = 'Ver';
        }
    });
    $('#btn-recargar').addEventListener('click', async () => {
        if (!clave)
            return;
        const b = $('#btn-recargar');
        b.classList.add('girando');
        try {
            pintar(await consultar(clave));
        }
        catch (err) {
            $('#resumen').textContent = err.message;
        }
        finally {
            b.classList.remove('girando');
        }
    });
})();
