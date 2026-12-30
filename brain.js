// Every project as a point on a turning globe: one band per group, a shape and a colour for each.
(function () {
  'use strict';
  var doc = document, $ = function (id) { return doc.getElementById(id); };
  var G = JSON.parse($('data').textContent);
  // band order from the top of the globe down, with its shape and palette colour
  var BANDS = [['AI tooling', '--violet', 'diamond'], ['Crash hunting', '--rose', 'triangle'], ['Realm', '--sig', 'circle'], ['Everyday tools', '--ice', 'square'], ['School', '--sand', 'hexagon']];
  var LAT = [58, 30, 2, -28, -55];
  var projects = G.nodes.filter(function (n) { return n.kind === 'project'; });
  // a group this file does not know yet gets its own band at the bottom, so no project drops off the globe
  if (projects.some(function (n) { return !BANDS.some(function (b) { return b[0] === n.region; }); })) {
    BANDS.push(['Elsewhere', '--mute', 'circle']); LAT.push(-74);
    projects.forEach(function (n) { if (!BANDS.some(function (b) { return b[0] === n.region; })) n.region = 'Elsewhere'; });
  }
  BANDS.forEach(function (b, i) {
    var own = projects.filter(function (n) { return n.region === b[0]; });
    own.forEach(function (n, k) {
      var lon = (k + 0.5) / own.length * Math.PI * 2 + i * 1.3, lat = (LAT[i] + (own.length > 5 ? (k % 2 ? 7 : -7) : 0)) * Math.PI / 180;
      n.p = [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]; n.band = i;
    });
  });
  projects = projects.filter(function (n) { return n.p; });
  var byId = {}; G.nodes.forEach(function (n) { byId[n.id] = n; });
  var links = G.links.filter(function (l) { return l.kind === 'related' && byId[l.source].p && byId[l.target].p; }).map(function (l) { return { a: byId[l.source], b: byId[l.target], label: l.label }; });
  var newest = projects.map(function (n) { return n.last; }).sort().pop();
  var age = function (n) { return (Date.parse(newest) - Date.parse(n.last)) / 864e5; };
  // two rings of loose dust around the globe, as on the home page of the main site
  var seed = 23, rnd = function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, dust = [];
  for (var i = 0; i < 900; i++) {
    var u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = 0.99 + rnd() * 0.03, q = Math.sqrt(1 - u * u);
    dust.push({ p: [q * Math.sin(a) * r, u * r, q * Math.cos(a) * r], c: rnd() < 0.5 ? '--violet' : rnd() < 0.6 ? '--ice' : '--mute' });
  }

  var cv = $('cv'), g = cv.getContext('2d'), W = 0, H = 0, col = {};
  var still = document.documentElement.dataset.motion === 'off';
  var yaw = 0.4, pitch = 0.22, zoom = 1, spin = !still, showLines = true, sel = null, hover = null, only = null, query = '';
  function colours() { var s = getComputedStyle(doc.documentElement); ['--bg', '--ink', '--mute', '--rule', '--strong', '--sig', '--violet', '--ice', '--rose', '--sand'].forEach(function (n) { col[n] = s.getPropertyValue(n).trim(); }); }
  var shown = function (n) { return (only === null || n.band === only) && (!query || (n.label + ' ' + n.desc).toLowerCase().indexOf(query) >= 0); };
  function turn(p) {
    var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var x = p[0] * cy + p[2] * sy, z = p[2] * cy - p[0] * sy, y = p[1] * cp - z * sp; z = p[1] * sp + z * cp;
    var R = Math.min(W, H) * 0.42 * zoom, k = 1 + z * 0.12;
    return [W / 2 + x * R * k, H / 2 - y * R * k, z];
  }
  function sign(c, shape, x, y, r, colour) {
    c.fillStyle = c.strokeStyle = colour; c.beginPath();
    if (shape === 'circle') c.arc(x, y, r, 0, 7);
    else if (shape === 'square') c.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
    else {
      var sides = shape === 'triangle' ? 3 : shape === 'diamond' ? 4 : 6;
      for (var i = 0; i < sides; i++) { var t = i / sides * Math.PI * 2 - Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r * 1.2, y + Math.sin(t) * r * 1.2); }
      c.closePath();
    }
    c.fill();
  }
  // a line over the surface from a to b, dimmer on the far side
  function arc(points, colour, alpha, width) {
    g.strokeStyle = colour; g.lineWidth = width;
    for (var i = 1; i < points.length; i++) {
      var a = turn(points[i - 1]), b = turn(points[i]);
      g.globalAlpha = alpha * ((a[2] + b[2]) / 2 < 0 ? 0.35 : 1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    }
  }
  var ring = function (lat) { var out = [], i; for (i = 0; i <= 72; i++) { var t = i / 72 * Math.PI * 2; out.push([Math.cos(lat) * Math.sin(t), Math.sin(lat), Math.cos(lat) * Math.cos(t)]); } return out; };
  var meridian = function (lon) { var out = [], i; for (i = 0; i <= 36; i++) { var t = i / 36 * Math.PI - Math.PI / 2; out.push([Math.cos(t) * Math.sin(lon), Math.sin(t), Math.cos(t) * Math.cos(lon)]); } return out; };
  // the shortest way over the surface, lifted a little in the middle
  var between = function (a, b) {
    var dot = Math.max(-0.9999, Math.min(0.9999, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])), w = Math.acos(dot), out = [], i;
    for (i = 0; i <= 32; i++) {
      var t = i / 32, p = Math.sin((1 - t) * w) / Math.sin(w), q = Math.sin(t * w) / Math.sin(w), lift = 1 + Math.sin(t * Math.PI) * 0.07;
      out.push([0, 1, 2].map(function (k) { return (a[k] * p + b[k] * q) * lift; }));
    }
    return out;
  };
  var drawn = [];
  function draw() {
    g.clearRect(0, 0, W, H);
    for (var m = 0; m < 12; m++) arc(meridian(m / 12 * Math.PI * 2), col['--strong'], 0.3, 1);
    [-72, -55, -28, 2, 30, 58, 74].forEach(function (d) { arc(ring(d * Math.PI / 180), col['--strong'], 0.34, 1); });
    dust.forEach(function (d) { var p = turn(d.p); g.globalAlpha = p[2] < 0 ? 0.18 : 0.55; g.fillStyle = col[d.c]; g.fillRect(p[0], p[1], 1.6, 1.6); });
    var focus = sel || hover;
    // one ring in its colour for each group
    BANDS.forEach(function (band, i) { arc(ring(LAT[i] * Math.PI / 180), col[band[1]], only === null || only === i ? 0.5 : 0.12, 1); });
    if (showLines) {
      // every project hangs from the two poles; named links arc across
      projects.forEach(function (n) { [[0, 1, 0], [0, -1, 0]].forEach(function (pole) { arc(between(pole, n.p), col[BANDS[n.band][1]], n === focus ? 0.8 : shown(n) ? 0.22 : 0.05, 1); }); });
      links.forEach(function (l) { var near = focus && (l.a === focus || l.b === focus); arc(between(l.a.p, l.b.p), col[near ? '--sig' : '--ink'], near ? 1 : 0.5, near ? 2 : 1.2); });
    }
    drawn = projects.map(function (n) { var p = turn(n.p); return { n: n, x: p[0], y: p[1], z: p[2], r: (4 + Math.log10((n.files || 1) + 1) * 2.6) * (0.8 + 0.25 * p[2]) * Math.sqrt(zoom) }; }).sort(function (a, b) { return a.z - b.z; });
    drawn.forEach(function (d) {
      var colour = col[BANDS[d.n.band][1]], on = shown(d.n);
      g.globalAlpha = (on ? 1 : 0.15) * (d.z < 0 ? 0.45 : 1);
      sign(g, BANDS[d.n.band][2], d.x, d.y, d.r, colour);
      if (age(d.n) <= 7 && on) { g.strokeStyle = colour; g.lineWidth = 1; g.strokeRect(d.x - d.r - 5, d.y - d.r - 5, d.r * 2 + 10, d.r * 2 + 10); }   // changed this week
      if (d.n === focus) { g.globalAlpha = 1; g.strokeStyle = col['--ink']; g.lineWidth = 2; g.beginPath(); g.arc(d.x, d.y, d.r + 9, 0, 7); g.stroke(); }
    });
    // names: the front of the globe first, and never on top of each other
    var taken = [];
    g.font = '700 11px "Cascadia Mono",Consolas,monospace'; g.textBaseline = 'middle';
    drawn.slice().sort(function (a, b) { return (b.n === focus) - (a.n === focus) || b.z - a.z; }).forEach(function (d) {
      if (!shown(d.n) || (d.z < 0.15 && d.n !== focus)) return;
      var w = g.measureText(d.n.label).width + 10, x = d.x + d.r + 8; if (x + w > W - 4) x = d.x - d.r - 8 - w;
      var box = [x, d.y - 9, x + w, d.y + 9];
      if (d.n !== focus && taken.some(function (b) { return box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]; })) return;
      taken.push(box); g.globalAlpha = 0.85; g.fillStyle = col['--bg']; g.fillRect(x, d.y - 9, w, 18);
      g.globalAlpha = 1; g.fillStyle = col[d.n === focus ? '--sig' : '--ink']; g.fillText(d.n.label, x + 5, d.y + 1);
    });
    // the group names down the left edge, level with their rings
    BANDS.forEach(function (band, i) {
      var y = turn([0, Math.sin(LAT[i] * Math.PI / 180), Math.cos(LAT[i] * Math.PI / 180)])[1], name = band[0].toUpperCase();
      if (W < 560 || y < 16 || y > H - 30) return;
      g.globalAlpha = only === null || only === i ? 1 : 0.3; g.fillStyle = col[band[1]]; g.fillRect(12, y - 4, 8, 8);
      g.fillStyle = col['--mute']; g.fillText(name, 28, y + 1);
    });
    g.globalAlpha = 1;
  }

  function el(tag, text) { var e = doc.createElement(tag); if (text !== undefined) e.textContent = text; return e; }
  function icon(i) { var c = el('canvas'); c.className = 'sign'; c.width = c.height = 24; sign(c.getContext('2d'), BANDS[i][2], 12, 12, 9, col[BANDS[i][1]]); return c; }
  function story() {
    var box = $('story'), n = sel; box.textContent = '';
    if (!n) { box.append(el('h2', 'How to read it'), el('p', 'Each band of the globe is one group of projects. A bigger point holds more files. A square frame means it changed in the week before ' + newest + '.')); return; }
    var dl = el('dl'); [['group', n.region], ['last change', n.last], ['created', n.created], ['files', (n.files || 0).toLocaleString('en')]].forEach(function (r) { dl.append(el('dt', r[0]), el('dd', r[1])); });
    box.append(el('h2', n.label), el('p', n.desc || ''), dl);
  }
  function list() {
    var box = $('list'); box.textContent = '';
    projects.filter(shown).sort(function (a, b) { return b.last.localeCompare(a.last); }).forEach(function (n) {
      var b = el('button'); b.type = 'button'; if (n === sel) b.setAttribute('aria-current', 'true');
      b.append(icon(n.band), el('span', n.label), el('span', n.last.slice(5)));
      b.addEventListener('click', function () { pick(n); face(n); }); box.append(b);
    });
  }
  function chips() {
    var box = $('chips'); box.textContent = '';
    BANDS.forEach(function (band, i) {
      var b = el('button'); b.type = 'button'; b.setAttribute('aria-pressed', only === i); b.append(icon(i), el('span', band[0]));
      b.addEventListener('click', function () { only = only === i ? null : i; chips(); list(); draw(); }); box.append(b);
    });
  }
  function pick(n) { sel = n; story(); list(); draw(); }
  function face(n) { yaw = -Math.atan2(n.p[0], n.p[2]); pitch = Math.asin(n.p[1]) * 0.8; spin = false; $('spin').setAttribute('aria-pressed', 'false'); draw(); }

  var pointers = new Map(), moved = 0, gap = 0;
  var at = function (e) { var b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  var hit = function (x, y) { for (var i = drawn.length - 1; i >= 0; i--) { var d = drawn[i]; if (shown(d.n) && Math.hypot(d.x - x, d.y - y) < Math.max(d.r + 6, 14)) return d.n; } return null; };
  function scale(f) { zoom = Math.min(2.6, Math.max(0.7, zoom * f)); draw(); }
  cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture(e.pointerId); pointers.set(e.pointerId, at(e)); moved = 0; gap = 0; });
  cv.addEventListener('pointermove', function (e) {
    var p = at(e), was = pointers.get(e.pointerId);
    if (!was) { var h = hit(p[0], p[1]); if (h !== hover) { hover = h; cv.style.cursor = h ? 'pointer' : 'grab'; draw(); } return; }
    pointers.set(e.pointerId, p);
    if (pointers.size === 2) { var v = Array.from(pointers.values()), d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); if (gap) scale(d / gap); gap = d; moved = 9; return; }
    moved += Math.abs(p[0] - was[0]) + Math.abs(p[1] - was[1]);
    yaw += (p[0] - was[0]) * 0.006; pitch = Math.min(1.3, Math.max(-1.3, pitch + (p[1] - was[1]) * 0.006)); draw();
  });
  var up = function (e) { if (pointers.has(e.pointerId) && moved < 6) pick(hit.apply(null, at(e))); pointers.delete(e.pointerId); gap = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', function (e) { pointers.delete(e.pointerId); });
  cv.addEventListener('pointerleave', function () { hover = null; draw(); });
  cv.addEventListener('wheel', function (e) { e.preventDefault(); scale(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  $('zin').addEventListener('click', function () { scale(1.25); }); $('zout').addEventListener('click', function () { scale(0.8); });
  $('zfit').addEventListener('click', function () { zoom = 1; yaw = 0.4; pitch = 0.22; pick(null); });
  $('spin').setAttribute('aria-pressed', spin);
  $('spin').addEventListener('click', function () { spin = !spin; this.setAttribute('aria-pressed', spin); });
  addEventListener('motionchange', function () { spin = document.documentElement.dataset.motion !== 'off'; $('spin').setAttribute('aria-pressed', spin); });
  $('lines').addEventListener('click', function () { showLines = !showLines; this.setAttribute('aria-pressed', showLines); draw(); });
  $('find').addEventListener('input', function () { query = this.value.trim().toLowerCase(); list(); draw(); });
  addEventListener('themechange', function () { colours(); chips(); list(); draw(); });

  new ResizeObserver(function () { var b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(); }).observe(cv);
  var last = 0;
  requestAnimationFrame(function frame(now) { if (spin && !pointers.size && !hover && now - last > 30) { yaw += Math.min(60, now - last) * 0.00008; last = now; draw(); } requestAnimationFrame(frame); });

  $('stamp').textContent = 'read ' + G.generated.slice(0, 10) + ' · ' + projects.length + ' projects · ' + links.length + ' named links';
  $('foot').textContent = 'Drawn from ' + (G.files || 0).toLocaleString('en') + ' files by brain.py, which reads names, sizes and dates only, never what is inside a file.';
  colours(); chips(); story(); list();
})();
