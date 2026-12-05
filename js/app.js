/* Enrutador por hash (#nombre), cabecera y arranque de la aplicación. */
window.FP = window.FP || {};
(() => {
  const u = FP.u, V = FP.views, store = FP.store;

  /* auth: requiere sesión · guest: solo sin sesión · shell: con menú lateral si hay sesión */
  const ROUTES = {
    acceso:                { guest: true, title: 'Iniciar sesión', render: r => V.login(r) },
    registro:              { guest: true, title: 'Crear cuenta', render: r => V.register(r) },
    'registro-entrenador': { guest: true, title: 'Crear cuenta de entrenador', render: r => V.register(r, 'entrenador') },
    panel:       { auth: true, shell: true, title: 'Mi panel', render: r => V.panel(r) },
    biblioteca:  { shell: true, title: 'Biblioteca de ejercicios', render: r => V.library(r) },
    plan:        { auth: true, shell: true, title: 'Planificación', render: r => V.planner(r) },
    sesiones:    { auth: true, shell: true, title: 'Sesiones realizadas', render: r => V.sessions(r) },
    objetivos:   { auth: true, shell: true, title: 'Objetivos', render: r => V.goals(r) },
    equipo:      { auth: true, shell: true, title: 'Mis equipos', render: r => V.team(r) },
    perfil:      { auth: true, shell: true, title: 'Mi perfil', render: r => V.profile(r) },
    suscripcion: { auth: true, shell: true, title: 'Planes', render: r => V.subscription(r) },
    privacidad:  { shell: true, title: 'Política de privacidad', render: r => V.legal(r, 'privacidad') },
    condiciones: { shell: true, title: 'Condiciones de uso', render: r => V.legal(r, 'condiciones') }
  };
  const SIDE = [['panel', 'i-chart', 'Panel'], ['plan', 'i-cal', 'Planificación'], ['biblioteca', 'i-list', 'Biblioteca'], ['sesiones', 'i-check', 'Sesiones'],
    ['objetivos', 'i-target', 'Objetivos'], ['equipo', 'i-users', 'Equipos'], ['perfil', 'i-user', 'Perfil'], ['suscripcion', 'i-star', 'Planes']];

  let pending = null;
  const baseTitle = 'Football Performance';

  const app = FP.app = {
    setPending: h => { pending = h; },
    takePending: () => { const p = pending; pending = null; return p; },
    demo(role) {
      store.loginDemo(role);
      u.toast('Has entrado en una cuenta de demostración con datos de ejemplo');
      location.hash = role === 'entrenador' ? 'equipo' : 'panel';
    },
    logout() { store.logout(); u.toast('Has cerrado sesión'); location.hash = 'inicio'; app.header(); },

    header() {
      const us = store.user(), box = u.$('#auth-box');
      box.innerHTML = us
        ? `<a class="btn primary sm" href="#panel">${u.icon('i-chart')} Mi panel</a><button class="btn ghost sm" id="b-out" type="button">Salir</button>`
        : `<a class="btn ghost sm" href="#acceso">Iniciar sesión</a><a class="btn primary sm" href="#registro">Registrarse</a>`;
      const out = u.$('#b-out'); if (out) out.onclick = app.logout;
    },

    render() {
      FP.charts.reset();
      const name = location.hash.slice(1) || 'inicio';
      const route = ROUTES[name];
      const us = store.user();
      const landing = u.$('#landing'), appEl = u.$('#app');
      u.$('#nav').classList.remove('open');
      u.$('#burger').setAttribute('aria-expanded', 'false');
      app.header();

      if (!route) {
        appEl.hidden = true; landing.hidden = false;
        document.title = baseTitle + ' | Entrenamiento y rendimiento en fútbol';
        if (!landing.dataset.ready) { FP.landing.init(); landing.dataset.ready = '1'; }
        u.$$('#nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + name));
        const target = document.getElementById(name);
        requestAnimationFrame(() => { if (target && name !== 'inicio') target.scrollIntoView(); else window.scrollTo(0, 0); });
        return;
      }
      if (route.auth && !us) { pending = name; location.hash = 'acceso'; return; }
      if (route.guest && us) { location.hash = 'panel'; return; }

      landing.hidden = true; appEl.hidden = false;
      document.title = route.title + ' | ' + baseTitle;
      u.$$('#nav a').forEach(a => a.classList.remove('on'));
      const withShell = route.shell && us;
      appEl.innerHTML = (us && us.demo ? `<div class="demo-bar"><span class="badge demo">Demo</span> Estás en una cuenta de demostración: los datos son de ejemplo y puedes modificarlos libremente. <a class="link" href="#registro" id="demo-reg">Crear mi cuenta real</a></div>` : '')
        + `<div class="shell ${withShell ? '' : 'public'}">
          ${withShell ? `<nav class="side" aria-label="Menú de la plataforma">${SIDE.map(([h, i, t]) => `<a href="#${h}" class="${h === name ? 'on' : ''}" ${h === name ? 'aria-current="page"' : ''}>${u.icon(i)} ${t}</a>`).join('')}
            <div class="who"><b>${u.esc(us.name)}</b>${store.isPremium() ? 'Plan Premium' : 'Plan gratuito'}</div>
            <button type="button" id="side-out">${u.icon('i-out')} Cerrar sesión</button></nav>` : ''}
          <div class="${route.guest ? '' : 'main'}" id="view" style="${route.guest || withShell ? '' : 'margin:0 auto'}"></div></div>`;
      if (withShell) u.$('#side-out').onclick = app.logout;
      const reg = u.$('#demo-reg');
      if (reg) reg.onclick = e => { e.preventDefault(); store.logout(); location.hash = 'registro'; };
      route.render(u.$('#view'));
      window.scrollTo(0, 0);
      const h1 = u.$('#view h1');
      if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    }
  };

  function init() {
    store.init();
    u.$('#year').textContent = new Date().getFullYear();
    const burger = u.$('#burger'), nav = u.$('#nav');
    burger.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
    });
    nav.addEventListener('click', e => { if (e.target.closest('a')) { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); } });
    u.$('.skip').addEventListener('click', e => { e.preventDefault(); const m = u.$('#contenido'); m.setAttribute('tabindex', '-1'); m.focus(); });
    u.$$('[data-demo-start]').forEach(b => b.addEventListener('click', () => app.demo(b.dataset.demoStart)));
    // Un enlace al hash actual no dispara hashchange: forzamos el desplazamiento
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (a && a.getAttribute('href') === location.hash && !ROUTES[location.hash.slice(1)]) { e.preventDefault(); app.render(); }
    });
    window.addEventListener('hashchange', app.render);
    app.render();
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', init) : init();
})();
