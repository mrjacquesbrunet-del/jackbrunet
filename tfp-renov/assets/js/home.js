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
  const spied = navLinks.map((a) => (a.getAttribute('href') === '#top' ? $('.hero') : $(a.getAttribute('href'))));
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (!en.isIntersecting) return;
      navLinks.forEach((a, i) => a.setAttribute('aria-current', String(spied[i] === en.target)));
    }), { rootMargin: '-45% 0px -50% 0px' });
    spied.filter(Boolean).forEach((t) => spy.observe(t));
  }

  /* Filtres des réalisations */
  $$('.works .filters button').forEach((b) => b.addEventListener('click', () => {
    $$('.works .filters button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    $$('.work').forEach((w) => { w.hidden = b.dataset.filter !== 'tout' && w.dataset.cat !== b.dataset.filter; });
  }));

  /* Onglets : avant / après et métiers */
  const tabset = (tabs, hover) => {
    const pick = (tab) => tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
      if (on) t.dispatchEvent(new CustomEvent('tab:on', { bubbles: true }));
    });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      if (hover) t.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && t.getAttribute('aria-selected') !== 'true') pick(t); });
      t.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault();
        const next = tabs[(i + step + tabs.length) % tabs.length];
        pick(next); next.focus();
      });
    });
  };
  tabset($$('.ba-tabs [role="tab"]'));
  tabset($$('.trades-list [role="tab"]'), true);

  /* Maison des métiers : la partie de la maison qui correspond au métier choisi se colore, et inversement. */
  const house = $('.house');
  const trades = $$('.trades-list [role="tab"]');
  const zones = $$('.house [data-m]');
  const light = (n) => zones.forEach((z) => z.classList.toggle('on', +z.dataset.m === n));
  const current = () => trades.findIndex((t) => t.getAttribute('aria-selected') === 'true') + 1;
  if (house) {
    let tour = 0;
    $('.trades').addEventListener('tab:on', (e) => { clearInterval(tour); light(trades.indexOf(e.target) + 1); });
    zones.forEach((z) => z.addEventListener('click', () => trades[+z.dataset.m - 1].click()));
    light(1);
    if (!calm && 'IntersectionObserver' in window) {
      /* À l'arrivée à l'écran : le trait se dessine, puis la maison s'allume du toit au sol, une fois. */
      house.classList.add('to-draw');
      new IntersectionObserver(([en], o) => {
        if (!en.isIntersecting) return;
        o.disconnect();
        house.classList.remove('to-draw');
        const order = [1, 2, 4, 6, 7, 5, 3];
        let k = 0;
        setTimeout(() => { tour = setInterval(() => { if (k < order.length) light(order[k++]); else { clearInterval(tour); light(current()); } }, 320); }, 1300);
      }, { threshold: .5 }).observe(house);
    }
  }

  /* Progression de lecture, barre de navigation, léger décalage des grandes photos */
  const bar = $('.progress');
  const nav = $('.nav');
  const moving = $$('[data-parallax]');
  let waiting = false;
  const frame = () => {
    waiting = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--sp', max > 0 ? scrollY / max : 0);
    nav.classList.toggle('is-stuck', scrollY > 20);
    if (calm) return;
    moving.forEach((el) => {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const t = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      el.style.translate = `0 ${(-t * +el.dataset.parallax).toFixed(1)}px`;
    });
  };
  addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(frame); } }, { passive: true });
  frame();

  /* Entrées et compteurs */
  if (calm || !('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('anim');
  /* Titres : chaque mot monte derrière un masque */
  $$('main h2').forEach((h) => {
    let i = 0;
    const wrap = (node) => [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part.trim()) { frag.append(part); return; }
          const w = document.createElement('span'); w.className = 'w';
          const inner = document.createElement('span'); inner.textContent = part; inner.style.setProperty('--i', i++);
          w.append(inner); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrap(n);
    });
    wrap(h);
    if (!h.closest('[data-in]')) h.setAttribute('data-in', '');
  });
  $$('.works-grid').forEach((g) => g.setAttribute('data-in', ''));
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
    /* L'entrée jouée, l'élément retrouve ses effets de survol. */
    if (!en.target.matches('.works-grid')) setTimeout(() => en.target.removeAttribute('data-in'), 1700);
    $$('[data-count]', en.target).forEach(count);
    io.unobserve(en.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('[data-in], [data-clip]').forEach((el) => io.observe(el));

  /* Méthode : les étapes s'allument l'une après l'autre ; avant/après : le curseur se montre une fois */
  const once = (el, fn, threshold) => { if (!el) return; new IntersectionObserver((es, o) => es.forEach((e) => { if (e.isIntersecting) { o.disconnect(); fn(); } }), { threshold }).observe(el); };
  once($('.steps'), () => $('.steps').classList.add('go'), .4);
  /* Chiffres clés : le rouge gagne chaque carte à mesure qu'on défile */
  const keys = $$('.stats > div');
  const paint = () => keys.forEach((c) => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--p', Math.max(0, Math.min(1, (innerHeight * .78 - r.top) / (innerHeight * .5))).toFixed(3));
  });
  if (keys.length) { addEventListener('scroll', paint, { passive: true }); addEventListener('resize', paint); paint(); }
  const ba = $('.ba'); const range = ba && $('input[type="range"]', ba);
  if (range && !matchMedia('(prefers-reduced-motion: reduce)').matches) once(ba, () => {
    let stop = false; const t0 = performance.now();
    ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => ba.addEventListener(ev, () => { stop = true; }, { once: true, passive: true }));
    const tick = (now) => {
      const k = Math.min((now - t0) / 2200, 1);
      if (stop) return;
      range.value = 50 - 26 * Math.sin(k * Math.PI * 2);
      range.dispatchEvent(new Event('input'));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, .6);
})();
