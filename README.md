# Football Performance — versión inicial

Plataforma web para futbolistas, entrenadores y clubes: biblioteca de ejercicios, planificación semanal,
registro de sesiones, objetivos, panel de rendimiento y panel de entrenador. HTML, CSS y JavaScript sin dependencias.

## Ejecutar en local

```bash
python3 -m http.server 8000
```

Abre http://localhost:8000.

## Publicación

Web pública: https://gabrielexposito45-hue.github.io/football-performance/ (GitHub Pages, rama `main`, carpeta raíz).
Cada cambio subido a `main` se publica solo en 1–2 minutos. Si se cambia de dirección o se añade un dominio propio,
actualiza la URL en `index.html` (canonical, og:url, og:image, JSON-LD), `robots.txt` y `sitemap.xml`.

## Estructura

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Página principal (secciones 1–10), iconos SVG, ilustración del hero y contenedor de la app |
| `css/styles.css` | Sistema visual y diseño responsive |
| `js/config.js` | Límites del plan gratuito/Premium, duración de la prueba, correo de contacto |
| `js/data.js` | Biblioteca de ejercicios (24) y categorías (6) |
| `js/store.js` | Capa de datos y autenticación (hoy: `localStorage`) |
| `js/demo.js` | Generador de **datos de demostración** |
| `js/stats.js` | Cálculos: carga sRPE, semanas, categorías, ratio agudo:crónico, objetivos |
| `js/charts.js` | Gráficos SVG propios |
| `js/views.js` | Vistas de la plataforma |
| `js/landing.js` | Vistas previas de la página principal, planes y formulario de contacto |
| `js/app.js` | Enrutador por hash y cabecera |

Rutas: `#acceso`, `#registro`, `#registro-entrenador`, `#panel`, `#plan`, `#biblioteca`, `#sesiones`,
`#objetivos`, `#equipo`, `#perfil`, `#suscripcion`, `#privacidad`, `#condiciones`. Cualquier otro hash es una
sección de la página principal.

## Qué está implementado y qué no

Implementado y funcional: registro e inicio de sesión (contraseña con PBKDF2), perfiles, panel con KPIs y gráficos,
biblioteca filtrable, constructor de sesiones, planificador semanal, registro de sesiones con RPE, objetivos con
historial, panel de entrenador (equipos, plantilla, sesiones, asistencia y valoración), límites del plan gratuito,
prueba Premium en modo demostración, exportar y eliminar datos, formulario de contacto, cuentas demo.

**Limitaciones de esta versión (importantes antes de lanzar):**
- Sin servidor: cuentas y datos viven solo en el navegador del usuario. No hay sincronización entre dispositivos
  ni recuperación de contraseña. La autenticación en cliente no es segura para producción.
- Sin pagos: Premium solo se activa como prueba local, sin cobro.
- El formulario de contacto guarda los mensajes en el navegador; no envía correos.
- Los jugadores del panel de entrenador son fichas, no cuentas vinculadas.
- Redes sociales y correo de contacto pendientes (`contactEmail` en `js/config.js`).
- Textos legales en borrador: deben revisarse por un asesor legal.
- Imágenes: ilustraciones SVG propias. Para fotografías reales, usa imágenes con licencia y sustituye el `<svg class="scene">` del hero.

## Siguiente paso recomendado

Sustituir `js/store.js` por un cliente de API (todas las vistas ya pasan por `FP.store`): backend con
autenticación real (p. ej. Supabase o Node + PostgreSQL), pasarela de pago (Stripe) para Premium y planes de club,
envío de correo para contacto y verificación, y cuentas de jugador vinculadas a equipos. Para SEO, al tener dominio:
`canonical`, `sitemap.xml` e imagen `og:image`.
