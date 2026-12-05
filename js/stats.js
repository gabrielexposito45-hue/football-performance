/* Cálculos de rendimiento. Carga interna = minutos × RPE (unidades arbitrarias, UA),
   método sRPE de Foster, habitual en preparación física. */
window.FP = window.FP || {};
(() => {
  const u = FP.u;
  const S = FP.stats = {
    load: l => (Number(l.duration) || 0) * (Number(l.rpe) || 0),

    inLastDays(logs, days, ref = u.today()) {
      return logs.filter(l => { const d = u.diffDays(ref, l.date); return d >= 0 && d < days; });
    },

    weekly(logs, weeks = 8, ref = u.today()) {
      const ws = u.weekStart(ref);
      const out = [];
      for (let i = weeks - 1; i >= 0; i--) {
        const start = u.addDays(ws, -7 * i), end = u.addDays(start, 6);
        const ls = logs.filter(l => l.date >= start && l.date <= end);
        const minutes = ls.reduce((s, l) => s + (Number(l.duration) || 0), 0);
        out.push({
          start, label: u.fmt(start, { day: 'numeric', month: 'numeric' }), current: i === 0,
          sessions: ls.length, minutes, load: ls.reduce((s, l) => s + S.load(l), 0),
          rpe: ls.length ? ls.reduce((s, l) => s + Number(l.rpe), 0) / ls.length : null
        });
      }
      return out;
    },

    /* Minutos por categoría según los ejercicios incluidos en cada sesión */
    byCategory(logs) {
      const m = Object.fromEntries(FP.categories.map(c => [c.id, 0]));
      logs.forEach(l => {
        const exs = (l.exercises || []).map(id => FP.exById[id]).filter(Boolean);
        const total = exs.reduce((s, e) => s + e.min, 0) || 1;
        exs.forEach(e => { m[e.cat] += Math.round(e.min / total * (Number(l.duration) || 0)); });
      });
      return FP.categories.map(c => ({ ...c, minutes: m[c.id] }));
    },

    /* Ratio carga aguda (7 días) / crónica (media semanal de 28 días) */
    acwr(logs, ref = u.today()) {
      const acute = S.inLastDays(logs, 7, ref).reduce((s, l) => s + S.load(l), 0);
      const chronic = S.inLastDays(logs, 28, ref).reduce((s, l) => s + S.load(l), 0) / 4;
      const ratio = chronic ? acute / chronic : null;
      let zone = 'Sin datos suficientes', tone = '';
      if (ratio !== null) {
        if (ratio < 0.8) { zone = 'Carga baja: puedes aumentar de forma progresiva'; tone = 'warn'; }
        else if (ratio <= 1.3) { zone = 'Zona óptima de progresión'; tone = 'lime'; }
        else if (ratio <= 1.5) { zone = 'Precaución: subida rápida de carga'; tone = 'warn'; }
        else { zone = 'Riesgo elevado: reduce la carga'; tone = 'warn'; }
      }
      return { acute, chronic, ratio, zone, tone };
    },

    goal(g) {
      const entries = (g.entries || []).slice().sort((a, b) => a.date.localeCompare(b.date));
      const current = entries.length ? entries[entries.length - 1].value : g.start;
      const span = g.lowerBetter ? g.start - g.target : g.target - g.start;
      const done = g.lowerBetter ? g.start - current : current - g.start;
      const pct = span ? Math.max(0, Math.min(1, done / span)) : 0;
      return { entries, current, pct, reached: pct >= 1 };
    }
  };
})();
