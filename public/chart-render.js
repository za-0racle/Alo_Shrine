// Charts are drawn from validated data; the accompanying table remains accessible.
for (const figure of document.querySelectorAll('figure[data-chart]')) {
  try {
    const chart = JSON.parse(figure.dataset.chart), points = chart.data;
    if (!Array.isArray(points) || !points.length || points.length > 50 || points.some(p => !Number.isFinite(p.value))) continue;
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 500 220'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `${chart.title}. Data is available in the following table.`); svg.style.width = '100%'; svg.style.maxHeight = '240px';
    const shape = (tag, attrs) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); svg.append(e); return e; };
    if (chart.type === 'pie') {
      const total = points.reduce((sum, p) => sum + p.value, 0); if (total <= 0 || points.some(p => p.value < 0)) continue;
      let angle = -Math.PI / 2;
      for (const [i, p] of points.entries()) {
        const part = p.value / total; if (!part) continue;
        const end = angle + part * Math.PI * 2;
        if (part >= .999999) shape('circle', { cx: 250, cy: 110, r: 90, fill: `hsl(${35 + i * 47} 55% 52%)` });
        else shape('path', { d: `M 250 110 L ${250 + 90 * Math.cos(angle)} ${110 + 90 * Math.sin(angle)} A 90 90 0 ${part > .5 ? 1 : 0} 1 ${250 + 90 * Math.cos(end)} ${110 + 90 * Math.sin(end)} Z`, fill: `hsl(${35 + i * 47} 55% 52%)` });
        angle = end;
      }
    } else {
      const min = Math.min(0, ...points.map(p => p.value)), max = Math.max(0, ...points.map(p => p.value)), scale = max - min || 1;
      const y = value => 200 - 180 * (value - min) / scale, zero = y(0);
      const xs = points.map(p => Number(p.label)), xmin = Math.min(...xs), xmax = Math.max(...xs);
      const x = i => chart.type === 'scatter' && Number.isFinite(xmin) && Number.isFinite(xmax) ? 25 + (xmax === xmin ? .5 : (xs[i] - xmin) / (xmax - xmin)) * 450 : 25 + (i + .5) * 450 / points.length;
      shape('line', { x1: 20, y1: zero, x2: 480, y2: zero, stroke: '#a5a7a3' });
      if (chart.type === 'bar') points.forEach((p, i) => shape('rect', { x: x(i) - Math.min(20, 200 / points.length), y: Math.min(zero, y(p.value)), width: Math.min(40, 400 / points.length), height: Math.max(1, Math.abs(zero - y(p.value))), fill: '#d2aa62' }));
      if (chart.type === 'line') shape('polyline', { points: points.map((p, i) => `${x(i)},${y(p.value)}`).join(' '), fill: 'none', stroke: '#d2aa62', 'stroke-width': 3 });
      if (chart.type === 'line' || chart.type === 'scatter') points.forEach((p, i) => shape('circle', { cx: x(i), cy: y(p.value), r: 4, fill: '#d2aa62' }));
    }
    figure.insertBefore(svg, figure.querySelector('table'));
  } catch { /* The data table remains available. */ }
}
