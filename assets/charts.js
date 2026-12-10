/* Gráficas SVG sin dependencias (línea, área apilada, barras) y pestañas accesibles.
   Colores desde variables CSS del sitio. Cada gráfica trae etiqueta accesible y <title> por dato. */
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', W = 640, H = 300;
  var COLORS = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)'];
  function s(tag, attrs, kids) {
    var e = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (c) { e.appendChild(c); });
    return e;
  }
  function nice(max) {
    if (!(max > 0)) return { max: 1, step: 0.25 };
    var p = Math.pow(10, Math.floor(Math.log10(max))), f = max / p, n = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
    var top = n * p; return { max: top, step: top / 4 };
  }
  function compact(v) {
    var a = Math.abs(v);
    if (a >= 1e6) return '$' + (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + ' M';
    if (a >= 1e3) return '$' + (v / 1e3).toFixed(a >= 1e4 ? 0 : 1).replace(/\.0$/, '') + ' mil';
    return '$' + Math.round(v);
  }
  function frame(host, label) {
    host.textContent = '';
    var svg = s('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'ptz-ch', role: 'img', 'aria-label': label });
    host.appendChild(svg); return svg;
  }
  function legend(host, items) {
    var ul = document.createElement('ul'); ul.className = 'ptz-lg';
    items.forEach(function (it) {
      var li = document.createElement('li'), sw = document.createElement('span'); sw.className = 'sw'; sw.style.background = it.color;
      if (it.dash) sw.style.background = 'repeating-linear-gradient(90deg,' + it.color + ' 0 5px,transparent 5px 8px)';
      li.appendChild(sw); li.appendChild(document.createTextNode(it.name)); ul.appendChild(li);
    });
    host.appendChild(ul);
  }
  function axes(svg, L, R, T, B, top, step, fmt) {
    for (var v = 0; v <= top + 1e-9; v += step) {
      var y = T + (H - T - B) * (1 - v / top);
      svg.appendChild(s('line', { x1: L, x2: W - R, y1: y, y2: y, class: 'g' }));
      svg.appendChild(s('text', { x: L - 8, y: y + 4, class: 'tk', 'text-anchor': 'end', text: fmt(v) }));
    }
  }
  function xlabels(svg, labels, xs, B) {
    var every = Math.max(1, Math.ceil(labels.length / 8));
    labels.forEach(function (l, i) { if (i % every === 0 || i === labels.length - 1) svg.appendChild(s('text', { x: xs[i], y: H - B + 18, class: 'tk', 'text-anchor': 'middle', text: l })); });
  }
  /* o: {labels, series:[{name, values, dash}], fmt, axisFmt, label, xTitle} */
  function line(host, o) {
    var L = 58, R = 16, T = 14, B = 32, n = o.labels.length, fmt = o.fmt || compact, af = o.axisFmt || compact;
    var max = 0; o.series.forEach(function (se) { se.values.forEach(function (v) { if (v > max) max = v; }); });
    var nc = nice(max), svg = frame(host, o.label);
    axes(svg, L, R, T, B, nc.max, nc.step, af);
    var xs = o.labels.map(function (_, i) { return L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1)); });
    function y(v) { return T + (H - T - B) * (1 - v / nc.max); }
    xlabels(svg, o.labels, xs, B);
    o.series.forEach(function (se, k) {
      var d = se.values.map(function (v, i) { return (i ? 'L' : 'M') + xs[i].toFixed(1) + ' ' + y(v).toFixed(1); }).join('');
      svg.appendChild(s('path', { d: d, fill: 'none', stroke: COLORS[k % 4], 'stroke-width': se.dash ? 2 : 2.6, 'stroke-dasharray': se.dash ? '6 5' : 'none', 'stroke-linejoin': 'round' }));
      if (!se.dash) se.values.forEach(function (v, i) {
        if (n > 14 && i !== n - 1) return;
        svg.appendChild(s('circle', { cx: xs[i], cy: y(v), r: 3.4, fill: COLORS[k % 4] }, [s('title', { text: se.name + ', ' + o.labels[i] + ': ' + fmt(v) })]));
      });
    });
    legend(host, o.series.map(function (se, k) { return { name: se.name, color: COLORS[k % 4], dash: se.dash }; }));
  }
  /* área apilada: series en orden de abajo hacia arriba */
  function area(host, o) {
    var L = 58, R = 16, T = 14, B = 32, n = o.labels.length, fmt = o.fmt || compact, af = o.axisFmt || compact;
    var tot = o.labels.map(function (_, i) { return o.series.reduce(function (a, se) { return a + se.values[i]; }, 0); });
    var nc = nice(Math.max.apply(null, tot)), svg = frame(host, o.label);
    axes(svg, L, R, T, B, nc.max, nc.step, af);
    var xs = o.labels.map(function (_, i) { return L + (W - L - R) * (n === 1 ? 0.5 : i / (n - 1)); });
    function y(v) { return T + (H - T - B) * (1 - v / nc.max); }
    xlabels(svg, o.labels, xs, B);
    var base = o.labels.map(function () { return 0; });
    o.series.forEach(function (se, k) {
      var up = se.values.map(function (v, i) { return base[i] + v; });
      var d = up.map(function (v, i) { return (i ? 'L' : 'M') + xs[i].toFixed(1) + ' ' + y(v).toFixed(1); }).join('') +
        base.slice().reverse().map(function (v, j) { var i = n - 1 - j; return 'L' + xs[i].toFixed(1) + ' ' + y(v).toFixed(1); }).join('') + 'Z';
      svg.appendChild(s('path', { d: d, fill: COLORS[k % 4], 'fill-opacity': k === 0 ? 0.55 : 0.9, stroke: COLORS[k % 4], 'stroke-width': 1.2 }, [s('title', { text: se.name + ' al final: ' + fmt(se.values[n - 1]) })]));
      base = up;
    });
    legend(host, o.series.map(function (se, k) { return { name: se.name, color: COLORS[k % 4] }; }));
  }
  /* barras verticales: {labels, values, colors?, fmt, ref:{value,label}} */
  function bars(host, o) {
    var L = 50, R = 16, T = 24, B = 40, n = o.labels.length, fmt = o.fmt || function (v) { return v.toFixed(2) + '%'; };
    var max = Math.max.apply(null, o.values.concat(o.ref ? [o.ref.value] : [])), nc = nice(max * 1.05), svg = frame(host, o.label);
    axes(svg, L, R, T, B, nc.max, nc.step, function (v) { return v.toFixed(nc.step % 1 ? 1 : 0) + '%'; });
    var slot = (W - L - R) / n, bw = Math.min(90, slot * 0.6);
    function y(v) { return T + (H - T - B) * (1 - v / nc.max); }
    o.values.forEach(function (v, i) {
      var x = L + slot * i + (slot - bw) / 2;
      svg.appendChild(s('rect', { x: x, y: y(v), width: bw, height: Math.max(0, H - B - y(v)), rx: 4, fill: (o.colors && o.colors[i]) || COLORS[0] }, [s('title', { text: o.labels[i] + ': ' + fmt(v) })]));
      svg.appendChild(s('text', { x: x + bw / 2, y: y(v) - 6, class: 'vl', 'text-anchor': 'middle', text: fmt(v) }));
      svg.appendChild(s('text', { x: x + bw / 2, y: H - B + 18, class: 'tk', 'text-anchor': 'middle', text: o.labels[i] }));
    });
    if (o.ref) {
      svg.appendChild(s('line', { x1: L, x2: W - R, y1: y(o.ref.value), y2: y(o.ref.value), stroke: 'var(--chart-3)', 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
      svg.appendChild(s('text', { x: W - R, y: y(o.ref.value) - 6, class: 'tk', 'text-anchor': 'end', fill: 'var(--chart-3)', text: o.ref.label }));
    }
  }
  /* barras horizontales ordenadas: {labels, values, highlight (índice), ref:{value,label}} */
  function hbars(host, o) {
    var L = 112, R = 56, T = 28, B = 26, n = o.labels.length, fmt = o.fmt || function (v) { return v.toFixed(2) + '%'; };
    var vals = o.values, lo = Math.min.apply(null, vals.concat(o.ref ? [o.ref.value] : [])), hi = Math.max.apply(null, vals.concat(o.ref ? [o.ref.value] : []));
    var min = Math.max(0, Math.floor(lo - 0.5)), max = Math.ceil(hi + 0.3);
    var svg = frame(host, o.label), rowH = (H - T - B) / n;
    function x(v) { return L + (W - L - R) * ((v - min) / (max - min)); }
    for (var v = min; v <= max + 1e-9; v += 1) {
      svg.appendChild(s('line', { x1: x(v), x2: x(v), y1: T, y2: H - B, class: 'g' }));
      svg.appendChild(s('text', { x: x(v), y: H - B + 16, class: 'tk', 'text-anchor': 'middle', text: v.toFixed(0) + '%' }));
    }
    vals.forEach(function (val, i) {
      var yy = T + rowH * i, hl = i === o.highlight;
      svg.appendChild(s('text', { x: L - 8, y: yy + rowH / 2 + 4, class: hl ? 'tk b' : 'tk', 'text-anchor': 'end', text: o.labels[i] }));
      svg.appendChild(s('rect', { x: L, y: yy + rowH * 0.18, width: Math.max(2, x(val) - L), height: rowH * 0.64, rx: 3, fill: hl ? 'var(--chart-2)' : 'var(--chart-1)', 'fill-opacity': hl ? 1 : 0.72 }, [s('title', { text: o.labels[i] + ': ' + fmt(val) })]));
      svg.appendChild(s('text', { x: x(val) + 6, y: yy + rowH / 2 + 4, class: hl ? 'vl b' : 'vl', text: fmt(val) }));
    });
    if (o.ref) {
      svg.appendChild(s('line', { x1: x(o.ref.value), x2: x(o.ref.value), y1: T, y2: H - B, stroke: 'var(--chart-3)', 'stroke-width': 2, 'stroke-dasharray': '6 5' }));
      svg.appendChild(s('text', { x: x(o.ref.value), y: T - 10, class: 'tk', 'text-anchor': 'middle', fill: 'var(--chart-3)', text: o.ref.label }));
    }
  }
  /* Pestañas: items [{label, node}] */
  function tabs(host, items) {
    var uid = 't' + Math.random().toString(36).slice(2, 6), bar = document.createElement('div'), panels = [], btns = [];
    bar.className = 'ptz-tabs'; bar.setAttribute('role', 'tablist');
    items.forEach(function (it, i) {
      var b = document.createElement('button'); b.type = 'button'; b.id = uid + 'b' + i; b.setAttribute('role', 'tab'); b.textContent = it.label;
      b.setAttribute('aria-controls', uid + 'p' + i); btns.push(b); bar.appendChild(b);
      var p = document.createElement('div'); p.id = uid + 'p' + i; p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.className = 'ptz-tp'; p.appendChild(it.node); panels.push(p);
    });
    function show(k, focus) { btns.forEach(function (b, i) { b.setAttribute('aria-selected', i === k ? 'true' : 'false'); b.tabIndex = i === k ? 0 : -1; panels[i].hidden = i !== k; }); if (focus) btns[k].focus(); }
    btns.forEach(function (b, i) {
      b.addEventListener('click', function () { show(i); });
      b.addEventListener('keydown', function (e) { var k = e.key === 'ArrowRight' ? (i + 1) % btns.length : e.key === 'ArrowLeft' ? (i + btns.length - 1) % btns.length : -1; if (k >= 0) { e.preventDefault(); show(k, true); } });
    });
    host.appendChild(bar); panels.forEach(function (p) { host.appendChild(p); }); show(0);
  }
  root.PTZChart = { line: line, area: area, bars: bars, hbars: hbars, tabs: tabs, compact: compact };
})(window);
