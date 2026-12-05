/* Generador de DATOS DE DEMOSTRACIÓN. Nada de esto procede de usuarios reales.
   Se genera relativo a la fecha de hoy para que la demo siempre parezca "en uso". */
window.FP = window.FP || {};
(() => {
  const u = FP.u;
  const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

  const TEMPLATES = [
    { title: 'Técnica y velocidad',        ex: ['ex17', 'ex01', 'ex05', 'ex06', 'ex03'] },
    { title: 'Fuerza y prevención',        ex: ['ex17', 'ex09', 'ex11', 'ex10', 'ex12'] },
    { title: 'Resistencia con balón',      ex: ['ex13', 'ex15', 'ex14'] },
    { title: 'Táctica y juego reducido',   ex: ['ex21', 'ex24', 'ex16'] },
    { title: 'Coordinación y finalización', ex: ['ex19', 'ex20', 'ex18', 'ex04'] }
  ];
  const DAYS = [0, 1, 3, 5]; // lunes, martes, jueves, sábado
  const minutesOf = ids => ids.reduce((s, id) => s + (FP.exById[id]?.min || 0), 0);

  function playerData() {
    const r = rng(20261);
    const today = u.today(), ws = u.weekStart(today);
    const logs = [], plans = [];
    let t = 0;
    for (let w = -7; w <= 1; w++) {
      const base = u.addDays(ws, w * 7);
      DAYS.forEach(off => {
        const date = u.addDays(base, off);
        const tpl = TEMPLATES[t++ % TEMPLATES.length];
        if (date < today) {
          if (r() < 0.1) return; // alguna sesión saltada
          const id = 'l_' + u.uid();
          const duration = minutesOf(tpl.ex) + Math.round(r() * 15 - 5);
          const rpe = Math.min(9, Math.max(4, Math.round(5 + (w + 7) * 0.18 + r() * 2.2)));
          logs.push({ id, date, title: tpl.title, duration, rpe, exercises: tpl.ex.slice(), notes: '' });
          if (w === 0) plans.push({ id: 'p_' + u.uid(), date, title: tpl.title, exercises: tpl.ex.slice(), status: 'done', logId: id });
        } else if (w >= 0) {
          plans.push({ id: 'p_' + u.uid(), date, title: tpl.title, exercises: tpl.ex.slice(), status: 'planned' });
        }
      });
    }
    const series = (vals, step) => vals.map((value, i) => ({ date: u.addDays(today, -step * (vals.length - 1 - i) - 1), value }));
    const goals = [
      { id: 'g1', title: 'Bajar mi tiempo en 30 m', unit: 's', lowerBetter: true, start: 4.62, target: 4.30, deadline: u.addDays(today, 60), entries: series([4.62, 4.58, 4.55, 4.51, 4.49, 4.44], 9) },
      { id: 'g2', title: 'Test Yo-Yo IR1', unit: 'm', lowerBetter: false, start: 1320, target: 1760, deadline: u.addDays(today, 75), entries: series([1320, 1400, 1480, 1520], 14) },
      { id: 'g3', title: 'Toques seguidos sin caída', unit: 'toques', lowerBetter: false, start: 48, target: 150, deadline: u.addDays(today, 45), entries: series([48, 62, 80, 95, 104], 10) }
    ];
    return { plans, logs, goals, teams: [] };
  }

  const NAMES = [['Álex M.', 'Portero', 1], ['Hugo R.', 'Lateral', 2], ['Iker S.', 'Defensa central', 4], ['Marc T.', 'Defensa central', 5],
    ['Leo G.', 'Lateral', 3], ['Pablo D.', 'Mediocentro', 6], ['Dani F.', 'Interior', 8], ['Unai L.', 'Interior', 10],
    ['Adri P.', 'Extremo', 7], ['Nico V.', 'Extremo', 11], ['Bruno C.', 'Delantero', 9], ['Mario B.', 'Mediocentro', 16],
    ['Saúl E.', 'Delantero', 19], ['Rubén O.', 'Portero', 13], ['Jorge N.', 'Lateral', 15]];

  function coachData() {
    const r = rng(777);
    const today = u.today(), ws = u.weekStart(today);
    const players = NAMES.map(([name, pos, number]) => ({ id: 'pl_' + u.uid(), name, pos, number }));
    const sessions = [];
    const titles = ['Rondos y salida de balón', 'Físico integrado 4v4', 'Táctica: presión tras pérdida', 'Transiciones 3v2'];
    const exs = [['ex21', 'ex22', 'ex12'], ['ex17', 'ex16', 'ex14'], ['ex21', 'ex23', 'ex06'], ['ex05', 'ex24', 'ex03']];
    let k = 0;
    for (let w = -4; w <= 1; w++) {
      [0, 2, 4].forEach(off => {
        const date = u.addDays(u.addDays(ws, w * 7), off);
        const i = k++ % titles.length;
        const s = { id: 'ts_' + u.uid(), date, title: titles[i], exercises: exs[i].slice(), attendance: {}, ratings: {}, done: date < today };
        if (s.done) players.forEach((p, pi) => {
          const att = r() < (pi === 12 ? 0.55 : 0.9);
          s.attendance[p.id] = att;
          if (att) s.ratings[p.id] = Math.round(5 + r() * 4);
        });
        sessions.push(s);
      });
    }
    const team = { id: 't_' + u.uid(), name: 'Juvenil A', category: 'Juvenil', players, sessions };
    const d = playerData();
    d.teams = [team];
    return d;
  }

  FP.demo = {
    build: role => role === 'entrenador' ? coachData() : playerData(),
    preview: () => playerData(),
    team: () => coachData().teams[0],
    templates: TEMPLATES
  };
})();
