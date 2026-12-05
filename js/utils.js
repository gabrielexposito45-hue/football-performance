/* Utilidades: fechas locales, escape de HTML, diálogo y avisos. */
window.FP = window.FP || {};
(() => {
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

  const u = FP.u = {
    ymd, parse,
    today: () => ymd(new Date()),
    addDays: (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); },
    weekStart: s => { const d = parse(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return ymd(d); },
    diffDays: (a, b) => Math.round((parse(a) - parse(b)) / 864e5),
    fmt: (s, o) => parse(s).toLocaleDateString('es-ES', o || { day: 'numeric', month: 'short' }),
    fmtLong: s => parse(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
    num: (n, d = 0) => Number(n).toLocaleString('es-ES', { maximumFractionDigits: d, minimumFractionDigits: d }),
    val: v => Number(v).toLocaleString('es-ES', { maximumFractionDigits: 2 }),
    esc: v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    uid: () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4),
    $: (s, r = document) => r.querySelector(s),
    $$: (s, r = document) => [...r.querySelectorAll(s)],
    icon: (id, cls = '') => `<svg class="ico ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`,
    initials: name => String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase(),
    levelBars: lvl => `<span class="lvl" aria-label="Dificultad ${FP.levelsEx[lvl]}">${[0, 1, 2].map(i => `<i class="${i <= lvl ? 'on' : ''}"></i>`).join('')}</span>`
  };

  /* Aviso breve accesible */
  let tt;
  u.toast = msg => {
    const t = u.$('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(tt);
    tt = setTimeout(() => t.classList.remove('show'), 3200);
  };

  /* Diálogo modal reutilizable.
     opts: { title, body (HTML), submit (texto), onSubmit(form) -> false para mantener abierto, onOpen(dlg) } */
  u.modal = opts => {
    const dlg = u.$('#modal');
    dlg.innerHTML = `
      <form method="dialog" class="dlg-form" novalidate>
        <div class="dlg-h"><h2 id="dlg-title">${u.esc(opts.title)}</h2>
          <button type="button" class="btn icon line" data-close aria-label="Cerrar">${u.icon('i-x')}</button></div>
        <div class="dlg-b">${opts.body}</div>
        <div class="dlg-f">
          <button type="button" class="btn line" data-close>${opts.cancel || 'Cancelar'}</button>
          ${opts.submit ? `<button type="submit" class="btn ${opts.danger ? 'danger' : 'dark'}">${u.esc(opts.submit)}</button>` : ''}
        </div>
      </form>`;
    dlg.setAttribute('aria-labelledby', 'dlg-title');
    const form = u.$('form', dlg);
    u.$$('[data-close]', dlg).forEach(b => b.addEventListener('click', () => dlg.close()));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!opts.onSubmit) return dlg.close();
      const keep = await opts.onSubmit(form);
      if (keep !== false) dlg.close();
    });
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    if (opts.onOpen) opts.onOpen(dlg);
    const first = u.$('input,select,textarea', u.$('.dlg-b', dlg));
    if (first) first.focus();
    return dlg;
  };
  u.confirm = (title, text, label, fn) => u.modal({ title, body: `<p>${u.esc(text)}</p>`, submit: label, danger: true, onSubmit: fn });

  /* Muestra errores de validación junto a cada campo */
  u.fieldError = (form, name, msg) => {
    const input = form.elements[name];
    const box = u.$(`[data-err="${name}"]`, form);
    if (input && input.setAttribute) input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (box) box.textContent = msg || '';
    return !msg;
  };
  u.clearErrors = form => {
    u.$$('[data-err]', form).forEach(b => b.textContent = '');
    u.$$('[aria-invalid]', form).forEach(i => i.setAttribute('aria-invalid', 'false'));
  };
  u.validEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
})();
