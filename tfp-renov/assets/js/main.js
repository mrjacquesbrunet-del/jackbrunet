(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  document.documentElement.classList.add('js');

  /* En-tête : fond plein dès que l'on quitte le haut de page */
  const top = $('#top');
  const onScroll = () => top.classList.toggle('is-solid', window.scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Menu mobile */
  const toggle = $('.menu-toggle');
  const nav = $('#nav');
  const setMenu = (open) => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Fermer' : 'Menu';
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* Anatomie d'un toit */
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
  const projet = $('#f-projet');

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
    const link = $('#panel-link');
    link.textContent = d.link;
    link.dataset.subject = tab.textContent.trim();
    panel.classList.remove('swap');
    void panel.offsetWidth;
    panel.classList.add('swap');
    if (focus) tab.focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(tab));
    tab.addEventListener('keydown', (e) => {
      const move = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (move) { e.preventDefault(); select(tabs[(i + move + tabs.length) % tabs.length], true); }
      if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
      if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
    });
  });
  $$('.part[data-part]', roof).forEach((g) => {
    g.addEventListener('click', () => select(tabs.find((t) => t.dataset.part === g.dataset.part)));
  });
  select(tabs[0]);

  /* Le lien du panneau présélectionne le projet dans le formulaire */
  $('#panel-link').addEventListener('click', (e) => {
    const wanted = e.currentTarget.dataset.subject;
    const opt = [...projet.options].find((o) => o.textContent === wanted);
    if (opt) projet.value = opt.value;
  });

  /* Le schéma se trace une fois, à son entrée dans l'écran */
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { roof.classList.add('is-drawn'); io.disconnect(); }
      });
    }, { threshold: 0.35 });
    io.observe(roof);
  } else {
    roof.classList.add('is-drawn');
  }

  /* Formulaire : ouvre la messagerie avec la demande pré-remplie */
  const form = $('#devis');
  const status = $('#form-status');
  const check = (input, error, ok) => {
    const valid = ok(input.value.trim());
    error.hidden = valid;
    input.setAttribute('aria-invalid', String(!valid));
    if (!valid) input.setAttribute('aria-describedby', error.id); else input.removeAttribute('aria-describedby');
    return valid;
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nom = $('#f-nom'), tel = $('#f-tel'), msg = $('#f-msg');
    const okNom = check(nom, $('#e-nom'), (v) => v.length > 1);
    const okTel = check(tel, $('#e-tel'), (v) => v.replace(/\D/g, '').length >= 10);
    if (!okNom || !okTel) { (okNom ? tel : nom).focus(); status.textContent = ''; return; }
    const subject = `Demande de devis : ${projet.value}`;
    const body = `Projet : ${projet.value}\nNom : ${nom.value.trim()}\nTéléphone : ${tel.value.trim()}\n\n${msg.value.trim()}`;
    window.location.href = `mailto:contact.tfprenov66@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    status.textContent = 'Votre messagerie s’ouvre avec la demande pré-remplie. Il ne reste qu’à l’envoyer.';
  });
})();
