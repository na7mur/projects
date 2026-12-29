// Sets the colour mode before the page is drawn: dark by default, paper if chosen.
// The main site is another address, so it passes the choice along as ?theme=; that is saved, then removed.
(function () {
  var t, u = new URL(location.href), q = u.searchParams.get('theme');
  if (q === 'light' || q === 'dark') {
    t = q;
    try { localStorage.setItem('theme', q); } catch (e) {}
    u.searchParams.delete('theme'); history.replaceState(history.state, '', u);
  } else try { t = localStorage.getItem('theme'); } catch (e) {}
  document.documentElement.dataset.theme = t === 'light' ? 'light' : 'dark';
})();
