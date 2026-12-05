/* Página principal: vistas previas interactivas (con datos de demostración) y formulario de contacto. */
window.FP = window.FP || {};
(() => {
  const u = FP.u, S = FP.stats, esc = u.esc;
  const minutesOf = ids => ids.reduce((s, id) => s + (FP.exById[id]?.min || 0), 0);
  const L = FP.landing = {};

  const li = t => `<li>${u.icon('i-check')}<span>${t}</span></li>`;
  L.plansHTML = ({ inApp = false, prem = false } = {}) => {
    const lim = FP.config.limits.free;
    return `<div class="plans">
      <article class="card plan">
        <h3>Gratis</h3><p class="who">Para entrenar con método desde hoy.</p>
        <ul>${[ 'Biblioteca completa de ejercicios', `Hasta ${lim.plannedPerWeek} sesiones planificadas por semana`, 'Registro de sesiones, minutos y carga', `${lim.goals} objetivos con historial de marcas`, 'Panel de rendimiento básico'].map(li).join('')}</ul>
        ${inApp ? (prem ? '<span class="badge">Incluido en tu plan</span>' : '<span class="badge lime">Tu plan actual</span>') : '<a class="btn dark" href="#registro">Crear cuenta gratis</a>'}
      </article>
      <article class="card plan hl">
        <h3>Premium <span class="badge pro">Jugador</span></h3><p class="who">Para quien quiere entender y acelerar su progreso.</p>
        <ul>${['Todo lo del plan gratuito', 'Sesiones y objetivos ilimitados', 'Ratio de carga aguda:crónica', 'Tendencia semanal de esfuerzo', 'Plantillas semanales automáticas'].map(li).join('')}</ul>
        ${inApp ? (prem ? '<button class="btn line" data-plan="end">Volver al plan gratuito</button>' : `<button class="btn primary" data-plan="trial">Probar ${FP.config.trialDays} días (demo, sin pago)</button>`)
          : `<a class="btn primary" href="#suscripcion">Probar ${FP.config.trialDays} días gratis</a>`}
      </article>
      <article class="card plan">
        <h3>Entrenadores</h3><p class="who">Para quien dirige un equipo o un grupo de trabajo.</p>
        <ul>${['Panel de equipo con KPIs colectivos', 'Plantilla con dorsal y posición', 'Sesiones de equipo con ejercicios', 'Asistencia y valoración individual', `Gratis: ${lim.teams} equipo y ${lim.players} jugadores; ilimitado con Premium`].map(li).join('')}</ul>
        ${inApp ? '<a class="btn line" href="#equipo">Ir a mis equipos</a>' : '<a class="btn dark" href="#registro-entrenador">Crear cuenta de entrenador</a>'}
      </article>
      <article class="card plan">
        <h3>Clubes y academias <span class="badge warn">En desarrollo</span></h3><p class="who">Para varias categorías y cuerpo técnico.</p>
        <ul>${['Varios equipos y entrenadores', 'Cuentas vinculadas de jugadores', 'Informes por categoría', 'Acompañamiento en la implantación'].map(li).join('')}</ul>
        <a class="btn line" href="#contacto">Solicitar información</a>
      </article>
    </div>`;
  };

  L.init = () => {
    const demo = FP.demo.preview();

    // Entrenamientos: pestañas por categoría
    const tabs = u.$('#ex-tabs'), grid = u.$('#ex-grid');
    tabs.innerHTML = FP.categories.map((c, i) => `<button class="tab" role="tab" id="tab-${c.id}" aria-controls="ex-grid" aria-selected="${i === 0}" data-cat="${c.id}">${u.icon(c.icon)} ${esc(c.name)}</button>`).join('');
    const showCat = id => {
      grid.innerHTML = FP.exercises.filter(e => e.cat === id).map(e => FP.views.exCard(e).replace('class="card ex"', 'class="card dk ex"')).join('');
      grid.setAttribute('aria-labelledby', 'tab-' + id);
      u.$('#ex-desc').textContent = FP.catById[id].desc;
    };
    tabs.addEventListener('click', e => {
      const b = e.target.closest('[data-cat]'); if (!b) return;
      u.$$('.tab', tabs).forEach(t => t.setAttribute('aria-selected', t === b));
      showCat(b.dataset.cat);
    });
    tabs.addEventListener('keydown', e => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return;
      const all = u.$$('.tab', tabs), i = all.indexOf(document.activeElement);
      const n = all[(i + (e.key === 'ArrowRight' ? 1 : -1) + all.length) % all.length];
      n.focus(); n.click();
    });
    showCat(FP.categories[0].id);

    // Planificación: semana de ejemplo
    const today = u.today(), ws = u.weekStart(today);
    u.$('#demo-week').innerHTML = [...Array(7)].map((_, i) => {
      const dt = u.addDays(ws, i), ps = demo.plans.filter(p => p.date === dt);
      return `<div class="day ${dt === today ? 'today' : ''}"><h5><span>${esc(u.fmt(dt, { weekday: 'short' }))}</span><b>${u.parse(dt).getDate()}</b></h5>
        ${ps.map(p => `<div class="chip ${p.status === 'done' ? 'done' : ''}">${esc(p.title)}<br><span style="color:var(--muted-d)">${minutesOf(p.exercises)} min${p.status === 'done' ? ' · hecha' : ''}</span></div>`).join('')}</div>`;
    }).join('');

    // Rendimiento: gráfico y KPIs de ejemplo
    const wk = S.weekly(demo.logs);
    FP.charts.bars(u.$('#demo-chart'), wk.map(w => ({ label: w.label, value: w.load, current: w.current })), { unit: 'UA', label: 'Carga semanal de un jugador de ejemplo' });
    const g = demo.goals[0], gr = S.goal(g), a = S.acwr(demo.logs);
    const sessions = demo.logs.length, mins = demo.logs.reduce((s, l) => s + l.duration, 0);
    u.$('#demo-kpis').innerHTML = `
      <div class="kpi"><div class="v">${sessions}</div><div class="l">Sesiones en 8 semanas</div></div>
      <div class="kpi"><div class="v">${u.num(mins / 60)}<small>h</small></div><div class="l">Tiempo entrenado</div></div>
      <div class="kpi"><div class="v">${u.num(gr.current, 2)}<small>s</small></div><div class="l">Sprint 30 m (objetivo ${u.num(g.target, 2)} s)</div></div>
      <div class="kpi"><div class="v">${a.ratio ? u.num(a.ratio, 2) : '–'}</div><div class="l">Ratio agudo:crónico</div></div>`;
    u.$('#demo-cats').innerHTML = FP.charts.hbars(S.byCategory(demo.logs).map(c => ({ label: c.name, value: c.minutes, color: c.color })));

    // Hero: mini gráfico
    const last = wk.slice(-7), mx = Math.max(...last.map(w => w.load), 1);
    u.$('#hero-spark').innerHTML = last.map((w, i) => `<i style="height:${Math.max(8, w.load / mx * 100)}%;animation-delay:${i * 60}ms"></i>`).join('');
    const cur = wk[wk.length - 2], prev = wk[wk.length - 3];
    u.$('#hero-k').innerHTML = `${u.num(cur.load)}<em>${prev.load ? (cur.load >= prev.load ? '+' : '') + Math.round((cur.load - prev.load) / prev.load * 100) + '%' : ''}</em>`;

    // Entrenadores: plantilla de ejemplo
    const team = FP.demo.team(), done = team.sessions.filter(s => s.done);
    u.$('#demo-roster').innerHTML = team.players.slice(0, 7).map(p => {
      const att = done.filter(s => s.attendance[p.id]).length, rs = done.map(s => s.ratings[p.id]).filter(Boolean);
      return `<tr><td class="num">${p.number}</td><td>${esc(p.name)}</td><td>${esc(p.pos)}</td><td class="num">${Math.round(att / done.length * 100)} %</td><td class="num">${rs.length ? u.num(rs.reduce((x, y) => x + y, 0) / rs.length, 1) : '–'}</td></tr>`;
    }).join('');

    u.$('#plans-box').innerHTML = L.plansHTML();

    // Formulario de contacto
    const f = u.$('#f-contact');
    if (FP.config.contactEmail) u.$('#contact-mail').innerHTML = `También puedes escribirnos a <b>${esc(FP.config.contactEmail)}</b>.`;
    f.addEventListener('submit', e => {
      e.preventDefault(); u.clearErrors(f);
      let ok = u.fieldError(f, 'name', f.name.value.trim() ? '' : 'Escribe tu nombre.');
      ok = u.fieldError(f, 'email', u.validEmail(f.email.value.trim()) ? '' : 'Introduce un correo válido.') && ok;
      ok = u.fieldError(f, 'message', f.message.value.trim().length >= 10 ? '' : 'Cuéntanos un poco más (mínimo 10 caracteres).') && ok;
      ok = u.fieldError(f, 'consent', f.consent.checked ? '' : 'Necesitamos tu consentimiento para responderte.') && ok;
      if (!ok) return;
      FP.store.addContact({ name: f.name.value.trim(), email: f.email.value.trim(), profile: f.profile.value, message: f.message.value.trim() });
      f.hidden = true;
      const okBox = u.$('#contact-ok');
      okBox.hidden = false;
      okBox.innerHTML = `<b>Gracias, ${esc(f.name.value.trim())}.</b> Tu mensaje ha quedado guardado. En esta versión inicial el envío por correo aún no está conectado, por lo que el mensaje se conserva en este navegador. <button class="link" id="contact-again" type="button">Escribir otro mensaje</button>`;
      okBox.focus();
      u.$('#contact-again').onclick = () => { f.reset(); f.hidden = false; okBox.hidden = true; };
    });
  };
})();
