/* Gráficos SVG ligeros, dibujados al tamaño real de su contenedor. Sin librerías externas. */
window.FP = window.FP || {};
(() => {
  const u = FP.u;
  let observers = [];

  const nice = max => {
    if (max <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(max)));
    const n = max / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
  };

  function mount(el, draw) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('role', 'img');
    el.innerHTML = '';
    el.appendChild(svg);
    const run = () => { const W = el.clientWidth, H = el.clientHeight; if (W && H) svg.innerHTML = draw(W, H); };
    const ro = new ResizeObserver(run);
    ro.observe(el);
    observers.push(ro);
    run();
    return svg;
  }

  FP.charts = {
    reset() { observers.forEach(o => o.disconnect()); observers = []; },

    /* Barras verticales. data: [{label, value, current}] */
    bars(el, data, opt = {}) {
      const svg = mount(el, (W, H) => {
        const m = { l: 44, r: 8, t: 26, b: 30 };
        const iw = W - m.l - m.r, ih = H - m.t - m.b;
        const max = nice(Math.max(...data.map(d => d.value), 1));
        const step = iw / data.length, bw = Math.min(46, step * 0.62);
        const small = W < 520;
        let s = '';
        for (let i = 0; i <= 4; i++) {
          const v = max * i / 4, y = m.t + ih - ih * i / 4;
          s += `<line class="gridl" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/>`;
          if (!small || i % 2 === 0) s += `<text class="ax" x="${m.l - 8}" y="${y + 4}" text-anchor="end">${u.num(v)}</text>`;
        }
        data.forEach((d, i) => {
          const h = ih * d.value / max, x = m.l + step * i + (step - bw) / 2, y = m.t + ih - h;
          const fill = d.current ? (opt.accent || '#14a24c') : (opt.color || '#1a5a3a');
          s += `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(h, 1)}" rx="4" fill="${fill}" opacity="${d.current ? 1 : .85}"><title>${u.esc(d.label)}: ${u.num(d.value)} ${u.esc(opt.unit || '')}</title></rect>`;
          if (!small || d.current || i % 2 === data.length % 2) s += `<text class="val halo" x="${x + bw / 2}" y="${y - 7}" text-anchor="middle">${u.num(d.value)}</text>`;
          if (!small || i % 2 === (data.length - 1) % 2) s += `<text class="ax" x="${x + bw / 2}" y="${H - 8}" text-anchor="middle">${u.esc(d.label)}</text>`;
        });
        return s;
      });
      svg.setAttribute('aria-label', opt.label || 'Gráfico de barras');
    },

    /* Línea con área. points: [{label, value}]; opt.target dibuja línea de objetivo */
    line(el, points, opt = {}) {
      const svg = mount(el, (W, H) => {
        if (!points.length) return `<text class="ax" x="${W / 2}" y="${H / 2}" text-anchor="middle">Aún no hay registros</text>`;
        const m = { l: 46, r: 16, t: 22, b: 28 };
        const iw = W - m.l - m.r, ih = H - m.t - m.b;
        const vals = points.map(p => p.value).concat(opt.target != null ? [opt.target] : []);
        let lo = Math.min(...vals), hi = Math.max(...vals);
        const pad = (hi - lo) * 0.15 || Math.abs(hi) * 0.1 || 1;
        lo -= pad; hi += pad;
        if (opt.zero) lo = Math.min(0, lo);
        const X = i => m.l + (points.length === 1 ? iw / 2 : iw * i / (points.length - 1));
        const Y = v => m.t + ih - ih * (v - lo) / (hi - lo);
        const col = opt.color || '#14a24c';
        const gid = 'g' + Math.random().toString(36).slice(2, 7);
        let s = `<defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".28"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></linearGradient></defs>`;
        for (let i = 0; i <= 3; i++) {
          const v = lo + (hi - lo) * i / 3, y = Y(v);
          s += `<line class="gridl" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/><text class="ax" x="${m.l - 8}" y="${y + 4}" text-anchor="end">${u.num(v, opt.decimals || 0)}</text>`;
        }
        if (opt.target != null) {
          const y = Y(opt.target);
          s += `<line x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}" stroke="#0b1510" stroke-dasharray="5 5" stroke-width="1.5"/><text class="ax halo" x="${W - m.r}" y="${y - 6}" text-anchor="end">Objetivo ${u.num(opt.target, opt.decimals || 0)}</text>`;
        }
        const pts = points.map((p, i) => [X(i), Y(p.value)]);
        const path = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
        if (pts.length > 1) s += `<path d="${path} L${pts[pts.length - 1][0]} ${m.t + ih} L${pts[0][0]} ${m.t + ih} Z" fill="url(#${gid})"/>`;
        s += `<path d="${path}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
        const small = W < 520;
        pts.forEach((p, i) => {
          const last = i === pts.length - 1;
          s += `<circle cx="${p[0]}" cy="${p[1]}" r="${last ? 6 : 4}" fill="${last ? col : '#fff'}" stroke="${col}" stroke-width="2.5"><title>${u.esc(points[i].label)}: ${u.num(points[i].value, opt.decimals || 0)}</title></circle>`;
          if (!small || i % 2 === (pts.length - 1) % 2) s += `<text class="ax" x="${p[0]}" y="${H - 8}" text-anchor="${i === 0 && pts.length > 1 ? 'start' : last && pts.length > 1 ? 'end' : 'middle'}">${u.esc(points[i].label)}</text>`;
        });
        const lp = pts[pts.length - 1];
        s += `<text class="val halo" x="${lp[0] - 10}" y="${lp[1] - 12}" text-anchor="end">${u.num(points[points.length - 1].value, opt.decimals || 0)} ${u.esc(opt.unit || '')}</text>`;
        return s;
      });
      svg.setAttribute('aria-label', opt.label || 'Gráfico de evolución');
    },

    /* Barras horizontales en HTML */
    hbars(rows, unit = 'min') {
      const max = Math.max(...rows.map(r => r.value), 1);
      return `<div class="hbars">${rows.map(r => `
        <div class="hbar"><span>${u.esc(r.label)}</span>
          <span class="tr"><i style="width:${(r.value / max * 100).toFixed(1)}%;background:${r.color || '#14a24c'}"></i></span>
          <span class="n">${u.num(r.value)} ${u.esc(unit)}</span></div>`).join('')}</div>`;
    }
  };
})();
