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

  /* ---------- Contact : « ouvert » du lundi au samedi, de 7 h à 19 h (heure de Paris), hors jours fériés fixes ---------- */
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', hour12: false, day: 'numeric', month: 'numeric' }).formatToParts(new Date());
    const get = (type) => parts.find((x) => x.type === type).value;
    const holiday = ['1/1', '1/5', '8/5', '14/7', '15/8', '1/11', '11/11', '25/12'].includes(+get('day') + '/' + +get('month'));
    if (!holiday && get('weekday') !== 'Sun' && +get('hour') >= 7 && +get('hour') < 19) {
      $$('[data-open]').forEach((el) => { el.textContent = 'Ouvert jusqu’à 19 h'; el.classList.add('is-open'); });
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
    /* Formulaire à l'écran : la barre se réduit au seul numéro. */
    new IntersectionObserver(([en]) => document.documentElement.classList.toggle('form-vu', en.isIntersecting)).observe($('#devis'));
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
    let d = v.replace(/\D/g, '');
    if (d.startsWith('0033')) d = '0' + d.slice(4);
    else if (d.startsWith('33') && d.length === 11) d = '0' + d.slice(2);
    else if (d.length === 9 && d[0] !== '0') d = '0' + d;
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

    /* Champ piège : invisible pour une personne, rempli par les robots. */
    const trap = document.createElement('input');
    trap.type = 'text'; trap.name = 'site_web'; trap.tabIndex = -1; trap.autocomplete = 'off';
    trap.setAttribute('aria-hidden', 'true');
    trap.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.append(trap);

    form.addEventListener('input', (e) => {
      if (!started) { started = true; track('form_start', { lead_type: form.dataset.lead, page: location.pathname }); }
      if (e.target.matches('[data-rule][aria-invalid="true"]')) check(e.target);
    });

    /* Formulaire en trois questions : une seule à l'écran à la fois. */
    const steps = $$('.step', form);
    let cur = 0;
    const show = (i, focus) => {
      cur = i;
      steps.forEach((st, k) => { st.hidden = k !== i; });
      form.dataset.step = i + 1;
      const count = $('.step-count', form);
      if (count) count.textContent = 'Étape ' + (i + 1) + ' sur ' + steps.length;
      const back = $('.wiz-back', form);
      if (back) back.hidden = i === 0;
      if (focus) { const f = $('input:not([type="radio"])', steps[i]); if (f) f.focus({ preventScroll: true }); }
    };
    if (steps.length) {
      form.goto = show;
      form.dataset.step = 1;
      form.addEventListener('change', (e) => {
        if (e.target.name !== 'projet' || cur !== 0) return;
        track('form_step', { etape: 2, projet: e.target.value, lead_type: form.dataset.lead });
        show(1, e.isTrusted);
      });
      $$('.step-next', form).forEach((b) => b.addEventListener('click', () => {
        if (!validate(steps[cur], form)) return;
        track('form_step', { etape: cur + 2, lead_type: form.dataset.lead });
        show(cur + 1, true);
      }));
      $('.wiz-back', form).addEventListener('click', () => show(cur - 1));
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      failure.hidden = true;
      if (steps.length && cur < steps.length - 1) {
        /* Touche Entrée dans une question intermédiaire : on passe à la suivante. */
        if (cur > 0 && validate(steps[cur], form)) show(cur + 1, true);
        return;
      }
      if (!validate(form)) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const robot = !!data.site_web;
      delete data.site_web;
      if (data.tel) data.tel = phone(data.tel).replace(/(\d{2})(?=\d)/g, '$1 ');
      const payload = { id, modification: sent, type: form.dataset.lead, page: location.pathname, date: new Date().toISOString(), ...campaign, ...data };

      button.disabled = true;
      button.textContent = 'Envoi en cours…';
      try {
        const { demo } = robot ? { demo: true } : await send(payload);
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
        if (!demo && !sent) track('lead_sent', { lead_type: form.dataset.lead, lead_id: id, projet: data.projet || '', commune: data.commune || '', page: location.pathname });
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
      if (steps.length && pick && cur === 0) show(1);
    }));
  });
})();
