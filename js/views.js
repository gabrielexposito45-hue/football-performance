/* Vistas de la plataforma (zona privada y páginas públicas de la app). */
window.FP = window.FP || {};
(() => {
  const u = FP.u, S = FP.stats, C = FP.charts, cfg = FP.config;
  const store = () => FP.store;
  const V = FP.views = {};
  const esc = u.esc;
  const minutesOf = ids => ids.reduce((s, id) => s + (FP.exById[id]?.min || 0), 0);
  const go = h => { location.hash = h; };

  /* ---------- Componentes comunes ---------- */
  const exCard = (e, actions = '') => {
    const c = FP.catById[e.cat];
    return `<article class="card ex">
      <div class="meta"><span class="badge"><span class="cat-dot" style="background:${c.color}"></span>${esc(c.name)}</span></div>
      <h4>${esc(e.name)}</h4>
      <p>${esc(e.desc)}</p>
      <p class="goal"><b>Objetivo:</b> ${esc(e.goal)}</p>
      <div class="row" style="font-size:14px;gap:16px">
        <span class="row" style="gap:6px">${u.levelBars(e.lvl)} ${FP.levelsEx[e.lvl]}</span>
        <span class="row" style="gap:6px">${u.icon('i-clock')} ${e.min} min</span>
      </div>
      ${actions ? `<div class="foot">${actions}</div>` : ''}
    </article>`;
  };
  V.exCard = exCard;

  const lockedBox = (title, text) => `<div class="locked">
      <span class="badge pro">${u.icon('i-star')} Premium</span>
      <h3 style="margin-top:12px">${esc(title)}</h3><p>${esc(text)}</p>
      <a class="btn primary" href="#suscripcion">Ver planes y probar Premium</a></div>`;

  const upsell = text => u.modal({
    title: 'Has alcanzado el límite gratuito',
    body: `<p>${esc(text)}</p><p>Con Premium no hay límites y desbloqueas estadísticas avanzadas y plantillas semanales. Puedes activar una prueba de ${cfg.trialDays} días en modo demostración (sin pago).</p>`,
    submit: 'Ver planes', onSubmit: () => go('suscripcion')
  });

  const pickerHTML = (selected = []) => `
    <div class="field"><label for="pk-q">Buscar ejercicio</label><input id="pk-q" type="search" placeholder="Ej.: rondo, sprint, core…" autocomplete="off"></div>
    <div class="picker" id="pk">${FP.categories.map(c => `
      <fieldset data-cat="${c.id}"><legend><span class="cat-dot" style="background:${c.color}"></span> ${esc(c.name)}</legend>
      ${FP.exercises.filter(e => e.cat === c.id).map(e => `
        <label data-name="${esc(e.name.toLowerCase())}"><input type="checkbox" name="ex" value="${e.id}" ${selected.includes(e.id) ? 'checked' : ''}>
        ${esc(e.name)} <span class="m">${FP.levelsEx[e.lvl]} · ${e.min} min</span></label>`).join('')}
      </fieldset>`).join('')}</div>
    <p style="margin:10px 0 0"><b id="pk-total">0</b> ejercicios seleccionados · <b id="pk-min">0</b> min estimados</p>`;

  const bindPicker = dlg => {
    const upd = () => {
      const ids = u.$$('input[name=ex]:checked', dlg).map(i => i.value);
      u.$('#pk-total', dlg).textContent = ids.length;
      u.$('#pk-min', dlg).textContent = minutesOf(ids);
    };
    u.$('#pk', dlg).addEventListener('change', upd);
    u.$('#pk-q', dlg).addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      u.$$('#pk label', dlg).forEach(l => { l.hidden = q && !l.dataset.name.includes(q); });
      u.$$('#pk fieldset', dlg).forEach(f => { f.hidden = !u.$$('label', f).some(l => !l.hidden); });
    });
    upd();
  };

  /* ---------- Crear / editar sesión planificada ---------- */
  V.sessionBuilder = ({ date = u.today(), preselect = [], editId = null } = {}) => {
    const d = store().data();
    const ed = editId ? d.plans.find(p => p.id === editId) : null;
    u.modal({
      title: ed ? 'Editar sesión' : 'Nueva sesión de entrenamiento',
      submit: ed ? 'Guardar cambios' : 'Añadir al plan',
      body: `<div class="form">
        <div class="two">
          <div class="field"><label for="sb-title">Nombre de la sesión</label><input id="sb-title" name="title" type="text" maxlength="60" value="${esc(ed ? ed.title : '')}" placeholder="Ej.: Velocidad + técnica"><span class="err" data-err="title"></span></div>
          <div class="field"><label for="sb-date">Fecha</label><input id="sb-date" name="date" type="date" value="${esc(ed ? ed.date : date)}"><span class="err" data-err="date"></span></div>
        </div>
        ${pickerHTML(ed ? ed.exercises : preselect)}
        <span class="err" data-err="ex"></span>
        <div class="field"><label for="sb-notes">Notas (opcional)</label><textarea id="sb-notes" name="notes" maxlength="400">${esc(ed ? ed.notes || '' : '')}</textarea></div>
      </div>`,
      onOpen: bindPicker,
      onSubmit: form => {
        u.clearErrors(form);
        const title = form.title.value.trim(), dt = form.date.value;
        const ids = u.$$('input[name=ex]:checked', form).map(i => i.value);
        let ok = u.fieldError(form, 'title', title ? '' : 'Ponle un nombre a la sesión.');
        ok = u.fieldError(form, 'date', dt ? '' : 'Elige una fecha.') && ok;
        ok = u.fieldError(form, 'ex', ids.length ? '' : 'Selecciona al menos un ejercicio.') && ok;
        if (!ok) return false;
        const ws = u.weekStart(dt);
        const inWeek = d.plans.filter(p => p.id !== editId && u.weekStart(p.date) === ws).length;
        if (inWeek >= store().limits().plannedPerWeek) {
          setTimeout(() => upsell(`El plan gratuito permite ${cfg.limits.free.plannedPerWeek} sesiones planificadas por semana.`), 50);
          return;
        }
        store().update(dd => {
          if (ed) Object.assign(dd.plans.find(p => p.id === editId), { title, date: dt, exercises: ids, notes: form.notes.value.trim() });
          else dd.plans.push({ id: 'p_' + u.uid(), title, date: dt, exercises: ids, notes: form.notes.value.trim(), status: 'planned' });
        });
        u.toast(ed ? 'Sesión actualizada' : 'Sesión añadida a tu planificación');
        FP.app.render();
      }
    });
  };

  /* ---------- Registrar sesión completada ---------- */
  V.logSession = ({ planId = null } = {}) => {
    const d = store().data();
    const plan = planId ? d.plans.find(p => p.id === planId) : null;
    const dur = plan ? minutesOf(plan.exercises) : 60;
    u.modal({
      title: plan ? 'Completar sesión' : 'Registrar sesión realizada',
      submit: 'Guardar registro',
      body: `<div class="form">
        ${plan ? `<p><b>${esc(plan.title)}</b> · ${esc(u.fmtLong(plan.date))}</p>` : `
        <div class="two">
          <div class="field"><label for="ls-title">Sesión</label><input id="ls-title" name="title" type="text" maxlength="60" placeholder="Ej.: Entrenamiento con el equipo"><span class="err" data-err="title"></span></div>
          <div class="field"><label for="ls-date">Fecha</label><input id="ls-date" name="date" type="date" value="${u.today()}" max="${u.today()}"><span class="err" data-err="date"></span></div>
        </div>`}
        <div class="field"><label for="ls-dur">Duración real (minutos)</label><input id="ls-dur" name="duration" type="number" min="5" max="300" value="${dur}" inputmode="numeric"><span class="err" data-err="duration"></span></div>
        <div class="field"><label for="ls-rpe">Esfuerzo percibido (RPE): <output id="ls-out">6</output>/10</label>
          <input id="ls-rpe" name="rpe" type="range" min="1" max="10" value="6">
          <span class="hint">1 = muy suave · 5 = exigente · 10 = esfuerzo máximo. Con la duración calcula tu carga de entrenamiento.</span></div>
        ${plan ? '' : pickerHTML()}
        <div class="field"><label for="ls-notes">Sensaciones y notas</label><textarea id="ls-notes" name="notes" maxlength="400" placeholder="¿Cómo te has sentido? ¿Alguna molestia?"></textarea></div>
      </div>`,
      onOpen: dlg => {
        const r = u.$('#ls-rpe', dlg);
        r.addEventListener('input', () => { u.$('#ls-out', dlg).textContent = r.value; });
        if (!plan) bindPicker(dlg);
      },
      onSubmit: form => {
        u.clearErrors(form);
        const duration = Number(form.duration.value);
        let ok = u.fieldError(form, 'duration', duration >= 5 && duration <= 300 ? '' : 'Indica entre 5 y 300 minutos.');
        let title, date, exercises;
        if (plan) { title = plan.title; date = plan.date; exercises = plan.exercises; }
        else {
          title = form.title.value.trim(); date = form.date.value;
          exercises = u.$$('input[name=ex]:checked', form).map(i => i.value);
          ok = u.fieldError(form, 'title', title ? '' : 'Escribe un nombre.') && ok;
          ok = u.fieldError(form, 'date', date && date <= u.today() ? '' : 'Elige una fecha de hoy o anterior.') && ok;
        }
        if (!ok) return false;
        const id = 'l_' + u.uid();
        store().update(dd => {
          dd.logs.push({ id, date, title, duration, rpe: Number(form.rpe.value), exercises, notes: form.notes.value.trim() });
          if (plan) Object.assign(dd.plans.find(p => p.id === planId), { status: 'done', logId: id });
        });
        u.toast(`Sesión registrada · carga ${duration * Number(form.rpe.value)} UA`);
        FP.app.render();
      }
    });
  };

  /* ---------- Acceso ---------- */
  V.login = root => {
    root.innerHTML = `<div class="auth-wrap"><div class="auth-card">
      <h1>Iniciar sesión</h1>
      <p style="color:var(--muted)">Accede a tu panel de rendimiento.</p>
      <form class="form" id="f-login" novalidate>
        <div class="field"><label for="li-email">Correo electrónico</label><input id="li-email" name="email" type="email" autocomplete="email" required><span class="err" data-err="email"></span></div>
        <div class="field"><label for="li-pass">Contraseña</label><input id="li-pass" name="password" type="password" autocomplete="current-password" required><span class="err" data-err="password"></span></div>
        <p class="err" id="li-msg" role="alert"></p>
        <button class="btn dark" type="submit">Entrar</button>
        <button class="btn line" type="button" data-demo="jugador">Probar cuenta demo de jugador</button>
        <button class="btn line" type="button" data-demo="entrenador">Probar cuenta demo de entrenador</button>
      </form>
      <p class="alt">¿No tienes cuenta? <a href="#registro">Regístrate gratis</a></p>
      <p class="notice" style="margin-top:16px">Versión inicial: las cuentas se guardan solo en este navegador. Si borras los datos del navegador perderás la cuenta.</p>
    </div></div>`;
    const f = u.$('#f-login', root);
    f.addEventListener('submit', async e => {
      e.preventDefault(); u.clearErrors(f); u.$('#li-msg').textContent = '';
      let ok = u.fieldError(f, 'email', u.validEmail(f.email.value.trim()) ? '' : 'Introduce un correo válido.');
      ok = u.fieldError(f, 'password', f.password.value ? '' : 'Introduce tu contraseña.') && ok;
      if (!ok) return;
      try { await store().login(f.email.value, f.password.value); u.toast('¡Bienvenido de nuevo!'); go(FP.app.takePending() || 'panel'); }
      catch (err) { u.$('#li-msg').textContent = err.message; }
    });
    u.$$('[data-demo]', root).forEach(b => b.addEventListener('click', () => FP.app.demo(b.dataset.demo)));
  };

  V.register = (root, role = 'jugador') => {
    const opt = (arr, sel) => arr.map(v => `<option ${v === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
    root.innerHTML = `<div class="auth-wrap"><div class="auth-card">
      <h1>Crea tu cuenta</h1>
      <p style="color:var(--muted)">Gratis. Sin tarjeta. Empieza a planificar en un minuto.</p>
      <form class="form" id="f-reg" novalidate>
        <div class="field"><label for="rg-name">Nombre y apellidos</label><input id="rg-name" name="name" type="text" autocomplete="name" maxlength="60"><span class="err" data-err="name"></span></div>
        <div class="field"><label for="rg-email">Correo electrónico</label><input id="rg-email" name="email" type="email" autocomplete="email"><span class="err" data-err="email"></span></div>
        <div class="field"><label for="rg-pass">Contraseña</label><input id="rg-pass" name="password" type="password" autocomplete="new-password" aria-describedby="rg-pass-h"><span class="hint" id="rg-pass-h">Mínimo 8 caracteres, con al menos una letra y un número.</span><span class="err" data-err="password"></span></div>
        <div class="field"><label for="rg-role">Perfil</label><select id="rg-role" name="role">${Object.entries(cfg.roles).map(([k, v]) => `<option value="${k}" ${k === role ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="two">
          <div class="field"><label for="rg-pos">Posición principal</label><select id="rg-pos" name="position">${opt(cfg.positions, role === 'entrenador' ? 'Sin posición fija' : 'Mediocentro')}</select></div>
          <div class="field"><label for="rg-age">Edad</label><input id="rg-age" name="age" type="number" min="6" max="80" inputmode="numeric"><span class="err" data-err="age"></span></div>
        </div>
        <div class="field"><label for="rg-lvl">Nivel</label><select id="rg-lvl" name="level">${opt(cfg.levels, 'Amateur')}</select></div>
        <label class="check"><input type="checkbox" name="terms" id="rg-terms"> <span>Acepto las <a href="#condiciones">condiciones de uso</a> y la <a href="#privacidad">política de privacidad</a>.</span></label>
        <span class="err" data-err="terms"></span>
        <p class="err" id="rg-msg" role="alert"></p>
        <button class="btn dark" type="submit">Crear cuenta gratuita</button>
      </form>
      <p class="alt">¿Ya tienes cuenta? <a href="#acceso">Inicia sesión</a></p>
      <p class="notice" style="margin-top:16px">Versión inicial: tu cuenta y tus datos se guardan solo en este navegador. No reutilices una contraseña que uses en otros servicios.</p>
    </div></div>`;
    const f = u.$('#f-reg', root);
    f.addEventListener('submit', async e => {
      e.preventDefault(); u.clearErrors(f);
      const pw = f.password.value, age = f.age.value;
      let ok = u.fieldError(f, 'name', f.name.value.trim().length >= 2 ? '' : 'Escribe tu nombre.');
      ok = u.fieldError(f, 'email', u.validEmail(f.email.value.trim()) ? '' : 'Introduce un correo válido.') && ok;
      ok = u.fieldError(f, 'password', pw.length >= 8 && /[a-zA-Z]/.test(pw) && /\d/.test(pw) ? '' : 'Mínimo 8 caracteres con letras y números.') && ok;
      ok = u.fieldError(f, 'age', !age || (age >= 6 && age <= 80) ? '' : 'Edad entre 6 y 80 años.') && ok;
      ok = u.fieldError(f, 'terms', f.terms.checked ? '' : 'Debes aceptar las condiciones para continuar.') && ok;
      if (!ok) return;
      const btn = u.$('button[type=submit]', f); btn.disabled = true;
      try {
        await store().register({ name: f.name.value, email: f.email.value, password: pw, role: f.role.value, position: f.position.value, age, level: f.level.value });
        u.toast('Cuenta creada. ¡Bienvenido a Football Performance!');
        go(FP.app.takePending() || (f.role.value === 'entrenador' ? 'equipo' : 'panel'));
      } catch (err) { u.$('#rg-msg').textContent = err.message; btn.disabled = false; }
    });
  };

  /* ---------- Panel personal ---------- */
  V.panel = root => {
    const us = store().user(), d = store().data(), today = u.today();
    const logs = d.logs.slice().sort((a, b) => a.date.localeCompare(b.date));
    const l7 = S.inLastDays(logs, 7), p7 = logs.filter(l => { const x = u.diffDays(today, l.date); return x >= 7 && x < 14; });
    const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
    const min7 = sum(l7, l => +l.duration), minP = sum(p7, l => +l.duration);
    const load7 = sum(l7, S.load), loadP = sum(p7, S.load);
    const rpe7 = l7.length ? sum(l7, l => +l.rpe) / l7.length : 0;
    const delta = (a, b) => b ? Math.round((a - b) / b * 100) : null;
    const dl = (a, b) => { const x = delta(a, b); return x === null ? '<span class="d">&nbsp;</span>' : `<span class="d ${x < 0 ? 'neg' : ''}">${x > 0 ? '+' : ''}${x}% vs. 7 días anteriores</span>`; };
    const upcoming = d.plans.filter(p => p.status === 'planned' && p.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
    const cats = S.byCategory(S.inLastDays(logs, 30));
    const prem = store().isPremium();
    const name = us.name.split(' ')[0];

    root.innerHTML = `
      <div class="page-h"><div><h1>Hola, ${esc(name)}</h1><p>${esc(u.fmtLong(today))} · ${esc(cfg.roles[us.role] || '')}${us.position && us.position !== 'Sin posición fija' ? ' · ' + esc(us.position) : ''}</p></div>
        <div class="row"><button class="btn line" id="b-log">${u.icon('i-check')} Registrar sesión</button><button class="btn dark" id="b-new">${u.icon('i-plus')} Planificar sesión</button></div></div>
      <div class="stack-sm">
        <section class="panel"><div class="kpis">
          <div class="kpi"><div class="v">${l7.length}</div><div class="l">Sesiones (7 días)</div>${dl(l7.length, p7.length)}</div>
          <div class="kpi"><div class="v">${u.num(min7)}<small>min</small></div><div class="l">Tiempo entrenado</div>${dl(min7, minP)}</div>
          <div class="kpi"><div class="v">${u.num(load7)}<small>UA</small></div><div class="l">Carga de entrenamiento</div>${dl(load7, loadP)}</div>
          <div class="kpi"><div class="v">${rpe7 ? u.num(rpe7, 1) : '–'}<small>/10</small></div><div class="l">Esfuerzo medio (RPE)</div><span class="d">&nbsp;</span></div>
        </div></section>
        <div class="dash">
          <section class="panel"><h3>Carga semanal</h3><p class="sub">Minutos × esfuerzo percibido, últimas 8 semanas. La barra clara es la semana actual.</p>
            ${logs.length ? '<div class="fig" id="ch-week"></div>' : emptyBox('i-chart', 'Registra tu primera sesión para ver tu evolución.')}</section>
          <section class="panel"><h3>Próximas sesiones</h3><p class="sub">Tu planificación pendiente.</p>
            ${upcoming.length ? `<ul class="list">${upcoming.map(p => `<li class="item"><div><div class="t">${esc(p.title)}</div><div class="s">${esc(u.fmtLong(p.date))} · ${minutesOf(p.exercises)} min</div></div>
              ${p.date <= today ? `<button class="btn sm dark" data-complete="${p.id}">Completar</button>` : ''}</li>`).join('')}</ul>
              <p style="margin:14px 0 0"><a class="link" href="#plan">Ver planificación semanal</a></p>`
              : emptyBox('i-cal', 'No tienes sesiones planificadas.', '<a class="btn sm dark" href="#plan">Ir a planificación</a>')}</section>
        </div>
        <div class="dash">
          <section class="panel"><h3>En qué has trabajado</h3><p class="sub">Minutos por categoría en los últimos 30 días.</p>
            ${cats.some(c => c.minutes) ? C.hbars(cats.map(c => ({ label: c.name, value: c.minutes, color: c.color }))) : emptyBox('i-list', 'Aún no hay datos de los últimos 30 días.')}</section>
          <section class="panel"><h3>Objetivos</h3><p class="sub">Progreso hacia tus metas.</p>
            ${d.goals.length ? `<div class="stack-sm">${d.goals.slice(0, 4).map(g => { const r = S.goal(g); return `<div><div class="row" style="justify-content:space-between"><b>${esc(g.title)}</b><span>${u.val(r.current)} / ${u.val(g.target)} ${esc(g.unit)}</span></div><div class="prog" role="progressbar" aria-valuenow="${Math.round(r.pct * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(g.title)}"><i style="width:${r.pct * 100}%"></i></div></div>`; }).join('')}</div>
              <p style="margin:14px 0 0"><a class="link" href="#objetivos">Gestionar objetivos</a></p>`
              : emptyBox('i-target', 'Define tu primer objetivo medible.', '<a class="btn sm dark" href="#objetivos">Crear objetivo</a>')}</section>
        </div>
        <section id="adv">${prem ? '' : lockedBox('Estadísticas avanzadas', 'Ratio de carga aguda:crónica para controlar el riesgo de sobrecarga, tendencia de esfuerzo semanal y comparativa por categorías.')}</section>
      </div>`;

    if (logs.length) C.bars(u.$('#ch-week', root), S.weekly(logs).map(w => ({ label: w.label, value: w.load, current: w.current })), { unit: 'UA', label: 'Carga semanal de las últimas 8 semanas', accent: '#3cd27a' });
    if (prem) {
      const a = S.acwr(logs), wk = S.weekly(logs).filter(w => w.rpe !== null);
      u.$('#adv', root).innerHTML = `<div class="dash">
        <section class="panel"><h3>Ratio agudo:crónico <span class="badge pro">Premium</span></h3><p class="sub">Carga de los últimos 7 días frente a la media semanal de 28 días.</p>
          <div class="kpis"><div class="kpi"><div class="v">${a.ratio ? u.num(a.ratio, 2) : '–'}</div><div class="l">Ratio actual</div></div>
          <div class="kpi"><div class="v">${u.num(a.acute)}<small>UA</small></div><div class="l">Carga aguda</div></div>
          <div class="kpi"><div class="v">${u.num(a.chronic)}<small>UA</small></div><div class="l">Carga crónica</div></div></div>
          <p style="margin-top:16px"><span class="badge ${a.tone}">${esc(a.zone)}</span></p>
          <p class="sub">Referencia orientativa: entre 0,8 y 1,3 suele considerarse una progresión segura. No sustituye el criterio de un profesional.</p></section>
        <section class="panel"><h3>Tendencia de esfuerzo <span class="badge pro">Premium</span></h3><p class="sub">RPE medio por semana.</p><div class="fig sm" id="ch-rpe"></div></section></div>`;
      C.line(u.$('#ch-rpe', root), wk.map(w => ({ label: w.label, value: +w.rpe.toFixed(1) })), { decimals: 1, label: 'RPE medio semanal' });
    }
    u.$('#b-new', root).addEventListener('click', () => V.sessionBuilder());
    u.$('#b-log', root).addEventListener('click', () => V.logSession());
    u.$$('[data-complete]', root).forEach(b => b.addEventListener('click', () => V.logSession({ planId: b.dataset.complete })));
  };

  function emptyBox(icon, text, action = '') {
    return `<div class="empty">${u.icon(icon)}<p>${esc(text)}</p>${action}</div>`;
  }

  /* ---------- Biblioteca ---------- */
  let libState = { cat: 'all', lvl: 'all', q: '' };
  V.library = root => {
    const logged = !!store().user();
    root.innerHTML = `
      <div class="page-h"><div><h1>Biblioteca de ejercicios</h1><p>${FP.exercises.length} ejercicios en ${FP.categories.length} categorías, con objetivo, dificultad y duración.</p></div>
        ${logged ? '' : '<a class="btn dark" href="#registro">Crear cuenta para planificar</a>'}</div>
      <div class="tabs" role="tablist" aria-label="Categorías">
        <button class="tab" role="tab" data-cat="all" aria-selected="${libState.cat === 'all'}">Todas</button>
        ${FP.categories.map(c => `<button class="tab" role="tab" data-cat="${c.id}" aria-selected="${libState.cat === c.id}">${u.icon(c.icon)} ${esc(c.name)}</button>`).join('')}
      </div>
      <div class="two" style="margin-bottom:20px;max-width:720px">
        <div class="field"><label for="lib-q">Buscar</label><input id="lib-q" type="search" value="${esc(libState.q)}" placeholder="Nombre u objetivo"></div>
        <div class="field"><label for="lib-l">Dificultad</label><select id="lib-l"><option value="all">Todas</option>${FP.levelsEx.map((l, i) => `<option value="${i}" ${String(i) === libState.lvl ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      </div>
      <p id="lib-count" aria-live="polite" style="color:var(--muted)"></p>
      <div class="grid g3" id="lib-grid"></div>`;
    const draw = () => {
      const q = libState.q.toLowerCase();
      const list = FP.exercises.filter(e => (libState.cat === 'all' || e.cat === libState.cat) && (libState.lvl === 'all' || String(e.lvl) === libState.lvl) && (!q || (e.name + ' ' + e.goal + ' ' + e.desc).toLowerCase().includes(q)));
      u.$('#lib-count', root).textContent = `${list.length} ${list.length === 1 ? 'ejercicio' : 'ejercicios'}`;
      u.$('#lib-grid', root).innerHTML = list.length ? list.map(e => exCard(e, `<button class="btn sm ${logged ? 'dark' : 'line'}" data-add="${e.id}">${u.icon('i-plus')} Añadir a una sesión</button>`)).join('')
        : `<div class="empty" style="grid-column:1/-1">${u.icon('i-list')}<p>No hay ejercicios con esos filtros.</p><button class="btn sm line" id="lib-reset">Quitar filtros</button></div>`;
      const rs = u.$('#lib-reset', root);
      if (rs) rs.addEventListener('click', () => { libState = { cat: 'all', lvl: 'all', q: '' }; V.library(root); });
    };
    u.$$('.tab', root).forEach(t => t.addEventListener('click', () => {
      libState.cat = t.dataset.cat; u.$$('.tab', root).forEach(x => x.setAttribute('aria-selected', x === t)); draw();
    }));
    u.$('#lib-q', root).addEventListener('input', e => { libState.q = e.target.value; draw(); });
    u.$('#lib-l', root).addEventListener('change', e => { libState.lvl = e.target.value; draw(); });
    u.$('#lib-grid', root).addEventListener('click', e => {
      const b = e.target.closest('[data-add]'); if (!b) return;
      if (!store().user()) { FP.app.setPending('biblioteca'); u.toast('Crea una cuenta gratuita para planificar sesiones'); go('registro'); return; }
      V.sessionBuilder({ preselect: [b.dataset.add] });
    });
    draw();
  };

  /* ---------- Planificación semanal ---------- */
  let weekOffset = 0;
  V.planner = root => {
    const d = store().data(), today = u.today();
    const ws = u.addDays(u.weekStart(today), weekOffset * 7);
    const days = [...Array(7)].map((_, i) => u.addDays(ws, i));
    const inWeek = d.plans.filter(p => p.date >= ws && p.date <= days[6]);
    const lim = store().limits().plannedPerWeek;
    const totalMin = inWeek.reduce((s, p) => s + minutesOf(p.exercises), 0);
    const doneN = inWeek.filter(p => p.status === 'done').length;
    root.innerHTML = `
      <div class="page-h"><div><h1>Planificación</h1><p>Semana del ${esc(u.fmt(ws, { day: 'numeric', month: 'long' }))} al ${esc(u.fmt(days[6], { day: 'numeric', month: 'long' }))}</p></div>
        <div class="row">
          <button class="btn icon line" id="w-prev" aria-label="Semana anterior">${u.icon('i-left')}</button>
          <button class="btn sm line" id="w-today" ${weekOffset === 0 ? 'disabled' : ''}>Esta semana</button>
          <button class="btn icon line" id="w-next" aria-label="Semana siguiente">${u.icon('i-right')}</button>
          <button class="btn line" id="w-tpl">${u.icon('i-star')} Plantilla semanal</button>
          <button class="btn dark" id="w-new">${u.icon('i-plus')} Nueva sesión</button>
        </div></div>
      <div class="panel" style="margin-bottom:20px"><div class="kpis">
        <div class="kpi"><div class="v">${inWeek.length}${lim !== Infinity ? `<small>/ ${lim}</small>` : ''}</div><div class="l">Sesiones planificadas${lim !== Infinity ? ' (límite gratuito)' : ''}</div></div>
        <div class="kpi"><div class="v">${doneN}</div><div class="l">Completadas</div></div>
        <div class="kpi"><div class="v">${u.num(totalMin)}<small>min</small></div><div class="l">Volumen previsto</div></div>
      </div></div>
      <div class="planner"><div class="week">${days.map((dt, i) => {
        const ps = inWeek.filter(p => p.date === dt);
        return `<section class="day ${dt === today ? 'today' : ''} ${dt < today ? 'past' : ''}" aria-label="${esc(u.fmtLong(dt))}">
          <h5><span>${esc(u.fmt(dt, { weekday: 'short' }))}</span><b>${u.parse(dt).getDate()}</b></h5>
          ${ps.map(p => `<div class="ps ${p.status === 'done' ? 'done' : ''}">
            <span class="t">${esc(p.title)}</span>
            <span>${minutesOf(p.exercises)} min · ${p.exercises.length} ejercicios</span>
            ${p.status === 'done' ? `<span class="badge lime">${u.icon('i-check')} Completada</span>` : ''}
            <div class="acts">
              ${p.status !== 'done' && dt <= today ? `<button data-act="done" data-id="${p.id}">Completar</button>` : ''}
              <button data-act="view" data-id="${p.id}">Ver</button>
              ${p.status !== 'done' ? `<button data-act="edit" data-id="${p.id}">Editar</button>` : ''}
              <button data-act="del" data-id="${p.id}">Eliminar</button>
            </div></div>`).join('')}
          <button class="add-day" data-add="${dt}" aria-label="Añadir sesión el ${esc(u.fmtLong(dt))}">+ Añadir</button>
        </section>`;
      }).join('')}</div></div>`;

    u.$('#w-prev', root).onclick = () => { weekOffset--; V.planner(root); };
    u.$('#w-next', root).onclick = () => { weekOffset++; V.planner(root); };
    u.$('#w-today', root).onclick = () => { weekOffset = 0; V.planner(root); };
    u.$('#w-new', root).onclick = () => V.sessionBuilder({ date: weekOffset === 0 ? today : ws });
    u.$('#w-tpl', root).onclick = () => templateDialog(ws);
    u.$('.planner', root).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.add) return V.sessionBuilder({ date: b.dataset.add });
      const p = d.plans.find(x => x.id === b.dataset.id); if (!p) return;
      if (b.dataset.act === 'done') V.logSession({ planId: p.id });
      if (b.dataset.act === 'edit') V.sessionBuilder({ editId: p.id });
      if (b.dataset.act === 'view') u.modal({ title: p.title, body: `<p>${esc(u.fmtLong(p.date))} · ${minutesOf(p.exercises)} min</p>${p.notes ? `<p>${esc(p.notes)}</p>` : ''}<div class="stack-sm">${p.exercises.map(id => FP.exById[id]).filter(Boolean).map(ex => exCard(ex)).join('')}</div>`, cancel: 'Cerrar' });
      if (b.dataset.act === 'del') u.confirm('Eliminar sesión', `¿Eliminar "${p.title}" de tu planificación? El registro de la sesión, si existe, se conserva.`, 'Eliminar', () => {
        store().update(dd => { dd.plans = dd.plans.filter(x => x.id !== p.id); }); u.toast('Sesión eliminada'); FP.app.render();
      });
    });
  };

  function templateDialog(ws) {
    if (!store().limits().templates) return upsell('Las plantillas semanales automáticas forman parte de Premium.');
    const focus = { equilibrado: 'Equilibrado', tecnico: 'Técnico-táctico', fisico: 'Físico' };
    u.modal({
      title: 'Generar semana con plantilla', submit: 'Generar sesiones',
      body: `<div class="form">
        <div class="field"><label for="tp-f">Enfoque</label><select id="tp-f" name="focus">${Object.entries(focus).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
        <div class="field"><label for="tp-n">Sesiones por semana</label><select id="tp-n" name="n"><option>3</option><option selected>4</option><option>5</option></select></div>
        <p class="hint">Se añadirán a la semana del ${esc(u.fmt(ws, { day: 'numeric', month: 'long' }))} sin borrar lo que ya tengas.</p></div>`,
      onSubmit: form => {
        const n = Number(form.n.value);
        const plan = {
          equilibrado: [['tecnica', 'velocidad', 'coordinacion'], ['fuerza', 'resistencia'], ['tactica', 'tecnica'], ['velocidad', 'resistencia'], ['coordinacion', 'fuerza']],
          tecnico: [['tecnica', 'coordinacion'], ['tactica', 'tecnica'], ['tecnica', 'velocidad'], ['tactica', 'resistencia'], ['tecnica', 'tactica']],
          fisico: [['velocidad', 'fuerza'], ['resistencia', 'coordinacion'], ['fuerza', 'velocidad'], ['resistencia', 'tecnica'], ['velocidad', 'fuerza']]
        }[form.focus.value].slice(0, n);
        const offs = { 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 4, 5] }[n];
        store().update(dd => plan.forEach((cats, i) => {
          const ex = cats.flatMap((c, j) => FP.exercises.filter(e => e.cat === c).slice(j, j + 2).map(e => e.id));
          dd.plans.push({ id: 'p_' + u.uid(), date: u.addDays(ws, offs[i]), title: cats.map(c => FP.catById[c].name).join(' + '), exercises: ex, status: 'planned', notes: 'Generada con plantilla ' + focus[form.focus.value].toLowerCase() });
        }));
        u.toast(`${n} sesiones añadidas a la semana`); FP.app.render();
      }
    });
  }

  /* ---------- Historial de sesiones ---------- */
  V.sessions = root => {
    const d = store().data();
    const logs = d.logs.slice().sort((a, b) => b.date.localeCompare(a.date));
    const total = logs.reduce((s, l) => s + Number(l.duration), 0);
    root.innerHTML = `
      <div class="page-h"><div><h1>Sesiones realizadas</h1><p>${logs.length} sesiones · ${u.num(total)} minutos en total</p></div>
        <button class="btn dark" id="s-new">${u.icon('i-plus')} Registrar sesión</button></div>
      ${logs.length ? `<div class="panel scroll"><table class="roster stack"><thead><tr><th>Fecha</th><th>Sesión</th><th class="num">Duración</th><th class="num">RPE</th><th class="num">Carga</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>
        ${logs.map(l => `<tr><td style="white-space:nowrap">${esc(u.fmt(l.date, { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td><b>${esc(l.title)}</b>${l.notes ? `<div class="s" style="color:var(--muted);font-size:14px">${esc(l.notes)}</div>` : ''}</td>
          <td class="num">${l.duration} min</td><td class="num">${l.rpe}</td><td class="num">${u.num(S.load(l))} UA</td>
          <td><button class="btn sm line" data-del="${l.id}" aria-label="Eliminar registro del ${esc(u.fmt(l.date))}">${u.icon('i-trash')}</button></td></tr>`).join('')}
      </tbody></table></div>` : emptyBox('i-check', 'Todavía no has registrado ninguna sesión.', '<button class="btn sm dark" id="s-new2">Registrar la primera</button>')}`;
    u.$('#s-new', root).onclick = () => V.logSession();
    const n2 = u.$('#s-new2', root); if (n2) n2.onclick = () => V.logSession();
    u.$$('[data-del]', root).forEach(b => b.onclick = () => u.confirm('Eliminar registro', '¿Eliminar este registro? Se recalcularán tus estadísticas.', 'Eliminar', () => {
      store().update(dd => {
        dd.logs = dd.logs.filter(l => l.id !== b.dataset.del);
        dd.plans.forEach(p => { if (p.logId === b.dataset.del) { p.status = 'planned'; delete p.logId; } });
      });
      u.toast('Registro eliminado'); FP.app.render();
    }));
  };

  /* ---------- Objetivos ---------- */
  V.goals = root => {
    const d = store().data(), lim = store().limits().goals;
    root.innerHTML = `
      <div class="page-h"><div><h1>Objetivos y evolución</h1><p>Metas medibles con su historial de marcas.${lim !== Infinity ? ` Plan gratuito: hasta ${lim} objetivos.` : ''}</p></div>
        <button class="btn dark" id="g-new">${u.icon('i-plus')} Nuevo objetivo</button></div>
      ${d.goals.length ? `<div class="grid g2">${d.goals.map(g => {
        const r = S.goal(g);
        return `<section class="panel"><div class="row" style="justify-content:space-between;align-items:flex-start">
            <div><h3>${esc(g.title)}</h3><p class="sub" style="margin:0">De ${u.val(g.start)} a ${u.val(g.target)} ${esc(g.unit)}${g.deadline ? ' · antes del ' + esc(u.fmt(g.deadline, { day: 'numeric', month: 'long' })) : ''}</p></div>
            ${r.reached ? '<span class="badge lime">Conseguido</span>' : `<span class="badge">${Math.round(r.pct * 100)}%</span>`}</div>
          <div class="fig sm" data-goal="${g.id}" style="margin:12px 0"></div>
          <form class="row" data-entry="${g.id}" novalidate>
            <label class="sr" for="v-${g.id}">Nueva marca (${esc(g.unit)})</label>
            <input id="v-${g.id}" name="value" type="number" step="any" placeholder="Nueva marca (${esc(g.unit)})" style="flex:1 1 140px;width:auto">
            <button class="btn sm dark" type="submit">Añadir marca</button>
            <button class="btn sm line" type="button" data-delgoal="${g.id}" aria-label="Eliminar objetivo ${esc(g.title)}">${u.icon('i-trash')}</button>
          </form></section>`;
      }).join('')}</div>` : emptyBox('i-target', 'Crea un objetivo medible: un tiempo en sprint, un test de resistencia, tus toques seguidos…')}`;
    d.goals.forEach(g => {
      const r = S.goal(g);
      C.line(u.$(`[data-goal="${g.id}"]`, root), r.entries.map(e => ({ label: u.fmt(e.date), value: e.value })), { target: g.target, unit: g.unit, decimals: g.unit === 's' ? 2 : 0, label: 'Evolución de ' + g.title });
    });
    u.$('#g-new', root).onclick = () => {
      if (d.goals.length >= lim) return upsell(`El plan gratuito permite ${lim} objetivos activos.`);
      u.modal({
        title: 'Nuevo objetivo', submit: 'Crear objetivo',
        body: `<div class="form">
          <div class="field"><label for="ng-t">¿Qué quieres mejorar?</label><input id="ng-t" name="title" type="text" maxlength="60" placeholder="Ej.: Sprint de 30 m"><span class="err" data-err="title"></span></div>
          <div class="two"><div class="field"><label for="ng-u">Unidad</label><input id="ng-u" name="unit" type="text" maxlength="12" placeholder="s, m, kg, toques…"><span class="err" data-err="unit"></span></div>
            <div class="field"><label for="ng-d">Fecha límite</label><input id="ng-d" name="deadline" type="date" min="${u.today()}"></div></div>
          <div class="two"><div class="field"><label for="ng-s">Marca actual</label><input id="ng-s" name="start" type="number" step="any"><span class="err" data-err="start"></span></div>
            <div class="field"><label for="ng-g">Objetivo</label><input id="ng-g" name="target" type="number" step="any"><span class="err" data-err="target"></span></div></div>
          <label class="check"><input type="checkbox" name="lower"> <span>Un valor más bajo es mejor (por ejemplo, tiempos)</span></label></div>`,
        onSubmit: form => {
          u.clearErrors(form);
          const st = parseFloat(form.start.value), tg = parseFloat(form.target.value), lower = form.lower.checked;
          let ok = u.fieldError(form, 'title', form.title.value.trim() ? '' : 'Escribe un nombre.');
          ok = u.fieldError(form, 'unit', form.unit.value.trim() ? '' : 'Indica la unidad.') && ok;
          ok = u.fieldError(form, 'start', isFinite(st) ? '' : 'Introduce un número.') && ok;
          ok = u.fieldError(form, 'target', !isFinite(tg) ? 'Introduce un número.' : (lower ? tg < st : tg > st) ? '' : lower ? 'Debe ser menor que la marca actual.' : 'Debe ser mayor que la marca actual.') && ok;
          if (!ok) return false;
          store().update(dd => dd.goals.push({ id: 'g_' + u.uid(), title: form.title.value.trim(), unit: form.unit.value.trim(), start: st, target: tg, lowerBetter: lower, deadline: form.deadline.value || null, entries: [{ date: u.today(), value: st }] }));
          u.toast('Objetivo creado'); FP.app.render();
        }
      });
    };
    u.$$('[data-entry]', root).forEach(f => f.addEventListener('submit', e => {
      e.preventDefault();
      const v = parseFloat(f.value.value);
      if (!isFinite(v)) { f.value.setAttribute('aria-invalid', 'true'); f.value.focus(); return; }
      store().update(dd => dd.goals.find(g => g.id === f.dataset.entry).entries.push({ date: u.today(), value: v }));
      u.toast('Marca añadida'); FP.app.render();
    }));
    u.$$('[data-delgoal]', root).forEach(b => b.onclick = () => u.confirm('Eliminar objetivo', 'Se borrará el objetivo y su historial de marcas.', 'Eliminar', () => {
      store().update(dd => { dd.goals = dd.goals.filter(g => g.id !== b.dataset.delgoal); }); u.toast('Objetivo eliminado'); FP.app.render();
    }));
  };

  /* ---------- Panel de entrenador ---------- */
  let teamSel = null;
  V.team = root => {
    const us = store().user(), d = store().data(), lim = store().limits();
    if (us.role === 'jugador') {
      root.innerHTML = `<div class="page-h"><div><h1>Panel de entrenador</h1></div></div>
        ${emptyBox('i-users', 'Este panel está pensado para entrenadores y preparadores físicos. Cambia tu perfil para gestionar equipos y jugadores.', '<button class="btn sm dark" id="to-coach">Cambiar mi perfil a entrenador</button>')}`;
      u.$('#to-coach', root).onclick = () => { store().updateUser({ role: 'entrenador' }); u.toast('Perfil cambiado a entrenador'); FP.app.render(); };
      return;
    }
    const team = d.teams.find(t => t.id === teamSel) || d.teams[0];
    teamSel = team ? team.id : null;
    const head = `<div class="page-h"><div><h1>Mis equipos</h1><p>Organiza plantillas, planifica sesiones colectivas y sigue la asistencia y la valoración de cada jugador.</p></div>
      <div class="row">${d.teams.length > 1 ? `<label class="sr" for="t-sel">Equipo</label><select id="t-sel" style="width:auto">${d.teams.map(t => `<option value="${t.id}" ${t.id === teamSel ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>` : ''}
      <button class="btn ${team ? 'line' : 'dark'}" id="t-new">${u.icon('i-plus')} Nuevo equipo</button></div></div>`;
    if (!team) { root.innerHTML = head + emptyBox('i-users', 'Crea tu primer equipo para empezar a añadir jugadores.'); bindTeamHead(root, d, lim); return; }

    const done = team.sessions.filter(s => s.done).sort((a, b) => b.date.localeCompare(a.date));
    const upcoming = team.sessions.filter(s => !s.done).sort((a, b) => a.date.localeCompare(b.date));
    const pStats = team.players.map(p => {
      const att = done.filter(s => s.attendance[p.id]).length;
      const rs = done.map(s => s.ratings[p.id]).filter(Boolean);
      return { ...p, att, pct: done.length ? att / done.length : 0, avg: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null };
    });
    const teamAtt = pStats.length && done.length ? pStats.reduce((s, p) => s + p.pct, 0) / pStats.length : 0;
    const allR = pStats.filter(p => p.avg !== null);
    const lowAtt = pStats.filter(p => done.length >= 3 && p.pct < 0.7);

    root.innerHTML = head + `
      <div class="stack-sm">
      <section class="panel"><div class="row" style="justify-content:space-between"><h3 style="margin:0">${esc(team.name)} <span class="badge">${esc(team.category || 'Equipo')}</span></h3>
        <button class="btn sm line" id="t-del">${u.icon('i-trash')} Eliminar equipo</button></div>
        <div class="kpis" style="margin-top:16px">
          <div class="kpi"><div class="v">${team.players.length}</div><div class="l">Jugadores${lim.players !== Infinity ? ` (máx. ${lim.players} gratis)` : ''}</div></div>
          <div class="kpi"><div class="v">${done.length}</div><div class="l">Sesiones realizadas</div></div>
          <div class="kpi"><div class="v">${done.length ? Math.round(teamAtt * 100) : '–'}<small>%</small></div><div class="l">Asistencia media</div></div>
          <div class="kpi"><div class="v">${allR.length ? u.num(allR.reduce((s, p) => s + p.avg, 0) / allR.length, 1) : '–'}<small>/10</small></div><div class="l">Valoración media</div></div>
        </div>
        ${lowAtt.length ? `<p class="notice" style="margin:16px 0 0">Asistencia por debajo del 70 %: ${lowAtt.map(p => esc(p.name)).join(', ')}.</p>` : ''}
      </section>
      <div class="dash">
        <section class="panel"><h3>Plantilla</h3><p class="sub">Seguimiento individual: asistencia y valoración media del entrenador.</p>
          ${team.players.length ? `<div class="scroll"><table class="roster stack"><thead><tr><th class="num">Dorsal</th><th>Jugador</th><th>Posición</th><th class="num">Asistencia</th><th class="num">Valoración</th><th><span class="sr">Acciones</span></th></tr></thead><tbody>
          ${pStats.sort((a, b) => a.number - b.number).map(p => `<tr><td class="num">${esc(p.number)}</td><td><b>${esc(p.name)}</b></td><td>${esc(p.pos)}</td>
            <td class="num">${done.length ? Math.round(p.pct * 100) + ' %' : '–'}</td><td class="num">${p.avg !== null ? u.num(p.avg, 1) : '–'}</td>
            <td><button class="btn sm line" data-delp="${p.id}" aria-label="Quitar a ${esc(p.name)}">${u.icon('i-trash')}</button></td></tr>`).join('')}
          </tbody></table></div>` : '<p class="sub">Todavía no hay jugadores en este equipo.</p>'}
          <form class="row" id="p-add" style="margin-top:16px" novalidate>
            <label class="sr" for="pa-n">Nombre</label><input id="pa-n" name="name" type="text" placeholder="Nombre del jugador" maxlength="40" style="flex:2 1 160px;width:auto">
            <label class="sr" for="pa-p">Posición</label><select id="pa-p" name="pos" style="flex:1 1 140px;width:auto">${cfg.positions.map(p => `<option>${esc(p)}</option>`).join('')}</select>
            <label class="sr" for="pa-d">Dorsal</label><input id="pa-d" name="number" type="number" min="1" max="99" placeholder="Dorsal" style="flex:0 1 96px;width:auto">
            <button class="btn sm dark" type="submit">Añadir jugador</button>
          </form><p class="err" id="pa-err" role="alert"></p>
        </section>
        <section class="panel"><h3>Sesiones del equipo</h3><p class="sub">Planifica y pasa lista al terminar.</p>
          <button class="btn sm dark" id="ts-new" style="margin-bottom:14px">${u.icon('i-plus')} Planificar sesión de equipo</button>
          <ul class="list">${upcoming.slice(0, 4).map(s => `<li class="item"><div><div class="t">${esc(s.title)}</div><div class="s">${esc(u.fmtLong(s.date))} · ${minutesOf(s.exercises)} min</div></div>
            <button class="btn sm line" data-close-s="${s.id}">Pasar lista</button></li>`).join('')}
            ${done.slice(0, 4).map(s => `<li class="item"><div><div class="t">${esc(s.title)}</div><div class="s">${esc(u.fmt(s.date, { weekday: 'short', day: 'numeric', month: 'short' }))} · ${Object.values(s.attendance).filter(Boolean).length}/${team.players.length} asistentes</div></div>
            <button class="btn sm line" data-close-s="${s.id}">Editar lista</button></li>`).join('')}</ul>
          ${team.sessions.length ? '' : '<p class="sub">Sin sesiones todavía.</p>'}
        </section>
      </div>
      ${done.length ? `<section class="panel"><h3>Asistencia por sesión</h3><p class="sub">Jugadores presentes en las últimas sesiones.</p><div class="fig sm" id="ch-att"></div></section>` : ''}
      </div>`;

    if (done.length) C.bars(u.$('#ch-att', root), done.slice(0, 10).reverse().map((s, i, a) => ({ label: u.fmt(s.date, { day: 'numeric', month: 'numeric' }), value: Object.values(s.attendance).filter(Boolean).length, current: i === a.length - 1 })), { unit: 'jugadores', label: 'Asistencia por sesión' });
    bindTeamHead(root, d, lim);
    u.$('#t-del', root).onclick = () => u.confirm('Eliminar equipo', `Se eliminará "${team.name}" con sus jugadores y sesiones.`, 'Eliminar', () => {
      store().update(dd => { dd.teams = dd.teams.filter(t => t.id !== team.id); }); teamSel = null; u.toast('Equipo eliminado'); FP.app.render();
    });
    u.$('#p-add', root).addEventListener('submit', e => {
      e.preventDefault();
      const f = e.target, name = f.name.value.trim(), num = Number(f.number.value), err = u.$('#pa-err', root);
      if (team.players.length >= lim.players) return upsell(`El plan gratuito permite ${lim.players} jugadores por equipo.`);
      if (!name) { err.textContent = 'Escribe el nombre del jugador.'; f.name.focus(); return; }
      if (!(num >= 1 && num <= 99)) { err.textContent = 'El dorsal debe estar entre 1 y 99.'; f.number.focus(); return; }
      if (team.players.some(p => p.number === num)) { err.textContent = `El dorsal ${num} ya está asignado.`; f.number.focus(); return; }
      store().update(() => team.players.push({ id: 'pl_' + u.uid(), name, pos: f.pos.value, number: num }));
      u.toast(`${name} añadido a la plantilla`); FP.app.render();
    });
    u.$$('[data-delp]', root).forEach(b => b.onclick = () => u.confirm('Quitar jugador', 'Se quitará de la plantilla junto con sus datos de asistencia.', 'Quitar', () => {
      store().update(() => {
        team.players = team.players.filter(p => p.id !== b.dataset.delp);
        team.sessions.forEach(s => { delete s.attendance[b.dataset.delp]; delete s.ratings[b.dataset.delp]; });
      }); FP.app.render();
    }));
    u.$('#ts-new', root).onclick = () => u.modal({
      title: 'Sesión de equipo', submit: 'Planificar',
      body: `<div class="form"><div class="two">
        <div class="field"><label for="ts-t">Nombre</label><input id="ts-t" name="title" type="text" maxlength="60"><span class="err" data-err="title"></span></div>
        <div class="field"><label for="ts-d">Fecha</label><input id="ts-d" name="date" type="date" value="${u.today()}"></div></div>${pickerHTML()}<span class="err" data-err="ex"></span></div>`,
      onOpen: bindPicker,
      onSubmit: form => {
        u.clearErrors(form);
        const ids = u.$$('input[name=ex]:checked', form).map(i => i.value);
        let ok = u.fieldError(form, 'title', form.title.value.trim() ? '' : 'Escribe un nombre.');
        ok = u.fieldError(form, 'ex', ids.length ? '' : 'Selecciona al menos un ejercicio.') && ok;
        if (!ok || !form.date.value) return false;
        store().update(() => team.sessions.push({ id: 'ts_' + u.uid(), title: form.title.value.trim(), date: form.date.value, exercises: ids, attendance: {}, ratings: {}, done: false }));
        u.toast('Sesión de equipo planificada'); FP.app.render();
      }
    });
    u.$$('[data-close-s]', root).forEach(b => b.onclick = () => {
      const s = team.sessions.find(x => x.id === b.dataset.closeS);
      u.modal({
        title: 'Asistencia y valoración', submit: 'Guardar',
        body: `<p><b>${esc(s.title)}</b> · ${esc(u.fmtLong(s.date))}</p>
          ${team.players.length ? `<div class="scroll"><table class="roster"><thead><tr><th>Jugador</th><th>Asistió</th><th>Valoración (1–10)</th></tr></thead><tbody>
          ${team.players.map(p => `<tr><td>${esc(p.number)} · ${esc(p.name)}</td>
            <td><input type="checkbox" name="a_${p.id}" aria-label="Asistió ${esc(p.name)}" ${s.done ? (s.attendance[p.id] ? 'checked' : '') : 'checked'} style="width:22px;height:22px;accent-color:#14a24c"></td>
            <td><input type="number" name="r_${p.id}" min="1" max="10" value="${s.ratings[p.id] || ''}" aria-label="Valoración ${esc(p.name)}" style="width:90px"></td></tr>`).join('')}
          </tbody></table></div>` : '<p>Añade jugadores a la plantilla primero.</p>'}`,
        onSubmit: form => {
          store().update(() => {
            s.done = true; s.attendance = {}; s.ratings = {};
            team.players.forEach(p => {
              s.attendance[p.id] = form['a_' + p.id].checked;
              const r = Number(form['r_' + p.id].value);
              if (s.attendance[p.id] && r >= 1 && r <= 10) s.ratings[p.id] = Math.round(r);
            });
          });
          u.toast('Lista guardada'); FP.app.render();
        }
      });
    });
  };

  function bindTeamHead(root, d, lim) {
    const sel = u.$('#t-sel', root);
    if (sel) sel.onchange = () => { teamSel = sel.value; FP.app.render(); };
    u.$('#t-new', root).onclick = () => {
      if (d.teams.length >= lim.teams) return upsell(`El plan gratuito incluye ${lim.teams} equipo. Los planes para entrenadores y clubes permiten gestionar varios.`);
      u.modal({
        title: 'Nuevo equipo', submit: 'Crear equipo',
        body: `<div class="form"><div class="field"><label for="nt-n">Nombre del equipo</label><input id="nt-n" name="name" type="text" maxlength="40" placeholder="Ej.: Cadete B"><span class="err" data-err="name"></span></div>
          <div class="field"><label for="nt-c">Categoría</label><select id="nt-c" name="cat">${['Prebenjamín', 'Benjamín', 'Alevín', 'Infantil', 'Cadete', 'Juvenil', 'Sénior', 'Veteranos'].map(c => `<option>${c}</option>`).join('')}</select></div></div>`,
        onSubmit: form => {
          if (!u.fieldError(form, 'name', form.name.value.trim() ? '' : 'Escribe un nombre.')) return false;
          const id = 't_' + u.uid();
          store().update(dd => dd.teams.push({ id, name: form.name.value.trim(), category: form.cat.value, players: [], sessions: [] }));
          teamSel = id; u.toast('Equipo creado'); FP.app.render();
        }
      });
    };
  }

  /* ---------- Perfil ---------- */
  V.profile = root => {
    const us = store().user();
    const opt = (arr, sel) => arr.map(v => `<option ${v === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
    root.innerHTML = `
      <div class="page-h"><div><h1>Mi perfil</h1><p>${us.demo ? 'Cuenta de demostración' : esc(us.email)}</p></div></div>
      <div class="dash">
        <section class="panel"><h3>Datos deportivos</h3><p class="sub">Se usan para personalizar tu panel.</p>
          <form class="form" id="pf" novalidate>
            <div class="field"><label for="pf-n">Nombre</label><input id="pf-n" name="name" type="text" value="${esc(us.name)}" maxlength="60"><span class="err" data-err="name"></span></div>
            <div class="two"><div class="field"><label for="pf-r">Perfil</label><select id="pf-r" name="role">${Object.entries(cfg.roles).map(([k, v]) => `<option value="${k}" ${k === us.role ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
              <div class="field"><label for="pf-a">Edad</label><input id="pf-a" name="age" type="number" min="6" max="80" value="${esc(us.age || '')}"><span class="err" data-err="age"></span></div></div>
            <div class="two"><div class="field"><label for="pf-p">Posición</label><select id="pf-p" name="position">${opt(cfg.positions, us.position)}</select></div>
              <div class="field"><label for="pf-l">Nivel</label><select id="pf-l" name="level">${opt(cfg.levels, us.level)}</select></div></div>
            <button class="btn dark" type="submit">Guardar cambios</button>
          </form></section>
        <div class="stack-sm">
          <section class="panel"><h3>Plan actual</h3>
            <p>${store().isPremium() ? `<span class="badge pro">Premium</span> ${us.trial ? `prueba de demostración hasta el ${esc(u.fmt(us.premiumUntil, { day: 'numeric', month: 'long' }))}` : ''}` : '<span class="badge">Gratuito</span>'}</p>
            <a class="btn sm line" href="#suscripcion">Gestionar plan</a></section>
          ${us.demo ? `<section class="panel"><h3>Datos de demostración</h3><p class="sub">Esta cuenta contiene datos de ejemplo generados automáticamente.</p><button class="btn sm line" id="pf-reset">Restablecer datos de ejemplo</button></section>` : `
          <section class="panel"><h3>Cambiar contraseña</h3>
            <form class="form" id="pw" novalidate>
              <div class="field"><label for="pw-c">Contraseña actual</label><input id="pw-c" name="cur" type="password" autocomplete="current-password"><span class="err" data-err="cur"></span></div>
              <div class="field"><label for="pw-n">Nueva contraseña</label><input id="pw-n" name="next" type="password" autocomplete="new-password"><span class="err" data-err="next"></span></div>
              <button class="btn sm dark" type="submit">Actualizar contraseña</button></form></section>`}
          <section class="panel"><h3>Tus datos</h3><p class="sub">Copia una exportación completa en formato JSON o elimina tu cuenta.</p>
            <div class="row"><button class="btn sm line" id="pf-exp">Copiar mis datos</button><button class="btn sm danger" id="pf-del">Eliminar cuenta</button></div></section>
        </div></div>`;
    u.$('#pf', root).addEventListener('submit', e => {
      e.preventDefault(); const f = e.target; u.clearErrors(f);
      let ok = u.fieldError(f, 'name', f.name.value.trim().length >= 2 ? '' : 'Escribe tu nombre.');
      ok = u.fieldError(f, 'age', !f.age.value || (f.age.value >= 6 && f.age.value <= 80) ? '' : 'Edad entre 6 y 80.') && ok;
      if (!ok) return;
      store().updateUser({ name: f.name.value.trim(), role: f.role.value, age: f.age.value ? Number(f.age.value) : null, position: f.position.value, level: f.level.value });
      u.toast('Perfil actualizado'); FP.app.render();
    });
    const pw = u.$('#pw', root);
    if (pw) pw.addEventListener('submit', async e => {
      e.preventDefault(); u.clearErrors(pw);
      const n = pw.next.value;
      if (!u.fieldError(pw, 'next', n.length >= 8 && /[a-zA-Z]/.test(n) && /\d/.test(n) ? '' : 'Mínimo 8 caracteres con letras y números.')) return;
      try { await store().changePassword(pw.cur.value, n); pw.reset(); u.toast('Contraseña actualizada'); }
      catch (err) { u.fieldError(pw, 'cur', err.message); }
    });
    const rs = u.$('#pf-reset', root);
    if (rs) rs.onclick = () => { store().loginDemo(us.role === 'entrenador' ? 'entrenador' : 'jugador', true); u.toast('Datos de ejemplo restablecidos'); FP.app.render(); };
    u.$('#pf-exp', root).onclick = async () => {
      try { await navigator.clipboard.writeText(store().exportJSON()); u.toast('Datos copiados al portapapeles'); }
      catch (e) { u.modal({ title: 'Tus datos', body: `<textarea readonly style="min-height:260px;font:13px monospace" aria-label="Datos exportados">${esc(store().exportJSON())}</textarea>`, cancel: 'Cerrar' }); }
    };
    u.$('#pf-del', root).onclick = () => u.confirm('Eliminar cuenta', 'Se eliminarán tu perfil, planificación, registros, objetivos y equipos de este navegador. Esta acción no se puede deshacer.', 'Eliminar definitivamente', () => {
      store().deleteAccount(); u.toast('Cuenta eliminada'); go('inicio');
    });
  };

  /* ---------- Planes y suscripción ---------- */
  V.subscription = root => {
    const prem = store().isPremium(), us = store().user();
    root.innerHTML = `
      <div class="page-h"><div><h1>Planes</h1><p>Tu plan: <b>${prem ? 'Premium' : 'Gratuito'}</b>${prem && us.trial ? ` (prueba de demostración hasta el ${esc(u.fmt(us.premiumUntil, { day: 'numeric', month: 'long' }))})` : ''}</p></div></div>
      <p class="notice" style="margin-bottom:24px">Los pagos todavía no están integrados. Puedes activar Premium en modo prueba durante ${cfg.trialDays} días para conocer sus funciones; no se realiza ningún cargo ni se solicitan datos bancarios.</p>
      ${FP.landing.plansHTML({ inApp: true, prem })}`;
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-plan]'); if (!b) return;
      if (b.dataset.plan === 'trial') { store().activateTrial(); u.toast(`Premium activado en modo prueba durante ${cfg.trialDays} días`); go('panel'); }
      if (b.dataset.plan === 'end') u.confirm('Volver al plan gratuito', 'Perderás acceso a estadísticas avanzadas y plantillas. Tus datos se conservan.', 'Volver a gratuito', () => { store().endPremium(); u.toast('Has vuelto al plan gratuito'); FP.app.render(); });
    });
  };

  /* ---------- Textos legales ---------- */
  V.legal = (root, which) => {
    const priv = which === 'privacidad';
    root.innerHTML = `<article class="doc">
      <h1>${priv ? 'Política de privacidad' : 'Condiciones de uso'}</h1>
      <p class="notice">Borrador para la versión inicial. Antes del lanzamiento comercial debe revisarlo un asesor legal e incluir los datos del responsable del tratamiento.</p>
      ${priv ? `
      <h2>Qué datos tratamos</h2><p>Nombre, correo electrónico, perfil deportivo (rol, posición, edad y nivel), sesiones planificadas y realizadas, esfuerzo percibido, objetivos, marcas y, en el caso de entrenadores, nombres, posiciones, dorsales, asistencia y valoraciones de sus jugadores.</p>
      <h2>Dónde se guardan</h2><p>En esta versión inicial todos los datos se almacenan únicamente en el almacenamiento local de tu navegador. No se envían a ningún servidor de Football Performance ni a terceros. Si borras los datos del navegador, se eliminan.</p>
      <h2>Contraseñas</h2><p>La contraseña nunca se guarda en claro: se almacena una derivación PBKDF2-SHA256 con sal aleatoria.</p>
      <h2>Menores de edad</h2><p>Los menores de 14 años deben usar la plataforma con el consentimiento y la supervisión de sus padres o tutores. Los entrenadores solo deben registrar datos de sus jugadores con autorización del club o de las familias.</p>
      <h2>Tus derechos</h2><p>Desde <a class="link" href="#perfil">Mi perfil</a> puedes consultar, copiar y eliminar todos tus datos en cualquier momento.</p>
      <h2>Formulario de contacto</h2><p>Los mensajes del formulario se guardan en este navegador hasta que se conecte el servicio de correo de la plataforma.</p>`
      : `
      <h2>Objeto</h2><p>Football Performance ofrece herramientas para planificar entrenamientos de fútbol, registrar sesiones y seguir la evolución deportiva de jugadores y equipos.</p>
      <h2>Cuentas</h2><p>Eres responsable de la veracidad de los datos introducidos y de custodiar tu contraseña. En esta versión, la cuenta existe solo en el navegador donde se creó.</p>
      <h2>Uso responsable</h2><p>Los ejercicios y métricas son orientativos y no sustituyen la valoración de un médico, fisioterapeuta o preparador físico cualificado. Ante dolor o lesión, detén la actividad y consulta a un profesional.</p>
      <h2>Planes</h2><p>El plan gratuito incluye las funciones básicas. Premium y los planes para entrenadores y clubes ampliarán límites y funciones. Actualmente no se realizan cobros: Premium solo puede probarse en modo demostración.</p>
      <h2>Datos de demostración</h2><p>Las cuentas demo, gráficos de ejemplo y opiniones de ejemplo de la página principal son ilustrativos y no representan a usuarios reales.</p>`}
      <p style="margin-top:32px"><a class="btn line" href="#inicio">Volver al inicio</a></p></article>`;
  };
})();
