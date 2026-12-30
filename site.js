// The dark/paper and Motion switches, and on the overview: the typed logo and the live figures.
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  var btn = doc.querySelector('.mode');
  function name() { btn.textContent = root.dataset.theme === 'light' ? 'paper' : 'dark'; btn.setAttribute('aria-label', 'Colour mode: ' + btn.textContent + '. Press to switch.'); }
  btn.addEventListener('click', function () {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
    name(); dispatchEvent(new Event('themechange'));
  });
  name();

  // the Motion switch, beside the colour one on every page
  var motion = doc.createElement('div'), sw = doc.createElement('button'), label = doc.createElement('span');
  motion.className = 'motion'; label.id = 'motion-l'; label.textContent = 'Motion';
  sw.type = 'button'; sw.className = 'switch'; sw.setAttribute('role', 'switch'); sw.setAttribute('aria-labelledby', 'motion-l');
  sw.append(doc.createElement('i')); motion.append(sw, label); btn.before(motion);
  function moving() { return root.dataset.motion !== 'off'; }
  function paint() { sw.setAttribute('aria-checked', moving() ? 'true' : 'false'); }
  sw.addEventListener('click', function () {
    root.dataset.motion = moving() ? 'off' : 'on';
    try { localStorage.setItem('motion', root.dataset.motion); } catch (e) {}
    paint(); dispatchEvent(new Event('motionchange'));
  });
  paint();

  // the page title types itself in, as the main site's headlines do; again every few seconds, and on hover
  var h1 = doc.querySelector('h1'), words = h1 && h1.textContent, timer = 0, busy = false;
  var glyphs = 'EFLPSTZ0123456789$?';
  function settle() { clearTimeout(timer); if (busy) h1.textContent = words; busy = false; }
  function decode() {
    if (!h1 || busy || !moving() || doc.hidden) return;
    busy = true; h1.setAttribute('aria-label', words); h1.textContent = '';
    var all = [];
    words.split(/(\s+)/).forEach(function (part) {
      if (!/\S/.test(part)) { h1.append(part); return; }
      var w = doc.createElement('span'); w.className = 'gw'; w.setAttribute('aria-hidden', 'true'); h1.append(w);
      Array.from(part).forEach(function (ch) { var s = doc.createElement('span'); s.className = 'g'; s.textContent = ch; w.append(s); all.push([s, ch]); });
    });
    all.map(function (g) { return g[0].getBoundingClientRect().width; }).forEach(function (w, i) { all[i][0].style.width = w + 'px'; });
    var start = performance.now(), length = 900;
    (function tick() {
      var t = (performance.now() - start) / length;
      all.forEach(function (g, i) {
        var done = t >= 0.25 + 0.75 * i / all.length;
        g[0].textContent = done ? g[1] : glyphs[Math.random() * glyphs.length | 0];
        g[0].className = done ? 'g' : 'g s';
      });
      if (t < 1) timer = setTimeout(tick, 45); else settle();
    })();
  }
  if (h1) {
    decode(); setInterval(decode, 6000); h1.addEventListener('pointerenter', decode);
    addEventListener('motionchange', function () { if (moving()) decode(); else settle(); });
  }

  // links to the main site carry both choices with them
  function carry() {
    doc.querySelectorAll('a[href^="https://nazmur.pages.dev"]').forEach(function (l) { var u = new URL(l.href); u.searchParams.set('theme', root.dataset.theme); u.hash = 'm=' + (moving() ? 'on' : 'off'); l.href = u.href; });
  }
  addEventListener('themechange', carry); addEventListener('motionchange', carry); carry();

  // figures read from the other pages, so they follow each refresh
  doc.querySelectorAll('[data-from]').forEach(function (el) {
    fetch(el.dataset.from).then(function (r) { return r.text(); }).then(function (t) {
      var v;
      if (el.dataset.from === 'brain.html') v = (/"projects": (\d+)/.exec(t) || [])[1];
      else if (el.dataset.from === 'issues.html') v = (/(\d+) open or blocked/.exec(t) || [])[1];
      else if (el.dataset.from === 'credits.html') v = (t.match(/<li>/g) || []).length;
      else if (el.dataset.from === 'research.html') v = (t.match(/<h2 id=/g) || []).length;
      else { var s = t.match(/\["[dnlb]","/g) || []; if (s.length) v = s.filter(function (x) { return x[2] === 'd'; }).length + '/' + s.length; }
      if (v) el.textContent = v;
    }).catch(function () {});
  });

  // the ruler and status line of the main site
  var make = function (tag, cls) { var e = doc.createElement(tag); e.className = cls; e.setAttribute('aria-hidden', 'true'); return e; };
  var ruler = make('div', 'ruler'), done = doc.createElement('b'), bar = make('div', 'status');
  var where = doc.createElement('span'), pct = doc.createElement('span'), clock = doc.createElement('span');
  ruler.append(done); bar.append(where, pct, clock); doc.body.append(ruler, bar);
  function read() {
    var max = root.scrollHeight - innerHeight, p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0, d = new Date();
    done.style.width = p * 100 + '%'; pct.textContent = 'scroll ' + Math.round(p * 100) + '%';
    where.textContent = '» ' + doc.title.split(' · ')[0];
    clock.textContent = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); setInterval(read, 15000); read();

  // the logo in typed characters under a halo that floats while Motion is on; some letters come loose and fall
  var cv = doc.querySelector('.figure'); if (!cv) return;
  var g = cv.getContext('2d'), logo, still = !moving();
  var small = doc.createElement('canvas'), sg = small.getContext('2d', { willReadFrequently: true });
  var seed = function (a) { return function () { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
  var r = seed(3), noise = [], loose = [];
  for (var i = 0; i < 20000; i++) noise.push(r());
  for (i = 0; i < 120; i++) loose.push({ x: r(), y: 0.45 + r() * 0.55, dx: (r() - 0.5) * 70, dy: 30 + r() * 120, t: r(), s: 5000 + r() * 6000, n: r() });
  var W = 0, H = 0, cw = 6, ch = 9.6, cols, rows, seen = true, id = 0, last = 0;
  function draw(now) {
    var light = root.dataset.theme === 'light', ink = light ? '#17141d' : '#f0edfa', ember = light ? '#a94a17' : '#ef7b45';
    var sets = ['.', ".'", ':~^', '!?7', 'JY5', 'PG&', 'B#@'];
    var fh = H * 0.8, k = fh / 1049, fw = 1000 * k; if (fw > W * 0.96) { fw = W * 0.96; k = fw / 1000; fh = 1049 * k; }
    var top = (H - fh) * 0.62, cx = W / 2;
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.fillStyle = '#000'; sg.fillRect(0, 0, cols, rows);
    sg.globalCompositeOperation = 'lighter'; sg.setTransform(1 / cw, 0, 0, 1 / ch, 0, 0);
    var shade = sg.createLinearGradient(0, top, 0, top + fh); shade.addColorStop(0, '#f00'); shade.addColorStop(1, '#780000');
    sg.save(); sg.translate(cx, top); sg.scale(k, k); sg.translate(-500, 0); sg.fillStyle = shade; sg.fill(logo, 'evenodd'); sg.restore();
    sg.strokeStyle = '#00f'; sg.lineWidth = Math.max(ch * 0.9, fw * 0.011);
    sg.beginPath(); sg.ellipse(cx, top - fh * 0.075 + (still ? 0 : Math.sin(now / 1600) * ch * 0.5), fw * 0.15, fw * 0.042, 0, 0, 7); sg.stroke();
    var d = sg.getImageData(0, 0, cols, rows).data;
    g.clearRect(0, 0, W, H); g.font = '700 ' + ch * 0.98 + 'px "Cascadia Mono",Consolas,monospace'; g.textBaseline = 'top';
    for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
      var p = y * cols + x, v = d[p * 4] / 255, h = d[p * 4 + 2] / 255, n = noise[p % noise.length];
      if (h > 0.25) { g.globalAlpha = 0.5 + h * 0.5; g.fillStyle = ember; g.fillText('o0O@'[Math.floor(n * 4)], x * cw, y * ch); continue; }
      if (v < 0.07) continue;
      var set = sets[Math.min(sets.length - 1, Math.floor(v * sets.length))];
      g.globalAlpha = 0.35 + v * 0.65; g.fillStyle = ink; g.fillText(set[Math.floor(n * set.length)], x * cw, y * ch);
    }
    if (!still) loose.forEach(function (l) {
      var px = cx + (l.x - 0.5) * fw, py = top + l.y * fh, mx = Math.floor(px / cw), my = Math.floor(py / ch);
      if (mx < 0 || my < 0 || mx >= cols || my >= rows || d[(my * cols + mx) * 4] < 40) return;
      var t = (l.t + now / l.s) % 1;
      g.globalAlpha = 0.8 * (1 - t * t); g.fillStyle = ink; g.fillText('JY5PG&B#@'[Math.floor(l.n * 9)], px + l.dx * t * t, py + l.dy * t * t);
    });
    g.globalAlpha = 1;
  }
  function size() {
    var b = cv.getBoundingClientRect(); if (!b.width || !logo) return;
    W = Math.round(b.width); H = Math.round(b.height); var dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    cw = W < 500 ? 4.6 : 6; ch = cw * 1.6; cols = Math.floor(W / cw); rows = Math.floor(H / ch); small.width = cols; small.height = rows;
    draw(performance.now());
  }
  function loop(now) { id = 0; if (!seen || still || doc.hidden) return; if (now - last > 40) { last = now; draw(now); } id = requestAnimationFrame(loop); }
  function go() { if (!id && logo && seen && !still && !doc.hidden) id = requestAnimationFrame(loop); }
  fetch('logo.svg').then(function (x) { return x.text(); }).then(function (t) {
    var m = / d="([^"]+)"/.exec(t); if (!m) return;
    logo = new Path2D(m[1]); new ResizeObserver(size).observe(cv); size();
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; go(); }).observe(cv);
    doc.addEventListener('visibilitychange', go); addEventListener('themechange', function () { draw(performance.now()); });
    addEventListener('motionchange', function () { still = !moving(); draw(performance.now()); go(); });
  }).catch(function () {});
})();
