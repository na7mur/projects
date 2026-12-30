// Sets the colour mode before the page is drawn: dark by default, paper if chosen.
// The main site is another address, so it passes the choice along as ?theme=; that is saved, then removed.
(function () {
  var t, u = new URL(location.href), q = u.searchParams.get('theme');
  if (q === 'light' || q === 'dark') {
    t = q;
    try { localStorage.setItem('theme', q); } catch (e) {}
    u.searchParams.delete('theme'); history.replaceState(history.state, '', u);
  } else try { t = localStorage.getItem('theme'); } catch (e) {}
  // Motion: on unless the system asks for less, or the switch says otherwise. The main site hands its choice over as #m=.
  var on = !matchMedia('(prefers-reduced-motion: reduce)').matches, m = /[#&]m=(on|off)/.exec(location.hash);
  if (m) { try { localStorage.setItem('motion', m[1]); } catch (e) {} on = m[1] === 'on'; history.replaceState(history.state, '', location.pathname + location.search); }
  else try { var s = localStorage.getItem('motion'); if (s) on = s === 'on'; } catch (e) {}
  document.documentElement.dataset.motion = on ? 'on' : 'off';
  document.documentElement.dataset.theme = t === 'light' ? 'light' : 'dark';
})();
