/* Comparateur avant / après, formulaires de captation et suivi des contacts, communs à toutes les pages. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ------------------------------------------------------------------
     Réglage à faire avant mise en ligne : l'adresse qui reçoit les demandes
     (Brevo, Supabase, Formspree…). Tant qu'elle est vide, les formulaires
     fonctionnent en démonstration : rien n'est transmis.
     ------------------------------------------------------------------ */
  const LEAD_ENDPOINT = '';
  const TIMEOUT = 10000;

  const track = (event, data = {}) => (window.dataLayer = window.dataLayer || []).push({ event, ...data });

  /* ---------- Contact : point vert du lundi au samedi, de 7 h à 19 h (heure de Paris), hors jours fériés fixes ; aucune heure de fermeture affichée ---------- */
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', hour12: false, day: 'numeric', month: 'numeric' }).formatToParts(new Date());
    const get = (type) => parts.find((x) => x.type === type).value;
    const holiday = ['1/1', '1/5', '8/5', '14/7', '15/8', '1/11', '11/11', '25/12'].includes(+get('day') + '/' + +get('month'));
    if (!holiday && get('weekday') !== 'Sun' && +get('hour') >= 7 && +get('hour') < 19) {
      $$('[data-open]').forEach((el) => { el.classList.add('is-open'); });
      $$('[data-open-dot]').forEach((el) => el.classList.add('is-open'));
    }
  } catch (e) { /* le libellé par défaut reste affiché */ }

  /* ---------- Suivi des appels et des e-mails, sur toutes les pages ---------- */
  const place = (a) => (a.closest('.dock') ? 'barre mobile' : a.closest('.callbar') ? 'pastille' : a.closest('.recap') ? 'récapitulatif'
    : a.closest('form') ? 'formulaire' : a.closest('header') ? 'en-tête' : a.closest('footer') ? 'pied de page' : 'page');
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="tel:"], a[href^="mailto:"]');
    if (!a) return;
    track(a.href.startsWith('tel:') ? 'call_click' : 'email_click', { emplacement: place(a), page: location.pathname });
  });

  /* ---------- Barre mobile : masquée seulement pendant la saisie, pour ne pas couvrir les champs ---------- */
  const dock = $('.dock');
  if (dock && 'IntersectionObserver' in window && $('#devis')) {
    /* Devis dans le bas de l'écran : le rond d'appel mobile s'efface pour ne pas recouvrir une réponse. */
    new IntersectionObserver(([en]) => document.documentElement.classList.toggle('form-vu', en.isIntersecting), { rootMargin: '-60% 0px 0px 0px' }).observe($('#devis'));
  }
  if (dock) $$('.lead-card').forEach((c) => {
    c.addEventListener('focusin', (e) => { if (e.target.matches('input:not([type="radio"]), select, textarea')) dock.classList.add('is-off'); });
    c.addEventListener('focusout', () => dock.classList.remove('is-off'));
  });

  /* ---------- Avant / après ---------- */
  $$('.ba').forEach((ba) => {
    const range = $('input[type="range"]', ba);
    const set = () => ba.style.setProperty('--pos', range.value + '%');
    range.addEventListener('input', set);
    set();
  });

  /* ---------- Origine de la visite : gardée pendant toute la session, même en changeant de page ---------- */
  const campaign = (() => {
    let saved = {};
    try { saved = JSON.parse(sessionStorage.getItem('tfp-origine') || '{}'); } catch (e) { /* stockage indisponible */ }
    const q = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'].forEach((k) => { if (q.get(k)) saved[k] = q.get(k); });
    if (!saved.page_entree) { saved.page_entree = location.pathname; saved.provenance = document.referrer; }
    try { sessionStorage.setItem('tfp-origine', JSON.stringify(saved)); } catch (e) { /* stockage indisponible */ }
    return saved;
  })();

  /* ---------- Formulaires de captation ---------- */
  const phone = (v) => {
    /* « +33 (0)6… », « 0033 6… », « 33 6… » et « 6 04… » donnent tous 06… */
    let d = v.replace(/\(0\)/g, '').replace(/\D/g, '');
    if (d.startsWith('0033')) d = d.slice(4);
    else if (d.startsWith('33') && d.length > 10) d = d.slice(2);
    if (d.length === 9 && d[0] !== '0') d = '0' + d;
    return d;
  };
  const rules = {
    nom: (v) => v.trim().length > 1,
    tel: (v) => { const d = phone(v); return /^0[1-9]\d{8}$/.test(d) && !/^0(\d)\1{8}$/.test(d); },
    email: (v, el) => !el.required || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    commune: (v) => v.trim().length > 1,
    consent: (v, el) => el.checked,
  };

  const check = (el) => {
    const ok = rules[el.dataset.rule](el.value, el);
    const err = $('#' + el.getAttribute('data-error'));
    err.hidden = ok;
    el.setAttribute('aria-invalid', String(!ok));
    if (ok) el.removeAttribute('aria-describedby'); else el.setAttribute('aria-describedby', err.id);
    return ok;
  };
  const validate = (scope, form = scope) => {
    const wrong = $$('[data-rule]', scope).filter((el) => !check(el));
    if (wrong[0]) {
      const step = wrong[0].closest('.step');
      if (step && step.hidden && form.goto) form.goto($$('.step', form).indexOf(step));
      wrong[0].focus();
      track('form_error', { champ: wrong.map((el) => el.name).join(','), lead_type: form.dataset.lead });
    }
    return !wrong[0];
  };

  const send = async (payload) => {
    if (!LEAD_ENDPOINT) return { demo: true };
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), TIMEOUT);
    try {
      const res = await fetch(LEAD_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: stop.signal,
      });
      if (!res.ok) throw new Error('envoi');
      return { demo: false };
    } finally { clearTimeout(timer); }
  };

  $$('form[data-lead]').forEach((form) => {
    const card = form.closest('.lead-card');
    const recap = $('.recap', card);
    const intro = $$(':scope > h2, :scope > p', card);
    const button = $('button[type="submit"]', form);
    const failure = $('.form-failure', form);
    const label = button.textContent;
    const id = 'd-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    let sent = false;
    let started = false;

    /* Champ piège : invisible pour une personne, rempli par les robots. Une demande qui le remplit part quand même, marquée « suspect ». */
    const trap = document.createElement('input');
    trap.type = 'text'; trap.name = 'confirmation_x'; trap.tabIndex = -1; trap.autocomplete = 'off';
    ['data-1p-ignore', 'data-lpignore', 'data-bwignore'].forEach((a) => trap.setAttribute(a, 'true'));
    trap.setAttribute('data-form-type', 'other');
    trap.setAttribute('aria-hidden', 'true');
    trap.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.append(trap);

    form.addEventListener('input', (e) => {
      if (!started) { started = true; track('form_start', { lead_type: form.dataset.lead, page: location.pathname }); }
      if (e.target.matches('[data-rule][aria-invalid="true"]')) check(e.target);
    });

    /* Devis en quelques questions : une seule à l'écran, les réponses à toucher font avancer toutes seules. */
    const steps = $$('.step', form);
    const answered = (st) => !$('input[type="radio"]', st) || !!$('input[type="radio"]:checked', st);
    const choice = (st) => !!$('input[type="radio"]', st);
    let cur = 0;
    let clavier = false;
    let attente = 0;
    let base = 0; /* page publicités : les questions déjà répondues par l'annonce ne sont pas comptées */
    const show = (i, focus) => {
      cur = i;
      steps.forEach((st, k) => { st.hidden = k !== i; });
      form.dataset.step = i + 1;
      form.style.setProperty('--p', (i + 1 - base) / (steps.length - base));
      const count = $('.step-count', form);
      if (count) count.textContent = (base ? 'Question ' : 'Étape ') + (i + 1 - base) + ' sur ' + (steps.length - base);
      const back = $('.wiz-back', form);
      if (back) back.hidden = i <= base;
      if (focus) { const f = $('input:not([type="radio"])', steps[i]) || (clavier && $('input:checked, input', steps[i])); if (f) f.focus({ preventScroll: true }); }
    };
    /* On avance en sautant les questions dont la réponse est déjà connue (page ville, annonce, bouton d'un métier). */
    const forward = (focus) => {
      let i = cur;
      if (!answered(steps[i])) return false;
      do { i++; } while (i < steps.length - 1 && choice(steps[i]) && answered(steps[i]));
      track('form_step', { etape: i + 1, lead_type: form.dataset.lead });
      show(i, focus);
      return true;
    };
    if (steps.length) {
      form.goto = show;
      form.forward = forward;
      show(0);
      if (answered(steps[0])) forward();
      if (form.dataset.court && cur) { base = cur; show(cur); }
      /* Un toucher sur une réponse (et non une flèche du clavier) passe à la question suivante. */
      form.addEventListener('keydown', (e) => { clavier = e.key !== 'Enter'; });
      form.addEventListener('pointerdown', () => { clavier = false; });
      form.addEventListener('click', (e) => {
        if (clavier || !e.target.closest('.step .pick')) return;
        clearTimeout(attente); /* le clic sur l'étiquette en déclenche un second sur le bouton radio */
        attente = setTimeout(() => { if (choice(steps[cur])) forward(true); }, 220);
      });
      $('.wiz-back', form).addEventListener('click', () => show(cur - 1, true));
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (button.disabled) return;
      failure.hidden = true;
      if (steps.length && cur < steps.length - 1) {
        /* Touche Entrée dans une question intermédiaire : on passe à la suivante. */
        forward(true);
        return;
      }
      if (!validate(form)) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const suspect = !!data.confirmation_x;
      delete data.confirmation_x;
      if (data.tel) data.tel = phone(data.tel).replace(/(\d{2})(?=\d)/g, '$1 ');
      const payload = { id, suspect, modification: sent, type: form.dataset.lead, page: location.pathname, date: new Date().toISOString(), ...campaign, ...data };

      button.disabled = true;
      button.textContent = 'Envoi en cours…';
      try {
        const { demo } = await send(payload);
        $$('[data-recap]', recap).forEach((el) => {
          const v = (data[el.dataset.recap] || '').trim();
          el.textContent = v || 'Non précisé';
        });
        $('.demo-note', recap).hidden = !demo;
        form.hidden = true;
        intro.forEach((el) => { el.hidden = true; });
        recap.hidden = false;
        recap.focus();
        /* Suivi publicitaire : un seul événement par demande réellement envoyée, même si elle est modifiée ensuite. */
        if (!demo && !sent) track('lead_sent', { lead_type: form.dataset.lead, lead_id: id, projet: data.projet || '', departement: data.departement || '', commune: data.commune || '', page: location.pathname });
        sent = true;
        document.documentElement.classList.add('lead-done');
        document.dispatchEvent(new CustomEvent('lead:sent', { detail: { type: form.dataset.lead, demo } }));
      } catch (err) {
        failure.hidden = false;
        track('lead_failed', { lead_type: form.dataset.lead, page: location.pathname });
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });

    const edit = $('[data-edit]', recap);
    const reopen = () => {
      recap.hidden = true;
      form.hidden = false;
      intro.forEach((el) => { el.hidden = false; });
      document.documentElement.classList.remove('lead-done');
    };
    if (edit) edit.addEventListener('click', () => { reopen(); const f = $('.step:not([hidden]) input:not([type="radio"]), input:not([type="radio"])', form); if (f) f.focus(); });

    /* Un bouton « devis » d'un métier présélectionne les travaux, et rouvre le formulaire s'il a déjà été envoyé. */
    $$('[data-projet]').forEach((a) => a.addEventListener('click', () => {
      const pick = $$('input[name="projet"]', form).find((r) => r.value === a.dataset.projet);
      if (pick) pick.checked = true;
      if (!recap.hidden) reopen();
      if (steps.length && pick && cur === 0) forward();
    }));
  });
})();
