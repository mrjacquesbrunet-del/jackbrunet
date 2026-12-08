/* Page d'accueil : navigation, coupe technique interactive et animations au défilement. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  /* ---------- En-tête ---------- */
  const top = $('#top');
  let lastY = 0;
  const onScroll = () => {
    const y = window.scrollY;
    top.classList.toggle('is-solid', y > window.innerHeight * 0.7);
    top.classList.toggle('is-hidden', y > lastY && y > window.innerHeight);
    lastY = y;
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Menu mobile ---------- */
  const toggle = $('.menu-toggle');
  const nav = $('#nav');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    top.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Fermer' : 'Menu';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Coupe technique : un métier à la fois ---------- */
  const parts = {
    charpente: {
      title: 'Charpente',
      text: 'Création, renforcement ou remplacement : nous taillons et posons la structure qui porte tout le reste, en neuf comme en rénovation.',
      list: ['Charpente traditionnelle et fermettes', 'Remplacement de pièces abîmées', 'Traitement des bois'],
      link: 'Demander un devis pour ma charpente',
    },
    couverture: {
      title: 'Couverture',
      text: 'Réparation, rénovation ou pose complète : nous intervenons pour garantir l’étanchéité et la durabilité de votre toit.',
      list: ['Réfection et remplacement de toiture', 'Tuiles canal, tuiles mécaniques', 'Faîtages, rives et solins'],
      link: 'Demander un devis pour ma couverture',
    },
    zinguerie: {
      title: 'Zinguerie et étanchéité',
      text: 'Gouttières, descentes, noues et abergements : tout ce qui conduit l’eau de pluie loin de vos murs.',
      list: ['Gouttières et descentes', 'Noues, rives et abergements', 'Étanchéité de toiture-terrasse'],
      link: 'Demander un devis de zinguerie',
    },
    velux: {
      title: 'Fenêtres de toit',
      text: 'Nous ouvrons la toiture, posons la fenêtre et refermons avec un raccord parfaitement étanche.',
      list: ['Création d’ouverture dans la charpente', 'Pose et remplacement de fenêtres de toit', 'Raccords d’étanchéité'],
      link: 'Demander un devis pour une fenêtre de toit',
    },
    demoussage: {
      title: 'Démoussage et traitement',
      text: 'Mousses et lichens retiennent l’eau et fragilisent les tuiles. Un nettoyage suivi d’un traitement prolonge la vie de votre couverture.',
      list: ['Nettoyage de toiture', 'Traitement anti-mousse', 'Remplacement des tuiles cassées'],
      link: 'Demander un devis de démoussage',
    },
    hydrofuge: {
      title: 'Hydrofuge coloré',
      text: 'Une protection qui imperméabilise les tuiles et leur redonne leur couleur, sans changer la couverture.',
      list: ['Imperméabilisation des tuiles', 'Teinte au choix', 'Application après démoussage'],
      link: 'Demander un devis pour un hydrofuge',
    },
  };

  const tabs = $$('.anatomy-list [role="tab"]');
  const roof = $('.roof');
  const panel = $('#panel');

  const select = (tab, focus) => {
    const key = tab.dataset.part;
    const d = parts[key];
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    roof.dataset.active = key;
    $$('.part[data-part]', roof).forEach((g) => g.classList.toggle('is-active', g.dataset.part === key));
    panel.setAttribute('aria-labelledby', tab.id);
    $('#panel-title').textContent = d.title;
    $('#panel-text').textContent = d.text;
    $('#panel-list').replaceChildren(...d.list.map((x) => Object.assign(document.createElement('li'), { textContent: x })));
    $('#panel-link').textContent = d.link;
    panel.classList.remove('swap');
    void panel.offsetWidth;
    panel.classList.add('swap');
    if (focus) tab.focus();
  };

  const arrows = (list, pick) => list.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab));
    tab.addEventListener('keydown', (e) => {
      const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (move) { e.preventDefault(); pick(list[(i + move + list.length) % list.length], true); }
      if (e.key === 'Home') { e.preventDefault(); pick(list[0], true); }
      if (e.key === 'End') { e.preventDefault(); pick(list[list.length - 1], true); }
    });
  });
  arrows(tabs, select);
  $$('.part[data-part]', roof).forEach((g) => {
    g.addEventListener('click', () => select(tabs.find((t) => t.dataset.part === g.dataset.part)));
  });
  select(tabs[0]);

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { roof.classList.add('is-drawn'); io.disconnect(); } });
    }, { threshold: 0.35 });
    io.observe(roof);
  } else {
    roof.classList.add('is-drawn');
  }

  /* ---------- Avant / après : choix du chantier ---------- */
  const baTabs = $$('.compare-tabs [role="tab"]');
  arrows(baTabs, (tab, focus) => {
    baTabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      $('#' + t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  });

  /* ---------- Avis : défilement horizontal ---------- */
  const track = $('.rev-track');
  $$('[data-rev]').forEach((b) => b.addEventListener('click', () => {
    const step = $('.rev', track).getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0);
    track.scrollBy({ left: step * Number(b.dataset.rev), behavior: 'smooth' });
  }));
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      track.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * 360, behavior: 'smooth' });
    }
  });

  /* ---------- Titres : préparation du masque ---------- */
  $$('[data-rise]').forEach((el) => {
    const mask = document.createElement('span');
    const inner = document.createElement('span');
    mask.className = 'rise-mask';
    inner.append(...el.childNodes);
    mask.append(inner);
    el.append(mask);
  });

  /* ---------- Animations au défilement ---------- */
  const motionOK = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
  const { gsap, ScrollTrigger, Lenis } = window;
  if (!motionOK || !gsap || !ScrollTrigger) return;

  root.classList.add('anim');
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 1.1 });
  const EASE = 'expo.out';

  if (Lenis) {
    const lenis = new Lenis({ duration: 1.15, anchors: true });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* Ouverture */
  gsap.timeline({ delay: 0.15 })
    .to('.hero-title .line > span', { y: 0, duration: 1.4, ease: EASE, stagger: 0.12 })
    .to('.hero-foot', { opacity: 1, duration: 1.2 }, '-=0.9')
    .from('.hero-media video', { scale: 1.12, duration: 2.4, ease: 'power2.out' }, 0);
  gsap.to('.hero-media', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* Manifeste : les mots s'allument à mesure que l'on descend */
  $$('[data-words]').forEach((el) => {
    const words = el.textContent.split(/(\s+)/);
    el.setAttribute('aria-label', el.textContent);
    el.replaceChildren(...words.map((w) => {
      if (!w.trim()) return document.createTextNode(w.includes(' ') ? ' ' : ' ');
      const s = document.createElement('span');
      s.className = 'w'; s.textContent = w; s.setAttribute('aria-hidden', 'true');
      return s;
    }));
    gsap.fromTo($$('.w', el), { opacity: 0.14 }, {
      opacity: 1, ease: 'none', stagger: 0.08,
      scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true },
    });
  });

  /* Titres, textes, listes : la même entrée partout */
  $$('.rise-mask').forEach((mask) => {
    gsap.to(mask.firstElementChild, { y: 0, duration: 1.3, ease: EASE, scrollTrigger: { trigger: mask, start: 'top 88%' } });
  });
  $$('[data-fade]').forEach((el) => {
    gsap.to(el, { opacity: 1, y: 0, delay: 0.15, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  $$('[data-stagger]').forEach((el) => {
    gsap.to(el.children, { opacity: 1, y: 0, stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  gsap.to('.rev', { opacity: 1, y: 0, stagger: 0.1, scrollTrigger: { trigger: '.rev-track', start: 'top 85%' } });

  /* Images : dévoilement par le bas, puis léger glissement dans leur cadre */
  $$('[data-reveal]').forEach((el) => {
    const img = $('img', el);
    gsap.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.5, ease: EASE, scrollTrigger: { trigger: el, start: 'top 88%' } });
    if (el.classList.contains('media')) {
      gsap.fromTo(img, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
    }
  });

  /* Chiffres */
  $$('[data-count]').forEach((el) => {
    const end = Number(el.dataset.count);
    if (end < 2) return;
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 90%' }, onUpdate: () => { el.textContent = Math.round(o.v); } });
  });

  /* Méthode : le trait suit la lecture */
  const steps = $('.steps');
  if (steps) {
    const fill = document.createElement('span');
    fill.className = 'steps-fill';
    fill.setAttribute('aria-hidden', 'true');
    steps.append(fill);
    gsap.fromTo(fill, { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: steps, start: 'top 70%', end: 'bottom 60%', scrub: true } });
    $$('li', steps).forEach((li) => gsap.to(li, { opacity: 1, y: 0, scrollTrigger: { trigger: li, start: 'top 85%' } }));
  }

  /* Territoire : l'image s'ouvre jusqu'aux bords */
  const frame = $('.territory-frame');
  if (frame) {
    gsap.fromTo(frame, { clipPath: 'inset(8% 7% 8% 7%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: frame, start: 'top 90%', end: 'top 15%', scrub: true } });
    gsap.fromTo($('img', frame), { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: true } });
  }

  window.addEventListener('load', () => ScrollTrigger.refresh());
})();
