/* Comparateur avant / après et formulaires de captation, communs à toutes les pages. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ------------------------------------------------------------------
     Réglage à faire avant mise en ligne : l'adresse qui reçoit les demandes
     (Brevo, Supabase, Formspree…). Tant qu'elle est vide, les formulaires
     fonctionnent en démonstration : rien n'est transmis.
     ------------------------------------------------------------------ */
  const LEAD_ENDPOINT = '';

  /* ---------- Contact : « ouvert » du lundi au samedi, de 7 h à 19 h (heure de Paris) ---------- */
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', hour: 'numeric', hour12: false }).formatToParts(new Date());
    const day = parts.find((x) => x.type === 'weekday').value;
    const hour = +parts.find((x) => x.type === 'hour').value;
    if (day !== 'Sun' && hour >= 7 && hour < 19) $$('[data-open]').forEach((el) => { el.textContent = 'Ouvert jusqu’à 19 h'; el.classList.add('is-open'); });
  } catch (e) { /* le libellé par défaut reste affiché */ }

  /* ---------- Avant / après ---------- */
  $$('.ba').forEach((ba) => {
    const range = $('input[type="range"]', ba);
    const set = () => ba.style.setProperty('--pos', range.value + '%');
    range.addEventListener('input', set);
    set();
  });

  /* ---------- Formulaires de captation ---------- */
  const campaign = () => {
    const q = new URLSearchParams(location.search);
    const out = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'fbclid'].forEach((k) => {
      if (q.get(k)) out[k] = q.get(k);
    });
    return out;
  };

  const rules = {
    nom: (v) => v.trim().length > 1,
    tel: (v) => v.replace(/\D/g, '').length >= 10,
    email: (v, el) => (!el.required && !v.trim()) || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    commune: (v) => v.trim().length > 1,
    consent: (v, el) => el.checked,
  };

  const validate = (form) => {
    let first = null;
    $$('[data-rule]', form).forEach((el) => {
      const ok = rules[el.dataset.rule](el.value, el);
      const err = $('#' + el.getAttribute('data-error'));
      err.hidden = ok;
      el.setAttribute('aria-invalid', String(!ok));
      if (ok) el.removeAttribute('aria-describedby'); else el.setAttribute('aria-describedby', err.id);
      if (!ok && !first) first = el;
    });
    if (first) first.focus();
    return !first;
  };

  const send = async (payload) => {
    if (!LEAD_ENDPOINT) return { demo: true };
    const res = await fetch(LEAD_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('envoi');
    return { demo: false };
  };

  $$('form[data-lead]').forEach((form) => {
    const card = form.closest('.lead-card');
    const recap = $('.recap', card);
    const intro = $$(':scope > h2, :scope > p', card);
    const button = $('button[type="submit"]', form);
    const failure = $('.form-failure', form);
    const label = button.textContent;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      failure.hidden = true;
      if (!validate(form)) return;

      const data = Object.fromEntries(new FormData(form).entries());
      const payload = { type: form.dataset.lead, page: location.pathname, date: new Date().toISOString(), ...campaign(), ...data };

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
        /* Suivi publicitaire : un événement par demande réellement envoyée. */
        if (!demo) (window.dataLayer = window.dataLayer || []).push({ event: 'lead_sent', lead_type: form.dataset.lead });
        document.dispatchEvent(new CustomEvent('lead:sent', { detail: { type: form.dataset.lead, demo } }));
      } catch (err) {
        failure.hidden = false;
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });

    const edit = $('[data-edit]', recap);
    if (edit) edit.addEventListener('click', () => {
      recap.hidden = true;
      form.hidden = false;
      intro.forEach((el) => { el.hidden = false; });
      $('input, select, textarea', form).focus();
    });
  });
})();
