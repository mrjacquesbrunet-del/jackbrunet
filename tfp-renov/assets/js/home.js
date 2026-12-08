/* TFP Rénov — accueil clair : menu mobile, filtres, onglets avant/après, compteurs, entrées au défilement. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Menu mobile */
  const toggle = $('.nav-toggle');
  const links = $('.nav-pill');
  const setNav = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
    links.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setNav(toggle.getAttribute('aria-expanded') !== 'true'));
  links.addEventListener('click', (e) => { if (e.target.closest('a')) setNav(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setNav(false); });

  /* Rubrique en cours dans la navigation */
  const navLinks = $$('.nav-pill a');
  const targets = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + en.target.id)));
    }), { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach((t) => spy.observe(t));
  }

  /* Filtres des réalisations */
  $$('.works .filters button').forEach((b) => b.addEventListener('click', () => {
    $$('.works .filters button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    $$('.work').forEach((w) => { w.hidden = b.dataset.filter !== 'tout' && w.dataset.cat !== b.dataset.filter; });
  }));

  /* Onglets avant / après */
  const tabs = $$('.ba-tabs [role="tab"]');
  const pick = (tab) => tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  });
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      const next = tabs[(i + step + tabs.length) % tabs.length];
      pick(next); next.focus();
    });
  });

  /* Barre d'action mobile : masquée tant que le formulaire est à l'écran */
  const dock = $('.dock');
  if ('IntersectionObserver' in window) {
    dock.classList.add('is-off');
    new IntersectionObserver(([en]) => dock.classList.toggle('is-off', en.isIntersecting)).observe($('#devis'));
  }

  /* Entrées et compteurs */
  if (calm || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('anim');
  $$('.cards, .steps, .revs, .works-grid').forEach((g) => [...g.children].forEach((el, i) => el.style.setProperty('--d', (i % 3) * 90 + 'ms')));
  const count = (el) => {
    const end = +el.dataset.count, t0 = performance.now();
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / 1400);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    $$('[data-count]', en.target).forEach(count);
    io.unobserve(en.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-in]').forEach((el) => io.observe(el));
})();
