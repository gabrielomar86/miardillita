# Registro de visitas

Cada vez que alguien abre la página se guarda una fila con la IP, la hora,
la ruta, el navegador y de dónde vino. La página no muestra nada: los datos
se miran desde el panel de Supabase.

## Por qué hace falta una función en el servidor

El navegador no puede saber su propia IP pública; no existe una API para eso.
La IP solo la ve quien recibe la petición, así que la lee la Edge Function de
la cabecera `x-forwarded-for`.

De paso resuelve la seguridad: la función inserta con la llave de servicio,
que nunca sale del servidor, así que la tabla queda cerrada con RLS y la llave
anon que está a la vista en el repo público no sirve para leer ni escribir.

## Ya está instalado

Esto quedó desplegado el 19 de octubre de 2026 con la CLI. Los comandos de
abajo sirven para volver a aplicarlo si algo se rompe o si cambias el código.

### La tabla

```bash
supabase db query --linked --project-ref qxdcprntxaohkwmfhfpo -f supabase/sql/visitas.sql
```

El script se puede correr las veces que haga falta: crea la tabla si no
existe, agrega las columnas que falten y rehace las vistas.

### La función

```bash
supabase functions deploy visita --project-ref qxdcprntxaohkwmfhfpo --no-verify-jwt
```

> **El `--no-verify-jwt` no es opcional.** La página llama a la función sin
> credenciales, a propósito, para no tener que poner ninguna llave en el HTML.
> Si se despliega sin esa bandera, todas las visitas se rechazan con 401.

No hace falta configurar variables: `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`
las inyecta Supabase sola.

### Probar

```bash
curl -X POST https://qxdcprntxaohkwmfhfpo.supabase.co/functions/v1/visita \
  -H 'Origin: https://miardillita.org' \
  -H 'Content-Type: text/plain' \
  -d '{"ruta":"/prueba"}'
```

Responde `{"ok":true,"total":N}`.

## El panel: /dashboard

`https://miardillita.org/dashboard/` muestra una tabla con cada IP y cuántas
veces entró. Pide una clave, porque la página es pública.

La clave vive como secreto de la función, nunca en el repo. Para cambiarla:

```bash
supabase secrets set CLAVE_PANEL='la-nueva' --project-ref qxdcprntxaohkwmfhfpo
```

El cambio aplica enseguida, sin volver a desplegar nada.

La función `resumen` es la que atiende esa página. Devuelve solo el resumen
agregado —IP y conteo—, nunca las filas sueltas, así que ni con la clave se
expone el detalle de cada visita. Además solo acepta llamadas desde
`miardillita.org` y desde `localhost:8765`.

Para volver a desplegarla:

```bash
supabase functions deploy resumen --project-ref qxdcprntxaohkwmfhfpo --no-verify-jwt
```

## Cómo mirar los datos

Panel → **Table Editor** → tabla `visitas`, o bien SQL Editor:

```sql
select * from visitas_total;              -- cuántas van en total
select * from visitas_por_dia;            -- por día, hora de Ecuador
select * from visitas_por_ip;             -- quién viene y cuándo
select * from visitas order by creada_en desc limit 50;   -- las últimas
```

## Qué se guarda

| columna | de dónde sale |
|---|---|
| `ip` | cabecera `cf-connecting-ip`, la ve solo el servidor |
| `pais`, `region`, `ciudad` | se consultan a `ipwho.is` con la IP |
| `ruta` | la página que abrió (`/`, `/chat/`…) |
| `referido` | de dónde llegó, si lo dice el navegador |
| `agente` | navegador y sistema |
| `idioma`, `pantalla` | del navegador |
| `sesion` | marca por pestaña, para separar visitas nuevas de recargas |
| `creada_en` | la hora, en UTC; las vistas la pasan a hora de Ecuador |

## Detalles que conviene tener presentes

- **Se registra cada carga**, incluidas las recargas y las tuyas mientras
  pruebas. La columna `sesion` sirve para distinguirlas.
- **La IP es un dato personal.** Quien entre por el link queda registrado.
- **La función tiene que estar abierta**, porque cualquiera que abra la página
  debe poder registrar su visita sin credenciales. Lo que impide que alguien
  infle el contador es el límite de 10 registros por minuto y por IP
  (`LIMITE_POR_MINUTO` en la función); pasado eso responde 429 sin guardar.
- **El filtro de `Origin` no es seguridad.** Esa cabecera la pone el navegador
  y cualquiera con una terminal la falsifica. Solo evita que otra página web
  llame desde el navegador de un visitante, y se quita de encima a los bots
  perezosos. Lo que de verdad protege es el límite por IP, y en el caso del
  panel, la clave.
- **El plan gratis pausa el proyecto tras una semana sin actividad.** Si eso
  ocurre, deja de registrar hasta que lo despiertes desde el panel. Las visitas
  perdidas no se recuperan.
- **Los bloqueadores de rastreo pueden frenar el aviso.** La página sigue
  funcionando igual; simplemente esa visita no queda.
- **La ubicación es un lujo, no el dato principal.** Supabase no manda ninguna
  cabecera de país, así que se consulta a `ipwho.is`, un servicio gratuito y
  sin llave. Si no responde en 1,5 segundos, la visita se guarda igual pero sin
  ubicación. Y como sale de la IP, apunta al proveedor de internet: puede
  equivocarse de ciudad, y con datos móviles o VPN se equivoca bastante.
