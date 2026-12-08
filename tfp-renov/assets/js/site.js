/* TFP Rénov — accueil : montage vidéo, menu plein écran, expertises, réalisations, devis par étapes, animations. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motion = !calm && !!window.gsap && !!window.ScrollTrigger;
  if (motion) root.classList.add('anim');

  const arrows = (tabs, pick) => tabs.forEach((tab, i) => tab.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = tabs[(i + step + tabs.length) % tabs.length];
    pick(next); next.focus();
  }));

  /* ---------- Barre et barre d'action mobile ---------- */
  const bar = $('.bar');
  const dock = $('.dock');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY;
    bar.classList.toggle('is-solid', y > innerHeight * 0.85);
    bar.classList.toggle('is-away', y > innerHeight && y > lastY);
    dock.classList.toggle('is-on', y > innerHeight * 0.6);
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Menu plein écran ---------- */
  const menu = $('#menu');
  const burger = $('.burger');
  const label = $('.burger-label');
  const stage = $$('.menu-stage img');
  let lenis = null;
  let closing = 0;
  $$('.menu-nav a').forEach((a, i) => {
    a.style.setProperty('--i', i);
    const show = () => stage.forEach((img, n) => img.classList.toggle('is-on', n === +a.dataset.img));
    a.addEventListener('mouseenter', show);
    a.addEventListener('focus', show);
  });
  const setMenu = (open) => {
    clearTimeout(closing);
    burger.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Fermer' : 'Menu';
    root.classList.toggle('menu-open', open);
    if (lenis) open ? lenis.stop() : lenis.start();
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      menu.hidden = false;
      menu.offsetHeight;
      menu.classList.add('is-open');
    } else {
      menu.classList.remove('is-open');
      closing = setTimeout(() => { menu.hidden = true; }, calm ? 0 : 800);
    }
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => {
    if (burger.getAttribute('aria-expanded') !== 'true') return;
    if (e.key === 'Escape') { setMenu(false); burger.focus(); }
    if (e.key === 'Tab') {
      const items = [burger, ...$$('a', menu)];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  /* ---------- Montage vidéo de l'accueil ---------- */
  const clips = ['hero', 'drone', 'geste', 'equipe'].map((n) => `assets/video/${n}.mp4`);
  const reels = $$('.reel');
  const shots = $$('.shots button');
  let front = 0, shot = 0, tick = 0;
  const mark = (i) => shots.forEach((b, n) => {
    b.setAttribute('aria-current', String(n === i));
    $('i', b).style.setProperty('--p', n < i ? 1 : 0);
  });
  const progress = () => {
    const v = reels[front];
    if (v.duration) $('i', shots[shot]).style.setProperty('--p', Math.min(1, v.currentTime / v.duration));
    tick = requestAnimationFrame(progress);
  };
  const play = (i) => {
    shot = (i + clips.length) % clips.length;
    const next = reels[1 - front];
    const prev = reels[front];
    next.src = clips[shot];
    next.onended = () => play(shot + 1);
    const swap = () => {
      next.removeEventListener('playing', swap);
      next.classList.add('is-on');
      prev.classList.remove('is-on');
      front = 1 - front;
      mark(shot);
      setTimeout(() => { prev.pause(); }, 1200);
    };
    next.addEventListener('playing', swap);
    next.play().catch(() => {});
  };
  if (!calm) {
    reels[0].src = clips[0];
    reels[0].onended = () => play(1);
    reels[0].play().catch(() => {});
    progress();
    shots.forEach((b) => b.addEventListener('click', () => { if (+b.dataset.shot !== shot) play(+b.dataset.shot); }));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { cancelAnimationFrame(tick); reels[front].pause(); }
      else { reels[front].play().catch(() => {}); progress(); }
    });
  } else {
    $('.shots').hidden = true;
  }

  /* ---------- Expertises ---------- */
  const skills = [
    { text: 'Création, renforcement ou remplacement : nous taillons et posons la structure qui porte tout le reste, en neuf comme en rénovation.', points: ['Charpente traditionnelle', 'Remplacement de pièces abîmées', 'Reprise avant couverture'] },
    { text: 'Réparation, rénovation ou pose complète : nous intervenons pour garantir l’étanchéité et la durabilité de votre toit.', points: ['Réfection et remplacement de toiture', 'Tuiles canal du Roussillon', 'Faîtages, rives et solins'] },
    { text: 'L’eau doit quitter le toit sans toucher les murs. Nous façonnons et posons les ouvrages qui la guident.', points: ['Gouttières et descentes', 'Noues et abergements', 'Étanchéité des points singuliers'] },
    { text: 'De la lumière sous les toits, sans compromis sur l’étanchéité : pose en neuf ou en remplacement.', points: ['Pose de fenêtres de toit', 'Remplacement à l’identique', 'Raccords et habillages'] },
    { text: 'Mousses et lichens retiennent l’humidité et fatiguent les tuiles. Un nettoyage et un traitement prolongent la vie du toit.', points: ['Démoussage', 'Traitement de la couverture', 'Contrôle des tuiles et du faîtage'] },
    { text: 'Une protection hydrofuge teintée redonne sa couleur à la toiture et la protège de l’eau.', points: ['Nettoyage préalable', 'Hydrofuge coloré', 'Choix de la teinte'] },
  ];
  const skillTabs = $$('.skills-list [role="tab"]');
  const skillImgs = $$('.skills-imgs img');
  const pickSkill = (tab) => {
    const i = +tab.dataset.skill;
    skillTabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
    skillImgs.forEach((img, n) => img.classList.toggle('is-on', n === i));
    $('.skills-text').textContent = skills[i].text;
    $('.skills-points').replaceChildren(...skills[i].points.map((p) => Object.assign(document.createElement('li'), { textContent: p })));
    $('#sk-p').setAttribute('aria-labelledby', tab.id);
  };
  skillTabs.forEach((t) => {
    t.addEventListener('click', () => pickSkill(t));
    if (matchMedia('(hover:hover)').matches) t.addEventListener('mouseenter', () => pickSkill(t));
  });
  arrows(skillTabs, pickSkill);
  pickSkill(skillTabs[0]);

  /* ---------- Réalisations : filtres ---------- */
  const works = $('.works');
  const track = $('.works-track');
  let refresh = () => {};
  $$('.filters button').forEach((b) => b.addEventListener('click', () => {
    $$('.filters button').forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
    const cat = b.dataset.filter;
    $$('.work', track).forEach((w) => { w.hidden = cat !== 'tout' && w.dataset.cat !== cat; });
    track.scrollTo({ left: 0 });
    refresh();
  }));

  /* ---------- Avant / après : onglets ---------- */
  const baTabs = $$('.ba-tabs [role="tab"]');
  const pickBa = (tab) => baTabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
    $('#' + t.getAttribute('aria-controls')).hidden = !on;
  });
  baTabs.forEach((t) => t.addEventListener('click', () => pickBa(t)));
  arrows(baTabs, pickBa);

  /* ---------- Avis ---------- */
  const rev = $('.rev-track');
  $$('[data-rev]').forEach((b) => b.addEventListener('click', () => {
    const card = $('.rev', rev);
    rev.scrollBy({ left: +b.dataset.rev * (card.offsetWidth + 20), behavior: calm ? 'auto' : 'smooth' });
  }));

  /* ---------- Devis par étapes ---------- */
  const form = $('form[data-steps]');
  if (form) {
    const steps = $$('.step', form);
    const crumbs = $$('.quote-steps li', form);
    let at = 0;
    const go = (i) => {
      at = i;
      steps.forEach((s, n) => { s.hidden = n !== i; });
      crumbs.forEach((c, n) => {
        c.classList.toggle('is-done', n < i);
        if (n === i) c.setAttribute('aria-current', 'step'); else c.removeAttribute('aria-current');
      });
      const target = $('input:not([type="hidden"]):not([type="file"]), textarea', steps[i]);
      if (target) target.focus({ preventScroll: true });
    };
    const ok = () => {
      const commune = $('#q-commune');
      if (at !== 1) return true;
      const valid = commune.value.trim().length > 1;
      $('#q-commune-e').hidden = valid;
      commune.setAttribute('aria-invalid', String(!valid));
      if (!valid) commune.focus();
      return valid;
    };
    form.addEventListener('click', (e) => {
      if (e.target.closest('[data-next]') && ok()) go(at + 1);
      if (e.target.closest('[data-prev]')) go(at - 1);
    });
    form.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'BUTTON') return;
      if (at < steps.length - 1) { e.preventDefault(); if (ok()) go(at + 1); }
    });
    const files = $('#q-files');
    files.addEventListener('change', () => {
      const names = [...files.files].map((f) => f.name);
      form.elements.pieces.value = names.length ? `${names.length} fichier${names.length > 1 ? 's' : ''} : ${names.join(', ')}` : '';
      $('.file-list', form).textContent = names.length > 1 ? `${names.length} fichiers sélectionnés` : '';
    });
    const edit = $('.quote [data-edit]');
    if (edit) edit.addEventListener('click', () => go(0));
  }

  /* ---------- Sans animation : fin ---------- */
  const loader = $('.loader');
  if (!motion) { if (loader) loader.classList.add('is-done'); return; }

  /* ================= Animations ================= */
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'expo.out', duration: 1.2 });

  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const to = $(a.getAttribute('href'));
      if (!to) return;
      e.preventDefault();
      lenis.start();
      lenis.scrollTo(to, { duration: 1.4 });
    }));
  }

  /* Chargement puis entrée de l'accueil */
  const count = { v: 0 };
  const intro = gsap.timeline();
  intro
    .to('.loader-truss path', { strokeDashoffset: 0, duration: 1.3, ease: 'power2.inOut' })
    .to(count, { v: 100, duration: 1.3, ease: 'power2.inOut', onUpdate: () => { $('.loader-count span').textContent = Math.round(count.v); } }, 0)
    .to(loader, { clipPath: 'polygon(0 0,100% 0,100% 0,50% -18%,0 0)', duration: 0.9, ease: 'expo.inOut', onComplete: () => loader.classList.add('is-done') })
    .from('.hero-media', { scale: 1.25, duration: 2.2 }, '-=0.75')
    .to('.hero-title .line > span', { y: 0, stagger: 0.09, duration: 1.3 }, '-=1.9')
    .to('.hero-place, .hero-side, .hero-foot, .bar', { opacity: 1, duration: 1, stagger: 0.08 }, '-=1.1')
    .from('.hero-marks i', { scale: 0, stagger: 0.06, duration: 0.8 }, '<');
  gsap.set(loader, { clipPath: 'polygon(0 0,100% 0,100% 100%,50% 100%,0 100%)' });

  /* Transition accueil → suite : l'accueil reste en place, s'assombrit et recule */
  ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', pin: true, pinSpacing: false });
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
    .to('.hero-media', { scale: 1.12, filter: 'brightness(.45)', ease: 'none' }, 0)
    .to('.hero-body', { yPercent: -22, opacity: 0, ease: 'none' }, 0)
    .to('.hero-foot', { opacity: 0, ease: 'none', duration: 0.3 }, 0);

  /* Bandeau défilant, accéléré par le défilement */
  const mq = $('.marquee');
  const list = $('ul', mq);
  for (let i = 0; i < 3; i++) { const c = list.cloneNode(true); c.setAttribute('aria-hidden', 'true'); mq.append(c); }
  const loop = gsap.to(mq, { x: () => -list.offsetWidth, duration: 26, ease: 'none', repeat: -1 });
  ScrollTrigger.create({
    onUpdate: (self) => {
      const boost = 1 + Math.min(6, Math.abs(self.getVelocity()) / 350);
      gsap.to(loop, { timeScale: boost * (self.direction < 0 ? -1 : 1), duration: 0.3, overwrite: true });
      gsap.to(loop, { timeScale: self.direction < 0 ? -1 : 1, duration: 1.2, delay: 0.3 });
    },
  });

  /* Texte révélé mot à mot */
  $$('[data-words]').forEach((el) => {
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ');
    gsap.fromTo($$('.w', el), { opacity: 0.14 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true } });
  });

  /* Titres masqués, blocs, images */
  $$('[data-rise]').forEach((el) => {
    el.innerHTML = `<span class="rise-mask"><span class="rise-in">${el.innerHTML}</span></span>`;
    gsap.to($('.rise-in', el), { y: 0, scrollTrigger: { trigger: el, start: 'top 88%' } });
  });
  $$('[data-in]').forEach((el) => gsap.to(el, { opacity: 1, y: 0, delay: 0.1, scrollTrigger: { trigger: el, start: 'top 90%' } }));
  $$('[data-reveal]').forEach((el) => gsap.to(el, { clipPath: 'inset(0% 0 0 0)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 85%' } }));
  $$('[data-stagger]').forEach((el) => gsap.from(el.children, { opacity: 0, y: 28, stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 88%' } }));
  $$('[data-drift]').forEach((el) => gsap.fromTo(el, { yPercent: -el.dataset.drift, scale: 1.16 }, { yPercent: +el.dataset.drift, scale: 1.16, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  $$('[data-slide]').forEach((el) => gsap.fromTo(el, { xPercent: 18 }, { xPercent: -12, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));

  /* Pignons : le toit se referme à l'arrivée de la section */
  $$('.gable').forEach((el) => gsap.fromTo(el, { '--p': '13vw' }, { '--p': '2.5vw', ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 25%', scrub: true } }));

  /* Réalisations : défilement horizontal épinglé sur grand écran */
  ScrollTrigger.matchMedia({
    '(min-width: 861px)': () => {
      works.classList.add('is-pinned');
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      const tween = gsap.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: '.works-pin', start: 'center center', end: () => '+=' + dist(), pin: true, scrub: 0.6, invalidateOnRefresh: true,
          onUpdate: (s) => $('.works-bar i').style.setProperty('--p', Math.max(0.12, s.progress)),
        },
      });
      refresh = () => ScrollTrigger.refresh();
      return () => { works.classList.remove('is-pinned'); tween.kill(); gsap.set(track, { clearProps: 'all' }); refresh = () => {}; };
    },
  });

  /* Chiffres */
  $$('[data-count]').forEach((el) => {
    const end = +el.dataset.count, o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.8, ease: 'power3.out', onUpdate: () => { el.textContent = Math.round(o.v); }, scrollTrigger: { trigger: el, start: 'top 90%' } });
  });

  /* Méthode : la ligne se trace au fil des étapes */
  gsap.fromTo('.steps', { '--p': 0 }, { '--p': 1, ease: 'none', scrollTrigger: { trigger: '.steps', start: 'top 80%', end: 'bottom 55%', scrub: true } });
  gsap.from('.steps li', { opacity: 0, y: 30, stagger: 0.12, scrollTrigger: { trigger: '.steps', start: 'top 82%' } });

  /* Zone : le cadre s'ouvre en pleine largeur */
  gsap.fromTo('.zone-frame', { clipPath: 'inset(8% 9% 8% 9%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.zone-frame', start: 'top 90%', end: 'top 15%', scrub: true } });

  /* Curseur contextuel */
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
    const cur = $('.cursor');
    const tip = $('span', cur);
    const x = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3' });
    const y = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3' });
    addEventListener('pointermove', (e) => { x(e.clientX); y(e.clientY); });
    [['.works-track', 'Défiler'], ['.ba-stage', 'Glisser']].forEach(([sel, word]) => $$(sel).forEach((el) => {
      el.addEventListener('pointerenter', () => { tip.textContent = word; cur.classList.add('is-on'); });
      el.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    }));
  }

  addEventListener('load', () => ScrollTrigger.refresh());
})();
